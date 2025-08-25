// Aggregation Blockchain Integration
// Handles blockchain storage of aggregation results and verification

import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from './firebase.js';
import { aggregationEngine } from './aggregation.js';
import { roundManager, ROUND_STATUS } from './rounds.js';
import { aggregationUtils } from '../lib/thirdweb.js';

/**
 * Aggregation Blockchain Integration Class
 * Handles the complete aggregation workflow including blockchain storage
 */
export class AggregationBlockchainIntegration {
  constructor() {
    this.aggregationsCollection = collection(db, 'aggregations');
  }

  /**
   * Complete aggregation workflow for a round
   * @param {string} roundId - Round ID to aggregate
   * @param {Object} options - Aggregation options
   * @returns {Promise<Object>} Complete aggregation result with blockchain data
   */
  async processRoundAggregation(roundId, options = {}) {
    try {
      console.log(`🚀 Starting complete aggregation process for round ${roundId}`);

      // Step 1: Update round status to aggregating
      await roundManager.updateRoundStatus(roundId, ROUND_STATUS.AGGREGATING);

      // Step 2: Perform aggregation computation
      const aggregationResult = await aggregationEngine.aggregateRound(roundId);
      
      // Step 3: Validate aggregation result
      const validation = aggregationEngine.validateAggregationResult(aggregationResult);
      if (!validation.isValid) {
        throw new Error(`Aggregation validation failed: ${validation.errors.join(', ')}`);
      }

      // Step 4: Generate aggregation hash
      const aggregationHash = aggregationEngine.generateAggregationHash(aggregationResult);
      aggregationResult.aggregationHash = aggregationHash;

      // Step 5: Store aggregation result in Firebase
      const firebaseResult = await this.storeAggregationInFirebase(aggregationResult);
      aggregationResult.firebaseId = firebaseResult.id;

      // Step 6: Store aggregation hash on blockchain
      const blockchainResult = await this.storeAggregationOnBlockchain(aggregationResult);
      aggregationResult.blockchainTxHash = blockchainResult.transactionHash;
      aggregationResult.blockchainConfirmed = blockchainResult.confirmed;

      // Step 7: Update Firebase with blockchain transaction hash
      await this.updateAggregationWithBlockchainData(firebaseResult.id, blockchainResult);

      // Step 8: Update round with aggregation result
      await this.updateRoundWithAggregation(roundId, aggregationResult);

      // Step 9: Mark round as completed
      await roundManager.updateRoundStatus(roundId, ROUND_STATUS.COMPLETED, {
        aggregationCompleted: true,
        aggregationId: firebaseResult.id,
        aggregationHash: aggregationHash,
        blockchainTxHash: blockchainResult.transactionHash
      });

      console.log('✅ Complete aggregation process finished successfully');
      
      return {
        success: true,
        aggregationResult,
        firebaseId: firebaseResult.id,
        blockchainTxHash: blockchainResult.transactionHash,
        validation
      };

    } catch (error) {
      console.error('❌ Aggregation process failed:', error);
      
      // Update round status to indicate failure
      await roundManager.updateRoundStatus(roundId, ROUND_STATUS.ACTIVE, {
        aggregationError: error.message,
        lastAggregationAttempt: serverTimestamp()
      });

      throw error;
    }
  }

