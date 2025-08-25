// Federated Learning Round Management System
// Handles round creation, lifecycle management, and participation logic

import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot,
  serverTimestamp,
  increment
} from 'firebase/firestore';
import { db } from './firebase.js';

// Round status constants
export const ROUND_STATUS = {
  ACTIVE: 'active',
  AGGREGATING: 'aggregating', 
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

// Round collection reference
const ROUNDS_COLLECTION = 'rounds';

/**
 * Round Management Class
 * Handles all round-related operations
 */
export class RoundManager {
  constructor() {
    this.roundsCollection = collection(db, ROUNDS_COLLECTION);
  }

  /**
   * Create a new federated learning round
   * @param {Object} roundData - Round configuration
   * @returns {Promise<string>} Round ID
   */
  async createRound(roundData) {
    try {
      const {
        roundNumber,
        description = '',
        modelVersion = 'v1.0.0',
        targetAccuracy = 0.9,
        maxParticipants = 10,
        durationHours = 24,
        privacyEpsilon = 0.5,
        createdBy
      } = roundData;

      // Calculate end time
      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + (durationHours * 60 * 60 * 1000));

      const newRound = {
        roundNumber,
        description,
        modelVersion,
        targetAccuracy,
        maxParticipants,
        startTime: serverTimestamp(),
        endTime: endTime,
        status: ROUND_STATUS.ACTIVE,
        participatingOrgs: [],
        updates: [],
        createdBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        
        // Aggregation result (initially empty)
        aggregationResult: null,
        aggregationHash: null,
        blockchainTxHash: null,
        
        // Round settings
        settings: {
          privacyEpsilon,
          autoAggregateOnComplete: true,
          requireMinParticipants: 2
        },
        
        // Statistics
        stats: {
          totalUpdates: 0,
          uniqueParticipants: 0,
          averageAccuracy: 0,
          averageLoss: 0
        }
      };

      const docRef = await addDoc(this.roundsCollection, newRound);
      console.log('✅ Round created with ID:', docRef.id);
      
      return docRef.id;
    } catch (error) {
      console.error('❌ Error creating round:', error);
      throw error;
    }
  }

  /**
   * Get round by ID
   * @param {string} roundId - Round ID
   * @returns {Promise<Object|null>} Round data
   */
  async getRound(roundId) {
    try {
      const docRef = doc(db, ROUNDS_COLLECTION, roundId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data(),
          startTime: docSnap.data().startTime?.toDate(),
          endTime: docSnap.data().endTime?.toDate(),
          createdAt: docSnap.data().createdAt?.toDate(),
          updatedAt: docSnap.data().updatedAt?.toDate()
        };
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error getting round:', error);
      return null;
    }
  }

  /**
   * Get all rounds with optional filtering
   * @param {Object} filters - Filter options
   * @returns {Promise<Array>} Array of rounds
   */
  async getRounds(filters = {}) {
    try {
      let q = query(this.roundsCollection);

      // Apply filters
      if (filters.status) {
        q = query(q, where('status', '==', filters.status));
      }
      
      if (filters.organizationId) {
        q = query(q, where('participatingOrgs', 'array-contains', filters.organizationId));
      }

      if (filters.createdBy) {
        q = query(q, where('createdBy', '==', filters.createdBy));
      }

      // Apply ordering
      q = query(q, orderBy('createdAt', 'desc'));

      // Apply limit
      if (filters.limit) {
        q = query(q, limit(filters.limit));
      }

      const querySnapshot = await getDocs(q);
      const rounds = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        rounds.push({
          id: doc.id,
          ...data,
          startTime: data.startTime?.toDate(),
          endTime: data.endTime?.toDate(),
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      });

      return rounds;
    } catch (error) {
      console.error('❌ Error getting rounds:', error);
      return [];
    }
  }

  /**
   * Get active rounds
   * @returns {Promise<Array>} Array of active rounds
   */
  async getActiveRounds() {
    return this.getRounds({ status: ROUND_STATUS.ACTIVE });
  }

  /**
   * Join a round as an organization
   * @param {string} roundId - Round ID
   * @param {string} organizationId - Organization ID
   * @returns {Promise<boolean>} Success status
   */
  async joinRound(roundId, organizationId) {
    try {
      const roundRef = doc(db, ROUNDS_COLLECTION, roundId);
      const roundSnap = await getDoc(roundRef);
      
      if (!roundSnap.exists()) {
        throw new Error('Round not found');
      }

      const roundData = roundSnap.data();
      
      // Check if round is active
      if (roundData.status !== ROUND_STATUS.ACTIVE) {
        throw new Error('Round is not active');
      }

      // Check if organization is already participating
      if (roundData.participatingOrgs.includes(organizationId)) {
        console.log('Organization already participating in round');
        return true;
      }

      // Check max participants
      if (roundData.participatingOrgs.length >= roundData.maxParticipants) {
        throw new Error('Round has reached maximum participants');
      }

      // Add organization to participating orgs
      await updateDoc(roundRef, {
        participatingOrgs: [...roundData.participatingOrgs, organizationId],
        updatedAt: serverTimestamp()
      });

      console.log(`✅ Organization ${organizationId} joined round ${roundId}`);
      return true;
    } catch (error) {
      console.error('❌ Error joining round:', error);
      throw error;
    }
  }

  /**
   * Add update to round
   * @param {string} roundId - Round ID
   * @param {string} updateId - Update ID from modelUpdates collection
   * @param {Object} updateData - Update metadata
   * @returns {Promise<boolean>} Success status
   */
  async addUpdateToRound(roundId, updateId, updateData) {
    try {
      const roundRef = doc(db, ROUNDS_COLLECTION, roundId);
      const roundSnap = await getDoc(roundRef);
      
      if (!roundSnap.exists()) {
        throw new Error('Round not found');
      }

      const roundData = roundSnap.data();
      
      // Check if round is active
      if (roundData.status !== ROUND_STATUS.ACTIVE) {
        throw new Error('Round is not active');
      }

      // Add update to round
      const updatedUpdates = [...roundData.updates, updateId];
      const updatedOrgs = roundData.participatingOrgs.includes(updateData.organizationId) 
        ? roundData.participatingOrgs 
        : [...roundData.participatingOrgs, updateData.organizationId];

      // Update statistics
      const newStats = {
        totalUpdates: updatedUpdates.length,
        uniqueParticipants: updatedOrgs.length,
        averageAccuracy: this.calculateAverageAccuracy(roundData.stats, updateData),
        averageLoss: this.calculateAverageLoss(roundData.stats, updateData)
      };

      await updateDoc(roundRef, {
        updates: updatedUpdates,
        participatingOrgs: updatedOrgs,
        stats: newStats,
        updatedAt: serverTimestamp()
      });

      console.log(`✅ Update ${updateId} added to round ${roundId}`);
      return true;
    } catch (error) {
      console.error('❌ Error adding update to round:', error);
      throw error;
    }
  }

  /**
   * Update round status
   * @param {string} roundId - Round ID
   * @param {string} status - New status
   * @param {Object} additionalData - Additional data to update
   * @returns {Promise<boolean>} Success status
   */
  async updateRoundStatus(roundId, status, additionalData = {}) {
    try {
      const roundRef = doc(db, ROUNDS_COLLECTION, roundId);
      
      const updateData = {
        status,
        updatedAt: serverTimestamp(),
        ...additionalData
      };

      await updateDoc(roundRef, updateData);
      console.log(`✅ Round ${roundId} status updated to ${status}`);
      return true;
    } catch (error) {
      console.error('❌ Error updating round status:', error);
      throw error;
    }
  }

  /**
   * Complete a round and trigger aggregation
   * @param {string} roundId - Round ID
   * @returns {Promise<boolean>} Success status
   */
  async completeRound(roundId) {
    try {
      const round = await this.getRound(roundId);
      
      if (!round) {
        throw new Error('Round not found');
      }

      if (round.status !== ROUND_STATUS.ACTIVE) {
        throw new Error('Round is not active');
      }

      // Check minimum participants requirement
      if (round.settings.requireMinParticipants && 
          round.participatingOrgs.length < round.settings.requireMinParticipants) {
        throw new Error('Minimum participants requirement not met');
      }

      // Update status to aggregating
      await this.updateRoundStatus(roundId, ROUND_STATUS.AGGREGATING);

      // If auto-aggregation is enabled, trigger aggregation
      if (round.settings.autoAggregateOnComplete) {
        // This will be implemented in the aggregation engine
        console.log(`🔄 Auto-aggregation triggered for round ${roundId}`);
      }

      return true;
    } catch (error) {
      console.error('❌ Error completing round:', error);
      throw error;
    }
  }

  /**
   * Cancel a round
   * @param {string} roundId - Round ID
   * @param {string} reason - Cancellation reason
   * @returns {Promise<boolean>} Success status
   */
  async cancelRound(roundId, reason = '') {
    try {
      await this.updateRoundStatus(roundId, ROUND_STATUS.CANCELLED, {
        cancellationReason: reason,
        cancelledAt: serverTimestamp()
      });

      console.log(`✅ Round ${roundId} cancelled: ${reason}`);
      return true;
    } catch (error) {
      console.error('❌ Error cancelling round:', error);
      throw error;
    }
  }

  /**
   * Set up real-time listener for round updates
   * @param {string} roundId - Round ID
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  onRoundUpdate(roundId, callback) {
    const roundRef = doc(db, ROUNDS_COLLECTION, roundId);
    
    return onSnapshot(roundRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        callback({
          id: doc.id,
          ...data,
          startTime: data.startTime?.toDate(),
          endTime: data.endTime?.toDate(),
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      } else {
        callback(null);
      }
    });
  }

  /**
   * Set up real-time listener for all rounds
   * @param {Function} callback - Callback function
   * @param {Object} filters - Filter options
   * @returns {Function} Unsubscribe function
   */
  onRoundsUpdate(callback, filters = {}) {
    let q = query(this.roundsCollection, orderBy('createdAt', 'desc'));

    if (filters.status) {
      q = query(q, where('status', '==', filters.status));
    }

    return onSnapshot(q, (querySnapshot) => {
      const rounds = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        rounds.push({
          id: doc.id,
          ...data,
          startTime: data.startTime?.toDate(),
          endTime: data.endTime?.toDate(),
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      });
      callback(rounds);
    });
  }

  /**
   * Helper function to calculate average accuracy
   * @param {Object} currentStats - Current round statistics
   * @param {Object} newUpdate - New update data
   * @returns {number} Updated average accuracy
   */
  calculateAverageAccuracy(currentStats, newUpdate) {
    const currentTotal = currentStats.averageAccuracy * currentStats.totalUpdates;
    const newTotal = currentTotal + (newUpdate.accuracy || 0);
    return newTotal / (currentStats.totalUpdates + 1);
  }

  /**
   * Helper function to calculate average loss
   * @param {Object} currentStats - Current round statistics
   * @param {Object} newUpdate - New update data
   * @returns {number} Updated average loss
   */
  calculateAverageLoss(currentStats, newUpdate) {
    const currentTotal = currentStats.averageLoss * currentStats.totalUpdates;
    const newTotal = currentTotal + (newUpdate.loss || 0);
    return newTotal / (currentStats.totalUpdates + 1);
  }

  /**
   * Get rounds that need to be auto-completed (past end time)
   * @returns {Promise<Array>} Array of rounds to complete
   */
  async getRoundsToComplete() {
    try {
      const now = new Date();
      const q = query(
        this.roundsCollection,
        where('status', '==', ROUND_STATUS.ACTIVE),
        where('endTime', '<=', now)
      );

      const querySnapshot = await getDocs(q);
      const rounds = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        rounds.push({
          id: doc.id,
          ...data,
          startTime: data.startTime?.toDate(),
          endTime: data.endTime?.toDate(),
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      });

      return rounds;
    } catch (error) {
      console.error('❌ Error getting rounds to complete:', error);
      return [];
    }
  }
}

