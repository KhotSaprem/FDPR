// Federated Learning Aggregation Engine
// Handles aggregation computation, update fetching, and result validation

import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { db } from './firebase.js';
import { roundManager, ROUND_STATUS } from './rounds.js';
import { generateSHA256Hash } from '../utils/hash.js';

/**
 * Aggregation Engine Class
 * Handles federated learning aggregation computations
 */
export class AggregationEngine {
  constructor() {
    this.updatesCollection = collection(db, 'modelUpdates');
  }

  /**
   * Aggregate all updates for a specific round
   * @param {string} roundId - Round ID to aggregate
   * @returns {Promise<Object>} Aggregation result
   */
  async aggregateRound(roundId) {
    try {
      console.log(`🔄 Starting aggregation for round ${roundId}`);

      // 1. Get round information
      const round = await roundManager.getRound(roundId);
      if (!round) {
        throw new Error('Round not found');
      }

      if (round.status !== ROUND_STATUS.AGGREGATING && round.status !== ROUND_STATUS.ACTIVE) {
        throw new Error(`Round status is ${round.status}, cannot aggregate`);
      }

      // 2. Fetch all updates for the round
      const updates = await this.fetchRoundUpdates(roundId, round.roundNumber);
      
      if (updates.length === 0) {
        throw new Error('No updates found for this round');
      }

      console.log(`📊 Found ${updates.length} updates to aggregate`);

      // 3. Validate updates
      const validUpdates = this.validateUpdates(updates);
      console.log(`✅ ${validUpdates.length} valid updates for aggregation`);

      if (validUpdates.length === 0) {
        throw new Error('No valid updates found for aggregation');
      }

      // 4. Compute aggregation
      const aggregationResult = this.computeSimpleAverage(validUpdates);
      
      // 5. Add metadata
      aggregationResult.roundId = roundId;
      aggregationResult.roundNumber = round.roundNumber;
      aggregationResult.participantCount = validUpdates.length;
      aggregationResult.aggregatedAt = new Date();
      aggregationResult.participatingOrgs = [...new Set(validUpdates.map(u => u.organizationId))];

      console.log('🎯 Aggregation completed:', aggregationResult);
      return aggregationResult;

    } catch (error) {
      console.error('❌ Aggregation failed:', error);
      throw error;
    }
  }

  /**
   * Fetch all updates for a specific round
   * @param {string} roundId - Round ID
   * @param {number} roundNumber - Round number
   * @returns {Promise<Array>} Array of updates
   */
  async fetchRoundUpdates(roundId, roundNumber) {
    try {
      // Method 1: Get updates from round document
      const round = await roundManager.getRound(roundId);
      if (round && round.updates && round.updates.length > 0) {
        const updates = [];
        
        for (const updateId of round.updates) {
          const updateDoc = await getDoc(doc(db, 'modelUpdates', updateId));
          if (updateDoc.exists()) {
            updates.push({
              id: updateDoc.id,
              ...updateDoc.data(),
              timestamp: updateDoc.data().timestamp?.toDate?.() || updateDoc.data().timestamp
            });
          }
        }
        
        return updates;
      }

      // Method 2: Query updates by round number (fallback)
      const q = query(
        this.updatesCollection,
        where('roundNumber', '==', roundNumber),
        orderBy('timestamp', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const updates = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        updates.push({
          id: doc.id,
          ...data,
          timestamp: data.timestamp?.toDate?.() || data.timestamp
        });
      });

      return updates;

    } catch (error) {
      console.error('❌ Error fetching round updates:', error);
      
      // Fallback to localStorage for demo purposes
      const storedUpdates = JSON.parse(localStorage.getItem('modelUpdates') || '[]');
      return storedUpdates.filter(update => 
        update.roundNumber === roundNumber || 
        update.roundId === roundId
      );
    }
  }