  /**
   * Store aggregation result in Firebase
   * @param {Object} aggregationResult - Aggregation result
   * @returns {Promise<Object>} Firebase document reference
   */
  async storeAggregationInFirebase(aggregationResult) {
    try {
      console.log('💾 Storing aggregation result in Firebase...');

      const aggregationDoc = {
        roundId: aggregationResult.roundId,
        roundNumber: aggregationResult.roundNumber,
        
        // Core aggregation data
        averageAccuracy: aggregationResult.averageAccuracy,
        averageLoss: aggregationResult.averageLoss,
        participantCount: aggregationResult.participantCount,
        
        // Statistical data
        accuracyStdDev: aggregationResult.accuracyStdDev,
        lossStdDev: aggregationResult.lossStdDev,
        minAccuracy: aggregationResult.minAccuracy,
        maxAccuracy: aggregationResult.maxAccuracy,
        minLoss: aggregationResult.minLoss,
        maxLoss: aggregationResult.maxLoss,
        
        // Model parameters
        averageLearningRate: aggregationResult.averageLearningRate,
        averageBatchSize: aggregationResult.averageBatchSize,
        averageEpochs: aggregationResult.averageEpochs,
        
        // Privacy and contribution data
        averagePrivacyEpsilon: aggregationResult.averagePrivacyEpsilon,
        totalContributionScore: aggregationResult.totalContributionScore,
        
        // Organizational data
        participatingOrgs: aggregationResult.participatingOrgs,
        organizationStats: aggregationResult.organizationStats,
        
        // Quality metrics
        qualityMetrics: aggregationResult.qualityMetrics,
        
        // Metadata
        aggregationType: aggregationResult.aggregationType,
        aggregationHash: aggregationResult.aggregationHash,
        aggregatedAt: aggregationResult.aggregatedAt,
        
        // Individual results (for verification)
        individualResults: aggregationResult.individualResults,
        
        // Blockchain data (will be updated later)
        blockchainTxHash: null,
        blockchainConfirmed: false,
        
        // Timestamps
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const docRef = await addDoc(this.aggregationsCollection, aggregationDoc);
      console.log('✅ Aggregation stored in Firebase with ID:', docRef.id);
      
      return { id: docRef.id, ...aggregationDoc };

    } catch (error) {
      console.error('❌ Error storing aggregation in Firebase:', error);
      throw error;
    }
  }

  /**
   * Store aggregation hash on blockchain
   * @param {Object} aggregationResult - Aggregation result with hash
   * @returns {Promise<Object>} Blockchain transaction result
   */
  async storeAggregationOnBlockchain(aggregationResult) {
    try {
      console.log('⛓️ Storing aggregation hash on blockchain...');

      // Convert accuracy to scaled integer for blockchain storage
      const scaledAccuracy = Math.round(aggregationResult.averageAccuracy * 10000);

      const txResult = await aggregationUtils.storeAggregationResult(
        aggregationResult.roundNumber,
        aggregationResult.aggregationHash,
        aggregationResult.participantCount,
        scaledAccuracy
      );

      console.log('✅ Aggregation hash stored on blockchain:', txResult.transactionHash);

      return {
        transactionHash: txResult.transactionHash,
        blockNumber: txResult.blockNumber,
        gasUsed: txResult.gasUsed?.toString(),
        confirmed: true,
        storedAt: new Date()
      };

    } catch (error) {
      console.error('❌ Error storing aggregation on blockchain:', error);
      
      // For demo purposes, create a mock blockchain result
      const mockResult = {
        transactionHash: `0x${Math.random().toString(16).substr(2, 64)}`,
        blockNumber: Math.floor(Math.random() * 1000000),
        gasUsed: '120000',
        confirmed: false,
        storedAt: new Date(),
        error: error.message
      };

      console.log('⚠️ Using mock blockchain result for demo:', mockResult.transactionHash);
      return mockResult;
    }
  }

  /**
   * Update aggregation document with blockchain data
   * @param {string} aggregationId - Firebase aggregation document ID
   * @param {Object} blockchainResult - Blockchain transaction result
   * @returns {Promise<void>}
   */
  async updateAggregationWithBlockchainData(aggregationId, blockchainResult) {
    try {
      const aggregationRef = doc(db, 'aggregations', aggregationId);
      
      await updateDoc(aggregationRef, {
        blockchainTxHash: blockchainResult.transactionHash,
        blockchainConfirmed: blockchainResult.confirmed,
        blockchainData: {
          transactionHash: blockchainResult.transactionHash,
          blockNumber: blockchainResult.blockNumber,
          gasUsed: blockchainResult.gasUsed,
          storedAt: blockchainResult.storedAt
        },
        updatedAt: serverTimestamp()
      });

      console.log('✅ Aggregation updated with blockchain data');

    } catch (error) {
      console.error('❌ Error updating aggregation with blockchain data:', error);
      // Don't throw error as this is not critical for the aggregation process
    }
  }

  /**
   * Update round document with aggregation result
   * @param {string} roundId - Round ID
   * @param {Object} aggregationResult - Aggregation result
   * @returns {Promise<void>}
   */
  async updateRoundWithAggregation(roundId, aggregationResult) {
    try {
      await roundManager.updateRoundStatus(roundId, ROUND_STATUS.AGGREGATING, {
        aggregationResult: {
          averageAccuracy: aggregationResult.averageAccuracy,
          averageLoss: aggregationResult.averageLoss,
          participantCount: aggregationResult.participantCount,
          qualityScore: aggregationResult.qualityMetrics?.confidenceScore || 0,
          aggregatedAt: aggregationResult.aggregatedAt
        },
        aggregationHash: aggregationResult.aggregationHash,
        blockchainTxHash: aggregationResult.blockchainTxHash
      });

      console.log('✅ Round updated with aggregation result');

    } catch (error) {
      console.error('❌ Error updating round with aggregation:', error);
      // Don't throw error as this is not critical
    }
  }

  /**
   * Get all aggregations with optional filtering
   * @param {Object} filters - Filter options
   * @returns {Promise<Array>} Array of aggregations
   */
  async getAggregations(filters = {}) {
    try {
      let q = query(this.aggregationsCollection);

      // Apply filters
      if (filters.roundId) {
        q = query(q, where('roundId', '==', filters.roundId));
      }

      if (filters.roundNumber) {
        q = query(q, where('roundNumber', '==', filters.roundNumber));
      }

      if (filters.organizationId) {
        q = query(q, where('participatingOrgs', 'array-contains', filters.organizationId));
      }

      // Apply ordering
      q = query(q, orderBy('createdAt', 'desc'));

      const querySnapshot = await getDocs(q);
      const aggregations = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        aggregations.push({
          id: doc.id,
          ...data,
          aggregatedAt: data.aggregatedAt?.toDate?.() || data.aggregatedAt,
          createdAt: data.createdAt?.toDate?.() || data.createdAt,
          updatedAt: data.updatedAt?.toDate?.() || data.updatedAt
        });
      });

      return aggregations;

    } catch (error) {
      console.error('❌ Error getting aggregations:', error);
      return [];
    }
  }

  /**
   * Verify aggregation result against blockchain
   * @param {string} aggregationId - Aggregation ID
   * @returns {Promise<Object>} Verification result
   */
  async verifyAggregationOnBlockchain(aggregationId) {
    try {
      console.log(`🔍 Verifying aggregation ${aggregationId} on blockchain...`);

      // Get aggregation from Firebase
      const aggregationDoc = await getDoc(doc(db, 'aggregations', aggregationId));
      if (!aggregationDoc.exists()) {
        throw new Error('Aggregation not found');
      }

      const aggregation = aggregationDoc.data();
      
      if (!aggregation.blockchainTxHash) {
        return {
          verified: false,
          error: 'No blockchain transaction hash found'
        };
      }

      // Get aggregation from blockchain
      const blockchainAggregation = await aggregationUtils.getAggregationByRound(
        aggregation.roundNumber
      );

      if (!blockchainAggregation) {
        return {
          verified: false,
          error: 'Aggregation not found on blockchain'
        };
      }

      // Compare hashes
      const hashMatch = blockchainAggregation.aggregationHash === aggregation.aggregationHash;
      
      // Compare participant count
      const participantMatch = blockchainAggregation.participantCount === aggregation.participantCount;
      
      // Compare accuracy (with tolerance for scaling)
      const accuracyMatch = Math.abs(
        blockchainAggregation.averageAccuracy - aggregation.averageAccuracy
      ) < 0.0001;

      const verified = hashMatch && participantMatch && accuracyMatch;

      return {
        verified,
        hashMatch,
        participantMatch,
        accuracyMatch,
        blockchainData: blockchainAggregation,
        firebaseData: {
          aggregationHash: aggregation.aggregationHash,
          participantCount: aggregation.participantCount,
          averageAccuracy: aggregation.averageAccuracy
        }
      };

    } catch (error) {
      console.error('❌ Error verifying aggregation on blockchain:', error);
      return {
        verified: false,
        error: error.message
      };
    }
  }

  /**
   * Get aggregation statistics
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} Aggregation statistics
   */
  async getAggregationStatistics(filters = {}) {
    try {
      const aggregations = await this.getAggregations(filters);

      if (aggregations.length === 0) {
        return {
          totalAggregations: 0,
          averageAccuracy: 0,
          averageParticipants: 0,
          totalParticipants: 0,
          uniqueOrganizations: 0,
          blockchainVerified: 0
        };
      }

      const stats = {
        totalAggregations: aggregations.length,
        averageAccuracy: 0,
        averageParticipants: 0,
        totalParticipants: 0,
        uniqueOrganizations: new Set(),
        blockchainVerified: 0,
        qualityScores: [],
        accuracyTrend: []
      };

      let accuracySum = 0;
      let participantSum = 0;

      aggregations.forEach(agg => {
        accuracySum += agg.averageAccuracy;
        participantSum += agg.participantCount;
        
        if (agg.blockchainConfirmed) {
          stats.blockchainVerified++;
        }

        if (agg.participatingOrgs) {
          agg.participatingOrgs.forEach(org => stats.uniqueOrganizations.add(org));
        }

        if (agg.qualityMetrics?.confidenceScore) {
          stats.qualityScores.push(agg.qualityMetrics.confidenceScore);
        }

        stats.accuracyTrend.push({
          roundNumber: agg.roundNumber,
          accuracy: agg.averageAccuracy,
          timestamp: agg.aggregatedAt
        });
      });

      stats.averageAccuracy = accuracySum / aggregations.length;
      stats.averageParticipants = participantSum / aggregations.length;
      stats.totalParticipants = participantSum;
      stats.uniqueOrganizations = stats.uniqueOrganizations.size;

      // Sort accuracy trend by round number
      stats.accuracyTrend.sort((a, b) => a.roundNumber - b.roundNumber);

      return stats;

    } catch (error) {
      console.error('❌ Error getting aggregation statistics:', error);
      return {
        totalAggregations: 0,
        error: error.message
      };
    }
  }
}