// Create singleton instance
export const roundManager = new RoundManager();

// Utility functions
export const roundUtils = {
  /**
   * Check if a round is active and accepting updates
   * @param {Object} round - Round object
   * @returns {boolean} True if round is active
   */
  isRoundActive(round) {
    if (!round) return false;
    
    const now = new Date();
    return round.status === ROUND_STATUS.ACTIVE && 
           round.endTime > now &&
           round.participatingOrgs.length < round.maxParticipants;
  },

  /**
   * Check if a round has expired
   * @param {Object} round - Round object
   * @returns {boolean} True if round has expired
   */
  isRoundExpired(round) {
    if (!round) return false;
    
    const now = new Date();
    return round.endTime <= now;
  },

  /**
   * Get round progress percentage
   * @param {Object} round - Round object
   * @returns {number} Progress percentage (0-100)
   */
  getRoundProgress(round) {
    if (!round) return 0;
    
    const now = new Date();
    const start = round.startTime;
    const end = round.endTime;
    
    if (now <= start) return 0;
    if (now >= end) return 100;
    
    const total = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    
    return Math.round((elapsed / total) * 100);
  },

  /**
   * Format round duration
   * @param {Object} round - Round object
   * @returns {string} Formatted duration
   */
  formatRoundDuration(round) {
    if (!round) return '';
    
    const duration = round.endTime.getTime() - round.startTime.getTime();
    const hours = Math.round(duration / (1000 * 60 * 60));
    
    if (hours < 24) {
      return `${hours} hours`;
    } else {
      const days = Math.round(hours / 24);
      return `${days} days`;
    }
  }
};

export default roundManager;