  /**
   * Validate updates before aggregation
   * @param {Array} updates - Array of updates
   * @returns {Array} Array of valid updates
   */
  validateUpdates(updates) {
    return updates.filter(update => {
      // Check required fields
      if (!update.accuracy || !update.loss) {
        console.warn(`⚠️ Update ${update.id} missing accuracy or loss`);
        return false;
      }

      // Check value ranges
      if (update.accuracy < 0 || update.accuracy > 1) {
        console.warn(`⚠️ Update ${update.id} has invalid accuracy: ${update.accuracy}`);
        return false;
      }

      if (update.loss < 0) {
        console.warn(`⚠️ Update ${update.id} has invalid loss: ${update.loss}`);
        return false;
      }

      // Check for reasonable values
      if (update.accuracy < 0.1 || update.accuracy > 0.999) {
        console.warn(`⚠️ Update ${update.id} has suspicious accuracy: ${update.accuracy}`);
        // Don't filter out, just warn
      }

      return true;
    });
  }

  /**
   * Compute simple average aggregation
   * @param {Array} updates - Array of valid updates
   * @returns {Object} Aggregation result
   */
  computeSimpleAverage(updates) {
    const n = updates.length;
    
    // Initialize aggregation result
    const result = {
      aggregationType: 'simple_average',
      participantCount: n,
      
      // Core metrics
      averageAccuracy: 0,
      averageLoss: 0,
      
      // Additional metrics
      accuracyStdDev: 0,
      lossStdDev: 0,
      minAccuracy: Number.MAX_VALUE,
      maxAccuracy: Number.MIN_VALUE,
      minLoss: Number.MAX_VALUE,
      maxLoss: Number.MIN_VALUE,
      
      // Model parameters (if available)
      averageLearningRate: 0,
      averageBatchSize: 0,
      averageEpochs: 0,
      
      // Privacy metrics
      averagePrivacyEpsilon: 0,
      totalContributionScore: 0,
      
      // Organizational breakdown
      organizationStats: {},
      
      // Raw data for verification
      individualResults: []
    };

    // First pass: compute sums and track min/max
    let accuracySum = 0;
    let lossSum = 0;
    let learningRateSum = 0;
    let batchSizeSum = 0;
    let epochsSum = 0;
    let privacyEpsilonSum = 0;
    let contributionScoreSum = 0;

    const accuracyValues = [];
    const lossValues = [];

    updates.forEach(update => {
      // Core metrics
      accuracySum += update.accuracy;
      lossSum += update.loss;
      accuracyValues.push(update.accuracy);
      lossValues.push(update.loss);
      
      // Track min/max
      result.minAccuracy = Math.min(result.minAccuracy, update.accuracy);
      result.maxAccuracy = Math.max(result.maxAccuracy, update.accuracy);
      result.minLoss = Math.min(result.minLoss, update.loss);
      result.maxLoss = Math.max(result.maxLoss, update.loss);
      
      // Model parameters
      if (update.learningRate) learningRateSum += update.learningRate;
      if (update.batchSize) batchSizeSum += update.batchSize;
      if (update.epochs) epochsSum += update.epochs;
      
      // Privacy metrics
      if (update.privacyEpsilon) privacyEpsilonSum += update.privacyEpsilon;
      if (update.contributionScore) contributionScoreSum += update.contributionScore;
      
      // Organization stats
      const orgId = update.organizationId || 'unknown';
      if (!result.organizationStats[orgId]) {
        result.organizationStats[orgId] = {
          updateCount: 0,
          totalAccuracy: 0,
          totalLoss: 0,
          averageAccuracy: 0,
          averageLoss: 0,
          contributionScore: 0
        };
      }
      
      result.organizationStats[orgId].updateCount++;
      result.organizationStats[orgId].totalAccuracy += update.accuracy;
      result.organizationStats[orgId].totalLoss += update.loss;
      result.organizationStats[orgId].contributionScore += (update.contributionScore || 0);
      
      // Store individual result
      result.individualResults.push({
        updateId: update.id,
        organizationId: orgId,
        accuracy: update.accuracy,
        loss: update.loss,
        timestamp: update.timestamp,
        contributionScore: update.contributionScore || 0
      });
    });

    // Compute averages
    result.averageAccuracy = accuracySum / n;
    result.averageLoss = lossSum / n;
    result.averageLearningRate = learningRateSum / n;
    result.averageBatchSize = batchSizeSum / n;
    result.averageEpochs = epochsSum / n;
    result.averagePrivacyEpsilon = privacyEpsilonSum / n;
    result.totalContributionScore = contributionScoreSum;

    // Compute standard deviations
    result.accuracyStdDev = this.calculateStandardDeviation(accuracyValues, result.averageAccuracy);
    result.lossStdDev = this.calculateStandardDeviation(lossValues, result.averageLoss);

    // Finalize organization stats
    Object.keys(result.organizationStats).forEach(orgId => {
      const orgStats = result.organizationStats[orgId];
      orgStats.averageAccuracy = orgStats.totalAccuracy / orgStats.updateCount;
      orgStats.averageLoss = orgStats.totalLoss / orgStats.updateCount;
    });

    // Add quality metrics
    result.qualityMetrics = this.calculateQualityMetrics(result);

    return result;
  }

