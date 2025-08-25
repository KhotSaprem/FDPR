import { useContext } from 'react';
import AuthContext from '../contexts/AuthContext';

// Custom hook for using authentication context
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};

// Hook for checking if user is authenticated
export const useAuthState = () => {
  const { user, loading } = useAuth();
  
  return {
    isAuthenticated: !!user,
    isLoading: loading,
    user
  };
};

// Hook for organization-specific operations
export const useOrganization = () => {
  const { 
    organization, 
    createOrganization, 
    joinOrganization, 
    updateOrganization,
    searchOrganizations 
  } = useAuth();
  
  return {
    organization,
    hasOrganization: !!organization,
    createOrganization,
    joinOrganization,
    updateOrganization,
    searchOrganizations
  };
};

// Hook for authentication actions
export const useAuthActions = () => {
  const {
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    logout,
    error,
    setError
  } = useAuth();
  
  return {
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    logout,
    error,
    clearError: () => setError(null)
  };
};

export default useAuth;