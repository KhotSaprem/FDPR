// Role-Based Access Control (RBAC) System
// Manages user roles and permissions for federated learning operations

import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { organizationUtils } from './thirdweb';

// Define roles and their permissions
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ORG_ADMIN: 'org_admin', 
  RESEARCHER: 'researcher',
  VIEWER: 'viewer'
};

export const PERMISSIONS = {
  // Model update permissions
  SUBMIT_UPDATE: 'submit_update',
  VIEW_UPDATES: 'view_updates',
  DELETE_UPDATE: 'delete_update',
  
  // Round management permissions
  CREATE_ROUND: 'create_round',
  MANAGE_ROUND: 'manage_round',
  VIEW_ROUNDS: 'view_rounds',
  
  // Organization permissions
  MANAGE_ORGANIZATION: 'manage_organization',
  VIEW_ORGANIZATION: 'view_organization',
  INVITE_MEMBERS: 'invite_members',
  
  // Aggregation permissions
  TRIGGER_AGGREGATION: 'trigger_aggregation',
  VIEW_AGGREGATIONS: 'view_aggregations',
  
  // System permissions
  MANAGE_USERS: 'manage_users',
  VIEW_SYSTEM_METRICS: 'view_system_metrics',
  MANAGE_CONTRACTS: 'manage_contracts'
};

// Role-permission mapping
const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: [
    PERMISSIONS.SUBMIT_UPDATE,
    PERMISSIONS.VIEW_UPDATES,
    PERMISSIONS.DELETE_UPDATE,
    PERMISSIONS.CREATE_ROUND,
    PERMISSIONS.MANAGE_ROUND,
    PERMISSIONS.VIEW_ROUNDS,
    PERMISSIONS.MANAGE_ORGANIZATION,
    PERMISSIONS.VIEW_ORGANIZATION,
    PERMISSIONS.INVITE_MEMBERS,
    PERMISSIONS.TRIGGER_AGGREGATION,
    PERMISSIONS.VIEW_AGGREGATIONS,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.VIEW_SYSTEM_METRICS,
    PERMISSIONS.MANAGE_CONTRACTS
  ],
  [ROLES.ORG_ADMIN]: [
    PERMISSIONS.SUBMIT_UPDATE,
    PERMISSIONS.VIEW_UPDATES,
    PERMISSIONS.CREATE_ROUND,
    PERMISSIONS.MANAGE_ROUND,
    PERMISSIONS.VIEW_ROUNDS,
    PERMISSIONS.MANAGE_ORGANIZATION,
    PERMISSIONS.VIEW_ORGANIZATION,
    PERMISSIONS.INVITE_MEMBERS,
    PERMISSIONS.TRIGGER_AGGREGATION,
    PERMISSIONS.VIEW_AGGREGATIONS,
    PERMISSIONS.VIEW_SYSTEM_METRICS
  ],
  [ROLES.RESEARCHER]: [
    PERMISSIONS.SUBMIT_UPDATE,
    PERMISSIONS.VIEW_UPDATES,
    PERMISSIONS.VIEW_ROUNDS,
    PERMISSIONS.VIEW_ORGANIZATION,
    PERMISSIONS.VIEW_AGGREGATIONS,
    PERMISSIONS.VIEW_SYSTEM_METRICS
  ],
  [ROLES.VIEWER]: [
    PERMISSIONS.VIEW_UPDATES,
    PERMISSIONS.VIEW_ROUNDS,
    PERMISSIONS.VIEW_ORGANIZATION,
    PERMISSIONS.VIEW_AGGREGATIONS,
    PERMISSIONS.VIEW_SYSTEM_METRICS
  ]
};

/**
 * RBAC Manager Class
 */
export class RBACManager {
  constructor() {
    this.currentUser = null;
    this.userRole = null;
    this.userOrganization = null;
  }