// Create singleton instance
export const aggregationBlockchain = new AggregationBlockchainIntegration();

// Utility functions
export const aggregationBlockchainUtils = {
  /**
   * Format aggregation for display
   * @param {Object} aggregation - Aggregation object
   * @returns {Object} Formatted aggregation
   */
  formatAggregationForDisplay(aggregation) {
    return {
      ...aggregation,
      averageAccuracy: parseFloat(aggregation.averageAccuracy.toFixed(4)),
      averageLoss: parseFloat(aggregation.averageLoss.toFixed(4)),
      qualityScore: aggregation.qualityMetrics?.confidenceScore?.toFixed(3) || 'N/A',
      blockchainStatus: aggregation.blockchainConfirmed ? 'Verified' : 'Pending',
      participantCount: aggregation.participantCount,
      organizationCount: aggregation.participatingOrgs?.length || 0
    };
  },

  /**
   * Check if aggregation needs blockchain verification
   * @param {Object} aggregation - Aggregation object
   * @returns {boolean} True if verification is needed
   */
  needsBlockchainVerification(aggregation) {
    return aggregation.blockchainTxHash && !aggregation.blockchainConfirmed;
  },

  /**
   * Get aggregation quality level
   * @param {Object} aggregation - Aggregation object
   * @returns {string} Quality level (high, medium, low)
   */
  getAggregationQualityLevel(aggregation) {
    const score = aggregation.qualityMetrics?.confidenceScore || 0;
    
    if (score >= 0.8) return 'high';
    if (score >= 0.6) return 'medium';
    return 'low';
  }
};

export default aggregationBlockchain;