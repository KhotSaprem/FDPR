import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut, 
  onAuthStateChanged,
  EmailAuthProvider,
  linkWithCredential
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs 
} from 'firebase/firestore';
import { auth, googleProvider, db } from '../lib/firebase';
import { rbacManager, ROLES, PERMISSIONS } from '../lib/rbac';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setUser(firebaseUser);
          
          // Get wallet address if available
          const walletAddress = localStorage.getItem('walletAddress') || '';
          
          // Initialize RBAC
          const rbacInfo = await rbacManager.initializeUser(firebaseUser, walletAddress);
          setUserRole(rbacInfo.role);
          setPermissions(rbacInfo.permissions);
          
          // Load user's organization data
          await loadUserOrganization(firebaseUser.uid);
        } else {
          setUser(null);
          setOrganization(null);
          setUserRole(null);
          setPermissions([]);
          rbacManager.reset();
        }
      } catch (error) {
        console.error('Auth state change error:', error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Load user's organization data
  const loadUserOrganization = async (userId) => {
    try {
      // First check if user has an organization profile
      const userDoc = await getDoc(doc(db, 'users', userId));
      
      if (userDoc.exists() && userDoc.data().organizationId) {
        const orgId = userDoc.data().organizationId;
        const orgDoc = await getDoc(doc(db, 'organizations', orgId));
        
        if (orgDoc.exists()) {
          setOrganization({ id: orgId, ...orgDoc.data() });
        }
      }
    } catch (error) {
      console.error('Error loading user organization:', error);
    }
  };

  // Google OAuth login
  const loginWithGoogle = async () => {
    try {
      setError(null);
      const result = await signInWithPopup(auth, googleProvider);
      
      // Create user profile if it doesn't exist
      await createUserProfile(result.user);
      
      return result.user;
    } catch (error) {
      console.error('Google login error:', error);
      setError(handleAuthError(error));
      throw error;
    }
  };

  // Email/password login
  const loginWithEmail = async (email, password) => {
    try {
      setError(null);
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result.user;
    } catch (error) {
      console.error('Email login error:', error);
      setError(handleAuthError(error));
      throw error;
    }
  };

  // Email/password registration
  const registerWithEmail = async (email, password, userData = {}) => {
    try {
      setError(null);
      const result = await createUserWithEmailAndPassword(auth, email, password);
      
      // Create user profile
      await createUserProfile(result.user, userData);
      
      return result.user;
    } catch (error) {
      console.error('Email registration error:', error);
      setError(handleAuthError(error));
      throw error;
    }
  };

  // Create user profile in Firestore
  const createUserProfile = async (firebaseUser, additionalData = {}) => {
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userRef);

      if (!userDoc.exists()) {
        const userData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || additionalData.displayName || '',
          photoURL: firebaseUser.photoURL || null,
          organizationId: null,
          role: 'user',
          createdAt: new Date(),
          updatedAt: new Date(),
          ...additionalData
        };

        await setDoc(userRef, userData);
      }
    } catch (error) {
      console.error('Error creating user profile:', error);
      throw error;
    }
  };

  // Create or join organization
  const createOrganization = async (organizationData) => {
    try {
      if (!user) throw new Error('User must be authenticated');

      const orgRef = doc(collection(db, 'organizations'));
      const orgData = {
        id: orgRef.id,
        name: organizationData.name,
        description: organizationData.description || '',
        contactEmail: organizationData.contactEmail || user.email,
        walletAddress: organizationData.walletAddress || '',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
        members: {
          [user.uid]: {
            role: 'admin',
            joinedAt: new Date()
          }
        },
        settings: {
          privacyEpsilon: organizationData.privacyEpsilon || 1.0,
          autoApproveUpdates: false,
          notificationPreferences: {
            emailNotifications: true,
            roundNotifications: true
          }
        },
        stats: {
          totalUpdates: 0,
          totalContributionScore: 0,
          averageAccuracy: 0,
          lastUpdateAt: null
        }
      };

      await setDoc(orgRef, orgData);

      // Update user's organization reference
      await updateDoc(doc(db, 'users', user.uid), {
        organizationId: orgRef.id,
        updatedAt: new Date()
      });

      setOrganization(orgData);
      return orgData;
    } catch (error) {
      console.error('Error creating organization:', error);
      setError(error.message);
      throw error;
    }
  };

  // Join existing organization
  const joinOrganization = async (organizationId, role = 'contributor') => {
    try {
      if (!user) throw new Error('User must be authenticated');

      const orgRef = doc(db, 'organizations', organizationId);
      const orgDoc = await getDoc(orgRef);

      if (!orgDoc.exists()) {
        throw new Error('Organization not found');
      }

      // Add user to organization members
      await updateDoc(orgRef, {
        [`members.${user.uid}`]: {
          role: role,
          joinedAt: new Date()
        },
        updatedAt: new Date()
      });

      // Update user's organization reference
      await updateDoc(doc(db, 'users', user.uid), {
        organizationId: organizationId,
        updatedAt: new Date()
      });

      const orgData = { id: organizationId, ...orgDoc.data() };
      setOrganization(orgData);
      return orgData;
    } catch (error) {
      console.error('Error joining organization:', error);
      setError(error.message);
      throw error;
    }
  };

  // Update organization data
  const updateOrganization = async (updates) => {
    try {
      if (!organization) throw new Error('No organization selected');

      const orgRef = doc(db, 'organizations', organization.id);
      const updateData = {
        ...updates,
        updatedAt: new Date()
      };

      await updateDoc(orgRef, updateData);
      
      setOrganization(prev => ({ ...prev, ...updateData }));
      return { ...organization, ...updateData };
    } catch (error) {
      console.error('Error updating organization:', error);
      setError(error.message);
      throw error;
    }
  };

  // Search organizations
  const searchOrganizations = async (searchTerm = '') => {
    try {
      const orgsRef = collection(db, 'organizations');
      let q;

      if (searchTerm) {
        // Simple search by name (case-insensitive)
        q = query(
          orgsRef,
          where('isActive', '==', true)
        );
      } else {
        q = query(orgsRef, where('isActive', '==', true));
      }

      const querySnapshot = await getDocs(q);
      const organizations = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (!searchTerm || data.name.toLowerCase().includes(searchTerm.toLowerCase())) {
          organizations.push({ id: doc.id, ...data });
        }
      });

      return organizations;
    } catch (error) {
      console.error('Error searching organizations:', error);
      throw error;
    }
  };

  // Logout
  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setOrganization(null);
      setError(null);
    } catch (error) {
      console.error('Logout error:', error);
      setError(error.message);
      throw error;
    }
  };

  // Handle authentication errors
  const handleAuthError = (error) => {
    switch (error.code) {
      case 'auth/user-not-found':
        return 'No account found with this email';
      case 'auth/wrong-password':
        return 'Incorrect password';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters';
      case 'auth/invalid-email':
        return 'Invalid email address';
      case 'auth/popup-closed-by-user':
        return 'Login popup was closed';
      case 'auth/cancelled-popup-request':
        return 'Login was cancelled';
      default:
        return error.message || 'Authentication failed. Please try again.';
    }
  };

  // RBAC helper functions
  const hasPermission = (permission) => {
    return rbacManager.hasPermission(permission);
  };

  const canSubmitUpdate = () => {
    return rbacManager.canSubmitUpdate();
  };

  const canManageRounds = () => {
    return rbacManager.canManageRounds();
  };

  const canManageOrganization = () => {
    return rbacManager.canManageOrganization();
  };

  const value = {
    // State
    user,
    organization,
    userRole,
    permissions,
    loading,
    error,
    
    // Authentication methods
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    logout,
    
    // Organization methods
    createOrganization,
    joinOrganization,
    updateOrganization,
    searchOrganizations,
    
    // RBAC methods
    hasPermission,
    canSubmitUpdate,
    canManageRounds,
    canManageOrganization,
    
    // Utility methods
    setError,
    
    // Constants
    ROLES,
    PERMISSIONS
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;