  /**
   * Calculate standard deviation
   * @param {Array} values - Array of values
   * @param {number} mean - Mean value
   * @returns {number} Standard deviation
   */
  calculateStandardDeviation(values, mean) {
    const squaredDifferences = values.map(value => Math.pow(value - mean, 2));
    const avgSquaredDiff = squaredDifferences.reduce((sum, diff) => sum + diff, 0) / values.length;
    return Math.sqrt(avgSquaredDiff);
  }

  /**
   * Calculate quality metrics for the aggregation
   * @param {Object} result - Aggregation result
   * @returns {Object} Quality metrics
   */
  calculateQualityMetrics(result) {
    return {
      // Consistency metrics
      accuracyConsistency: 1 - (result.accuracyStdDev / result.averageAccuracy),
      lossConsistency: result.averageLoss > 0 ? 1 - (result.lossStdDev / result.averageLoss) : 1,
      
      // Participation metrics
      organizationDiversity: Object.keys(result.organizationStats).length,
      participationBalance: this.calculateParticipationBalance(result.organizationStats),
      
      // Performance metrics
      performanceScore: result.averageAccuracy * (1 - result.averageLoss),
      improvementPotential: 1 - result.averageAccuracy,
      
      // Confidence metrics
      confidenceScore: this.calculateConfidenceScore(result)
    };
  }

  /**
   * Calculate participation balance across organizations
   * @param {Object} orgStats - Organization statistics
   * @returns {number} Balance score (0-1, higher is more balanced)
   */
  calculateParticipationBalance(orgStats) {
    const updateCounts = Object.values(orgStats).map(stat => stat.updateCount);
    const totalUpdates = updateCounts.reduce((sum, count) => sum + count, 0);
    const expectedCount = totalUpdates / updateCounts.length;
    
    const variance = updateCounts.reduce((sum, count) => {
      return sum + Math.pow(count - expectedCount, 2);
    }, 0) / updateCounts.length;
    
    const maxVariance = Math.pow(expectedCount, 2);
    return Math.max(0, 1 - (variance / maxVariance));
  }

  /**
   * Calculate confidence score for the aggregation
   * @param {Object} result - Aggregation result
   * @returns {number} Confidence score (0-1)
   */
  calculateConfidenceScore(result) {
    // Factors that increase confidence:
    // - More participants
    // - Lower standard deviation
    // - Higher accuracy
    // - More balanced participation
    
    const participantFactor = Math.min(1, result.participantCount / 10); // Normalize to 10 participants
    const consistencyFactor = Math.max(0, 1 - result.accuracyStdDev);
    const accuracyFactor = result.averageAccuracy;
    const balanceFactor = result.qualityMetrics?.participationBalance || 0.5;
    
    return (participantFactor + consistencyFactor + accuracyFactor + balanceFactor) / 4;
  }