  /**
   * Initialize RBAC for a user
   * @param {Object} user - Firebase user object
   * @param {string} walletAddress - User's wallet address
   */
  async initializeUser(user, walletAddress) {
    try {
      this.currentUser = user;
      
      // Get user role from Firebase
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        this.userRole = userData.role || ROLES.VIEWER;
        this.userOrganization = userData.organizationId;
      } else {
        // New user - assign default role and check blockchain registration
        await this.createUserProfile(user, walletAddress);
      }

      console.log('RBAC initialized:', {
        userId: user.uid,
        role: this.userRole,
        organization: this.userOrganization
      });

      return {
        role: this.userRole,
        organization: this.userOrganization,
        permissions: this.getUserPermissions()
      };

    } catch (error) {
      console.error('Error initializing RBAC:', error);
      // Fallback to viewer role
      this.userRole = ROLES.VIEWER;
      return {
        role: this.userRole,
        organization: null,
        permissions: this.getUserPermissions()
      };
    }
  }

  /**
   * Create user profile with role assignment
   * @param {Object} user - Firebase user
   * @param {string} walletAddress - Wallet address
   */
  async createUserProfile(user, walletAddress) {
    try {
      // Check if user is registered as organization on blockchain
      const organizationId = await organizationUtils.getOrganizationByAddress(walletAddress);
      
      let role = ROLES.VIEWER;
      let orgId = null;

      if (organizationId) {
        // User is registered as organization - make them org admin
        role = ROLES.ORG_ADMIN;
        orgId = organizationId;
      }

      // Check if this is the first user (make them super admin)
      const usersSnapshot = await getDoc(doc(db, 'system', 'userCount'));
      if (!usersSnapshot.exists()) {
        role = ROLES.SUPER_ADMIN;
        await setDoc(doc(db, 'system', 'userCount'), { count: 1 });
      }

      const userProfile = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        walletAddress,
        role,
        organizationId: orgId,
        createdAt: new Date(),
        lastLogin: new Date(),
        isActive: true,
        permissions: ROLE_PERMISSIONS[role] || []
      };

      await setDoc(doc(db, 'users', user.uid), userProfile);
      
      this.userRole = role;
      this.userOrganization = orgId;

      console.log('User profile created:', userProfile);

    } catch (error) {
      console.error('Error creating user profile:', error);
      // Default to viewer role
      this.userRole = ROLES.VIEWER;
    }
  }

  /**
   * Check if user has specific permission
   * @param {string} permission - Permission to check
   * @returns {boolean}
   */
  hasPermission(permission) {
    if (!this.userRole) return false;
    
    const rolePermissions = ROLE_PERMISSIONS[this.userRole] || [];
    return rolePermissions.includes(permission);
  }

  /**
   * Check if user has any of the specified permissions
   * @param {Array} permissions - Array of permissions to check
   * @returns {boolean}
   */
  hasAnyPermission(permissions) {
    return permissions.some(permission => this.hasPermission(permission));
  }

  /**
   * Check if user has all specified permissions
   * @param {Array} permissions - Array of permissions to check
   * @returns {boolean}
   */
  hasAllPermissions(permissions) {
    return permissions.every(permission => this.hasPermission(permission));
  }

  /**
   * Get all permissions for current user role
   * @returns {Array}
   */
  getUserPermissions() {
    if (!this.userRole) return [];
    return ROLE_PERMISSIONS[this.userRole] || [];
  }

  /**
   * Check if user can submit model updates
   * @returns {boolean}
   */
  canSubmitUpdate() {
    return this.hasPermission(PERMISSIONS.SUBMIT_UPDATE) && this.userOrganization;
  }

  /**
   * Check if user can manage rounds
   * @returns {boolean}
   */
  canManageRounds() {
    return this.hasPermission(PERMISSIONS.MANAGE_ROUND);
  }

  /**
   * Check if user can manage their organization
   * @returns {boolean}
   */
  canManageOrganization() {
    return this.hasPermission(PERMISSIONS.MANAGE_ORGANIZATION);
  }

  /**
   * Check if user can trigger aggregations
   * @returns {boolean}
   */
  canTriggerAggregation() {
    return this.hasPermission(PERMISSIONS.TRIGGER_AGGREGATION);
  }

  /**
   * Update user role (admin only)
   * @param {string} userId - User ID to update
   * @param {string} newRole - New role to assign
   * @returns {Promise<boolean>}
   */
  async updateUserRole(userId, newRole) {
    try {
      // Check if current user can manage users
      if (!this.hasPermission(PERMISSIONS.MANAGE_USERS)) {
        throw new Error('Insufficient permissions to manage users');
      }

      if (!Object.values(ROLES).includes(newRole)) {
        throw new Error('Invalid role specified');
      }

      await updateDoc(doc(db, 'users', userId), {
        role: newRole,
        permissions: ROLE_PERMISSIONS[newRole] || [],
        updatedAt: new Date(),
        updatedBy: this.currentUser.uid
      });

      console.log(`User ${userId} role updated to ${newRole}`);
      return true;

    } catch (error) {
      console.error('Error updating user role:', error);
      throw error;
    }
  }

  /**
   * Get user role display name
   * @param {string} role - Role key
   * @returns {string}
   */
  getRoleDisplayName(role) {
    const roleNames = {
      [ROLES.SUPER_ADMIN]: 'Super Administrator',
      [ROLES.ORG_ADMIN]: 'Organization Administrator', 
      [ROLES.RESEARCHER]: 'Researcher',
      [ROLES.VIEWER]: 'Viewer'
    };
    return roleNames[role] || 'Unknown Role';
  }

  /**
   * Get permission display name
   * @param {string} permission - Permission key
   * @returns {string}
   */
  getPermissionDisplayName(permission) {
    const permissionNames = {
      [PERMISSIONS.SUBMIT_UPDATE]: 'Submit Model Updates',
      [PERMISSIONS.VIEW_UPDATES]: 'View Model Updates',
      [PERMISSIONS.DELETE_UPDATE]: 'Delete Model Updates',
      [PERMISSIONS.CREATE_ROUND]: 'Create Rounds',
      [PERMISSIONS.MANAGE_ROUND]: 'Manage Rounds',
      [PERMISSIONS.VIEW_ROUNDS]: 'View Rounds',
      [PERMISSIONS.MANAGE_ORGANIZATION]: 'Manage Organization',
      [PERMISSIONS.VIEW_ORGANIZATION]: 'View Organization',
      [PERMISSIONS.INVITE_MEMBERS]: 'Invite Members',
      [PERMISSIONS.TRIGGER_AGGREGATION]: 'Trigger Aggregation',
      [PERMISSIONS.VIEW_AGGREGATIONS]: 'View Aggregations',
      [PERMISSIONS.MANAGE_USERS]: 'Manage Users',
      [PERMISSIONS.VIEW_SYSTEM_METRICS]: 'View System Metrics',
      [PERMISSIONS.MANAGE_CONTRACTS]: 'Manage Smart Contracts'
    };
    return permissionNames[permission] || permission;
  }

  /**
   * Get current user info
   * @returns {Object}
   */
  getCurrentUser() {
    return {
      user: this.currentUser,
      role: this.userRole,
      organization: this.userOrganization,
      permissions: this.getUserPermissions(),
      roleDisplayName: this.getRoleDisplayName(this.userRole)
    };
  }

  /**
   * Reset RBAC state (for logout)
   */
  reset() {
    this.currentUser = null;
    this.userRole = null;
    this.userOrganization = null;
  }
}