  /**
   * Generate aggregation hash for blockchain storage
   * @param {Object} aggregationResult - Aggregation result
   * @returns {string} SHA256 hash
   */
  generateAggregationHash(aggregationResult) {
    // Create a deterministic string representation
    const hashData = {
      roundNumber: aggregationResult.roundNumber,
      participantCount: aggregationResult.participantCount,
      averageAccuracy: Math.round(aggregationResult.averageAccuracy * 10000) / 10000,
      averageLoss: Math.round(aggregationResult.averageLoss * 10000) / 10000,
      aggregatedAt: aggregationResult.aggregatedAt.toISOString(),
      participatingOrgs: aggregationResult.participatingOrgs.sort()
    };

    return generateHash(JSON.stringify(hashData));
  }

  /**
   * Validate aggregation result
   * @param {Object} aggregationResult - Aggregation result to validate
   * @returns {Object} Validation result
   */
  validateAggregationResult(aggregationResult) {
    const validation = {
      isValid: true,
      errors: [],
      warnings: []
    };

    // Check required fields
    const requiredFields = ['averageAccuracy', 'averageLoss', 'participantCount'];
    requiredFields.forEach(field => {
      if (aggregationResult[field] === undefined || aggregationResult[field] === null) {
        validation.errors.push(`Missing required field: ${field}`);
        validation.isValid = false;
      }
    });

    // Check value ranges
    if (aggregationResult.averageAccuracy < 0 || aggregationResult.averageAccuracy > 1) {
      validation.errors.push(`Invalid average accuracy: ${aggregationResult.averageAccuracy}`);
      validation.isValid = false;
    }

    if (aggregationResult.averageLoss < 0) {
      validation.errors.push(`Invalid average loss: ${aggregationResult.averageLoss}`);
      validation.isValid = false;
    }

    if (aggregationResult.participantCount < 1) {
      validation.errors.push(`Invalid participant count: ${aggregationResult.participantCount}`);
      validation.isValid = false;
    }

    // Check for warnings
    if (aggregationResult.participantCount < 3) {
      validation.warnings.push('Low participant count may affect aggregation quality');
    }

    if (aggregationResult.accuracyStdDev > 0.1) {
      validation.warnings.push('High accuracy standard deviation indicates inconsistent results');
    }

    if (aggregationResult.qualityMetrics?.confidenceScore < 0.7) {
      validation.warnings.push('Low confidence score in aggregation result');
    }

    return validation;
  }
}

// Create singleton instance
export const aggregationEngine = new AggregationEngine();

// Utility functions
export const aggregationUtils = {
  /**
   * Format aggregation result for display
   * @param {Object} result - Aggregation result
   * @returns {Object} Formatted result
   */
  formatAggregationResult(result) {
    return {
      ...result,
      averageAccuracy: parseFloat(result.averageAccuracy.toFixed(4)),
      averageLoss: parseFloat(result.averageLoss.toFixed(4)),
      accuracyStdDev: parseFloat(result.accuracyStdDev.toFixed(4)),
      lossStdDev: parseFloat(result.lossStdDev.toFixed(4)),
      averagePrivacyEpsilon: parseFloat(result.averagePrivacyEpsilon.toFixed(3))
    };
  },

  /**
   * Compare two aggregation results
   * @param {Object} result1 - First result
   * @param {Object} result2 - Second result
   * @returns {Object} Comparison result
   */
  compareAggregationResults(result1, result2) {
    return {
      accuracyImprovement: result2.averageAccuracy - result1.averageAccuracy,
      lossImprovement: result1.averageLoss - result2.averageLoss, // Lower loss is better
      participantChange: result2.participantCount - result1.participantCount,
      consistencyChange: result2.accuracyStdDev - result1.accuracyStdDev
    };
  }
};

export default aggregationEngine;