// Create singleton instance
export const rbacManager = new RBACManager();

// Utility functions
export const rbacUtils = {
  /**
   * Check if user can access a route
   * @param {string} route - Route path
   * @param {Object} userInfo - User information
   * @returns {boolean}
   */
  canAccessRoute(route, userInfo) {
    const routePermissions = {
      '/submit': [PERMISSIONS.SUBMIT_UPDATE],
      '/dashboard': [PERMISSIONS.VIEW_SYSTEM_METRICS],
      '/organizations': [PERMISSIONS.VIEW_ORGANIZATION],
      '/profile': [], // All authenticated users can access
      '/admin': [PERMISSIONS.MANAGE_USERS]
    };

    const requiredPermissions = routePermissions[route];
    if (!requiredPermissions) return true; // No restrictions

    return requiredPermissions.some(permission => 
      userInfo.permissions?.includes(permission)
    );
  },

  /**
   * Get role badge color
   * @param {string} role - User role
   * @returns {string}
   */
  getRoleBadgeColor(role) {
    const colors = {
      [ROLES.SUPER_ADMIN]: 'bg-red-100 text-red-800',
      [ROLES.ORG_ADMIN]: 'bg-blue-100 text-blue-800',
      [ROLES.RESEARCHER]: 'bg-green-100 text-green-800',
      [ROLES.VIEWER]: 'bg-gray-100 text-gray-800'
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  }
};

export default rbacManager;