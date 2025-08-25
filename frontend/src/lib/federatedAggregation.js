// Federated Aggregation Engine for NoiceV2
// Implements various aggregation strategies for federated learning

import { enhancedDP, NOISE_MECHANISMS } from '../utils/enhancedDP';
import { hashModelUpdate } from '../utils/hash';

// Aggregation strategies
export const AGGREGATION_STRATEGIES = {
  FED_AVG: 'fed_avg',
  FED_SGD: 'fed_sgd',
  FED_PROX: 'fed_prox',
  WEIGHTED_AVG: 'weighted_avg',
  MEDIAN: 'median',
  TRIMMED_MEAN: 'trimmed_mean'
};

// Aggregation configuration
export const AGGREGATION_CONFIG = {
  [AGGREGATION_STRATEGIES.FED_AVG]: {
    name: 'Federated Averaging',
    description: 'Standard federated averaging of model parameters',
    requiresDataSize: true,
    supportsPrivacy: true
  },
  [AGGREGATION_STRATEGIES.WEIGHTED_AVG]: {
    name: 'Weighted Averaging',
    description: 'Data size weighted model aggregation',
    requiresDataSize: true,
    supportsPrivacy: true
  },
  [AGGREGATION_STRATEGIES.MEDIAN]: {
    name: 'Median Aggregation',
    description: 'Robust aggregation using median of parameters',
    requiresDataSize: false,
    supportsPrivacy: true
  }
};

// Federated Aggregation Engine
export class FederatedAggregationEngine {
  constructor(config = {}) {
    this.config = {
      strategy: AGGREGATION_STRATEGIES.FED_AVG,
      privacyEnabled: true,
      epsilon: 1.0,
      minParticipants: 2,
      maxParticipants: 100,
      aggregationThreshold: 0.8,
      ...config
    };
    
    this.roundHistory = [];
    this.currentRound = null;
    this.participants = new Map();
  }

  /**
   * Start a new federated learning round
   */
  startRound(roundConfig = {}) {
    const roundId = `round_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.currentRound = {
      id: roundId,
      strategy: this.config.strategy,
      startTime: Date.now(),
      status: 'active',
      participants: new Set(),
      contributions: new Map(),
      globalModel: null,
      roundNumber: this.roundHistory.length + 1,
      config: { ...this.config, ...roundConfig }
    };

    console.log(`Started federated learning round: ${roundId}`);
    return this.currentRound;
  }

  /**
   * Register a participant for the current round
   */
  registerParticipant(participantId, participantInfo) {
    if (!this.currentRound || this.currentRound.status !== 'active') {
      throw new Error('No active round to register for');
    }

    if (this.currentRound.participants.size >= this.config.maxParticipants) {
      throw new Error('Maximum participants reached for this round');
    }

    const participant = {
      id: participantId,
      organizationId: participantInfo.organizationId,
      dataSize: participantInfo.dataSize || 0,
      modelVersion: participantInfo.modelVersion || '1.0.0',
      registrationTime: Date.now(),
      ...participantInfo
    };

    this.currentRound.participants.add(participantId);
    this.participants.set(participantId, participant);

    console.log(`Registered participant: ${participantId} for round: ${this.currentRound.id}`);
    return true;
  }

  /**
   * Submit model update from a participant
   */
  submitModelUpdate(participantId, modelUpdate) {
    if (!this.currentRound || this.currentRound.status !== 'active') {
      throw new Error('No active round to submit to');
    }

    if (!this.currentRound.participants.has(participantId)) {
      throw new Error('Participant not registered for this round');
    }

    // Validate model update
    const validatedUpdate = this.validateModelUpdate(modelUpdate);
    
    // Apply differential privacy if enabled
    let privateUpdate = validatedUpdate;
    if (this.config.privacyEnabled) {
      privateUpdate = this.applyPrivacyToUpdate(validatedUpdate);
    }

    // Store contribution
    this.currentRound.contributions.set(participantId, {
      update: privateUpdate,
      timestamp: Date.now(),
      privacyApplied: this.config.privacyEnabled
    });

    console.log(`Model update submitted by: ${participantId}`);
    return true;
  }

  /**
   * Validate model update structure
   */
  validateModelUpdate(modelUpdate) {
    const requiredFields = ['parameters', 'metrics', 'metadata'];
    
    for (const field of requiredFields) {
      if (!modelUpdate[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    return {
      ...modelUpdate,
      submissionTime: Date.now(),
      updateHash: hashModelUpdate(modelUpdate)
    };
  }

  /**
   * Apply differential privacy to model update
   */
  applyPrivacyToUpdate(modelUpdate) {
    const privacyOptions = {
      mechanism: NOISE_MECHANISMS.LAPLACE,
      epsilon: this.config.epsilon,
      scale: 0.01,
      preserveStructure: true
    };

    const privateParameters = enhancedDP.applyDifferentialPrivacy(
      modelUpdate.parameters,
      privacyOptions
    );

    return {
      ...modelUpdate,
      parameters: privateParameters,
      privacyMetadata: {
        applied: true,
        epsilon: this.config.epsilon,
        mechanism: NOISE_MECHANISMS.LAPLACE,
        timestamp: Date.now()
      }
    };
  }

  /**
   * Check if aggregation can proceed
   */
  checkAggregationReadiness() {
    if (!this.currentRound) {
      return { ready: false, reason: 'No active round' };
    }

    const participantCount = this.currentRound.participants.size;
    const contributionCount = this.currentRound.contributions.size;
    const threshold = Math.ceil(participantCount * this.config.aggregationThreshold);

    return {
      ready: contributionCount >= threshold && contributionCount >= this.config.minParticipants,
      participantCount,
      contributionCount,
      threshold,
      minParticipants: this.config.minParticipants,
      reason: contributionCount < threshold ? 'Insufficient contributions' : 'Ready for aggregation'
    };
  }

  /**
   * Perform federated aggregation
   */
  async performAggregation() {
    const readiness = this.checkAggregationReadiness();
    if (!readiness.ready) {
      throw new Error(`Cannot perform aggregation: ${readiness.reason}`);
    }

    console.log(`Starting aggregation for round: ${this.currentRound.id}`);
    
    const startTime = Date.now();
    let aggregatedModel;

    try {
      // Perform aggregation based on strategy
      switch (this.config.strategy) {
        case AGGREGATION_STRATEGIES.FED_AVG:
          aggregatedModel = await this.federatedAveraging();
          break;
        case AGGREGATION_STRATEGIES.WEIGHTED_AVG:
          aggregatedModel = await this.weightedAveraging();
          break;
        case AGGREGATION_STRATEGIES.MEDIAN:
          aggregatedModel = await this.medianAggregation();
          break;
        case AGGREGATION_STRATEGIES.TRIMMED_MEAN:
          aggregatedModel = await this.trimmedMeanAggregation();
          break;
        default:
          throw new Error(`Unsupported aggregation strategy: ${this.config.strategy}`);
      }

      // Complete the round
      this.completeRound(aggregatedModel);

      const aggregationTime = Date.now() - startTime;
      
      return {
        roundId: this.currentRound.id,
        strategy: this.config.strategy,
        participantCount: this.currentRound.participants.size,
        contributionCount: this.currentRound.contributions.size,
        aggregatedModel,
        aggregationTime,
        privacyApplied: this.config.privacyEnabled
      };

    } catch (error) {
      console.error('Aggregation failed:', error);
      this.currentRound.status = 'failed';
      this.currentRound.error = error.message;
      throw error;
    }
  }

  /**
   * Federated Averaging (FedAvg) aggregation
   */
  async federatedAveraging() {
    const contributions = Array.from(this.currentRound.contributions.values());
    
    if (contributions.length === 0) {
      throw new Error('No contributions to aggregate');
    }

    // Get the first contribution to determine structure
    const firstUpdate = contributions[0].update;
    const aggregatedParameters = {};

    // Aggregate each parameter
    for (const [paramKey, paramValue] of Object.entries(firstUpdate.parameters)) {
      if (typeof paramValue === 'number') {
        // Numeric parameter - calculate average
        let sum = 0;
        let count = 0;
        
        for (const contribution of contributions) {
          const update = contribution.update;
          if (update.parameters[paramKey] !== undefined) {
            sum += update.parameters[paramKey];
            count++;
          }
        }
        
        aggregatedParameters[paramKey] = count > 0 ? sum / count : 0;
      } else if (Array.isArray(paramValue)) {
        // Array parameter - element-wise average
        const arrayLength = paramValue.length;
        aggregatedParameters[paramKey] = new Array(arrayLength).fill(0);
        
        for (let i = 0; i < arrayLength; i++) {
          let sum = 0;
          let count = 0;
          
          for (const contribution of contributions) {
            const update = contribution.update;
            if (update.parameters[paramKey] && update.parameters[paramKey][i] !== undefined) {
              sum += update.parameters[paramKey][i];
              count++;
            }
          }
          
          aggregatedParameters[paramKey][i] = count > 0 ? sum / count : 0;
        }
      } else {
        // Non-numeric parameter - use first value
        aggregatedParameters[paramKey] = paramValue;
      }
    }

    // Aggregate metrics
    const aggregatedMetrics = this.aggregateMetrics(contributions);

    return {
      parameters: aggregatedParameters,
      metrics: aggregatedMetrics,
      metadata: {
        aggregationStrategy: AGGREGATION_STRATEGIES.FED_AVG,
        participantCount: contributions.length,
        aggregationTime: Date.now(),
        roundId: this.currentRound.id
      }
    };
  }

  /**
   * Weighted averaging based on data size
   */
  async weightedAveraging() {
    const contributions = Array.from(this.currentRound.contributions.entries());
    
    if (contributions.length === 0) {
      throw new Error('No contributions to aggregate');
    }

    // Calculate total data size
    let totalDataSize = 0;
    for (const [participantId, contribution] of contributions) {
      const participant = this.participants.get(participantId);
      totalDataSize += participant.dataSize || 1;
    }

    // Get the first contribution to determine structure
    const firstUpdate = contributions[0][1].update;
    const aggregatedParameters = {};

    // Aggregate each parameter with weights
    for (const [paramKey, paramValue] of Object.entries(firstUpdate.parameters)) {
      if (typeof paramValue === 'number') {
        // Numeric parameter - weighted average
        let weightedSum = 0;
        
        for (const [participantId, contribution] of contributions) {
          const participant = this.participants.get(participantId);
          const weight = (participant.dataSize || 1) / totalDataSize;
          const update = contribution.update;
          
          if (update.parameters[paramKey] !== undefined) {
            weightedSum += update.parameters[paramKey] * weight;
          }
        }
        
        aggregatedParameters[paramKey] = weightedSum;
      } else if (Array.isArray(paramValue)) {
        // Array parameter - element-wise weighted average
        const arrayLength = paramValue.length;
        aggregatedParameters[paramKey] = new Array(arrayLength).fill(0);
        
        for (let i = 0; i < arrayLength; i++) {
          let weightedSum = 0;
          
          for (const [participantId, contribution] of contributions) {
            const participant = this.participants.get(participantId);
            const weight = (participant.dataSize || 1) / totalDataSize;
            const update = contribution.update;
            
            if (update.parameters[paramKey] && update.parameters[paramKey][i] !== undefined) {
              weightedSum += update.parameters[paramKey][i] * weight;
            }
          }
          
          aggregatedParameters[paramKey][i] = weightedSum;
        }
      } else {
        // Non-numeric parameter - use first value
        aggregatedParameters[paramKey] = paramValue;
      }
    }

    // Aggregate metrics
    const aggregatedMetrics = this.aggregateMetrics(contributions.map(([, c]) => c));

    return {
      parameters: aggregatedParameters,
      metrics: aggregatedMetrics,
      metadata: {
        aggregationStrategy: AGGREGATION_STRATEGIES.WEIGHTED_AVG,
        participantCount: contributions.length,
        totalDataSize,
        aggregationTime: Date.now(),
        roundId: this.currentRound.id
      }
    };
  }

  /**
   * Median-based aggregation for robustness
   */
  async medianAggregation() {
    const contributions = Array.from(this.currentRound.contributions.values());
    
    if (contributions.length === 0) {
      throw new Error('No contributions to aggregate');
    }

    // Get the first contribution to determine structure
    const firstUpdate = contributions[0].update;
    const aggregatedParameters = {};

    // Aggregate each parameter using median
    for (const [paramKey, paramValue] of Object.entries(firstUpdate.parameters)) {
      if (typeof paramValue === 'number') {
        // Numeric parameter - median
        const values = [];
        for (const contribution of contributions) {
          const update = contribution.update;
          if (update.parameters[paramKey] !== undefined) {
            values.push(update.parameters[paramKey]);
          }
        }
        aggregatedParameters[paramKey] = this.calculateMedian(values);
      } else if (Array.isArray(paramValue)) {
        // Array parameter - element-wise median
        const arrayLength = paramValue.length;
        aggregatedParameters[paramKey] = new Array(arrayLength).fill(0);
        
        for (let i = 0; i < arrayLength; i++) {
          const values = [];
          for (const contribution of contributions) {
            const update = contribution.update;
            if (update.parameters[paramKey] && update.parameters[paramKey][i] !== undefined) {
              values.push(update.parameters[paramKey][i]);
            }
          }
          aggregatedParameters[paramKey][i] = this.calculateMedian(values);
        }
      } else {
        // Non-numeric parameter - use first value
        aggregatedParameters[paramKey] = paramValue;
      }
    }

    // Aggregate metrics
    const aggregatedMetrics = this.aggregateMetrics(contributions);

    return {
      parameters: aggregatedParameters,
      metrics: aggregatedMetrics,
      metadata: {
        aggregationStrategy: AGGREGATION_STRATEGIES.MEDIAN,
        participantCount: contributions.length,
        aggregationTime: Date.now(),
        roundId: this.currentRound.id
      }
    };
  }

  /**
   * Trimmed mean aggregation for robustness
   */
  async trimmedMeanAggregation() {
    const contributions = Array.from(this.currentRound.contributions.values());
    
    if (contributions.length === 0) {
      throw new Error('No contributions to aggregate');
    }

    // Calculate trim percentage (remove top and bottom 10%)
    const trimPercentage = 0.1;
    const trimCount = Math.floor(contributions.length * trimPercentage);

    // Get the first contribution to determine structure
    const firstUpdate = contributions[0].update;
    const aggregatedParameters = {};

    // Aggregate each parameter using trimmed mean
    for (const [paramKey, paramValue] of Object.entries(firstUpdate.parameters)) {
      if (typeof paramValue === 'number') {
        // Numeric parameter - trimmed mean
        const values = [];
        for (const contribution of contributions) {
          const update = contribution.update;
          if (update.parameters[paramKey] !== undefined) {
            values.push(update.parameters[paramKey]);
          }
        }
        aggregatedParameters[paramKey] = this.calculateTrimmedMean(values, trimCount);
      } else if (Array.isArray(paramValue)) {
        // Array parameter - element-wise trimmed mean
        const arrayLength = paramValue.length;
        aggregatedParameters[paramKey] = new Array(arrayLength).fill(0);
        
        for (let i = 0; i < arrayLength; i++) {
          const values = [];
          for (const contribution of contributions) {
            const update = contribution.update;
            if (update.parameters[paramKey] && update.parameters[paramKey][i] !== undefined) {
              values.push(update.parameters[paramKey][i]);
            }
          }
          aggregatedParameters[paramKey][i] = this.calculateTrimmedMean(values, trimCount);
        }
      } else {
        // Non-numeric parameter - use first value
        aggregatedParameters[paramKey] = paramValue;
      }
    }

    // Aggregate metrics
    const aggregatedMetrics = this.aggregateMetrics(contributions);

    return {
      parameters: aggregatedParameters,
      metrics: aggregatedMetrics,
      metadata: {
        aggregationStrategy: AGGREGATION_STRATEGIES.TRIMMED_MEAN,
        participantCount: contributions.length,
        trimPercentage,
        trimCount,
        aggregationTime: Date.now(),
        roundId: this.currentRound.id
      }
    };
  }

  /**
   * Aggregate metrics from all contributions
   */
  aggregateMetrics(contributions) {
    if (contributions.length === 0) return {};

    const firstMetrics = contributions[0].update.metrics;
    const aggregatedMetrics = {};

    for (const [metricKey, metricValue] of Object.entries(firstMetrics)) {
      if (typeof metricValue === 'number') {
        // Numeric metric - calculate average
        let sum = 0;
        let count = 0;
        
        for (const contribution of contributions) {
          const metrics = contribution.update.metrics;
          if (metrics[metricKey] !== undefined) {
            sum += metrics[metricKey];
            count++;
          }
        }
        
        aggregatedMetrics[metricKey] = count > 0 ? sum / count : 0;
      } else {
        // Non-numeric metric - use first value
        aggregatedMetrics[metricKey] = metricValue;
      }
    }

    return aggregatedMetrics;
  }

  /**
   * Calculate median of an array of numbers
   */
  calculateMedian(values) {
    if (values.length === 0) return 0;
    
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    } else {
      return sorted[mid];
    }
  }

  /**
   * Calculate trimmed mean of an array of numbers
   */
  calculateTrimmedMean(values, trimCount) {
    if (values.length === 0) return 0;
    
    const sorted = values.slice().sort((a, b) => a - b);
    const trimmed = sorted.slice(trimCount, -trimCount);
    
    if (trimmed.length === 0) return 0;
    
    const sum = trimmed.reduce((acc, val) => acc + val, 0);
    return sum / trimmed.length;
  }

  /**
   * Complete the current round
   */
  completeRound(aggregatedModel) {
    if (!this.currentRound) return;

    this.currentRound.status = 'completed';
    this.currentRound.endTime = Date.now();
    this.currentRound.globalModel = aggregatedModel;
    this.currentRound.duration = this.currentRound.endTime - this.currentRound.startTime;

    // Store round history
    this.roundHistory.push({
      ...this.currentRound,
      participants: Array.from(this.currentRound.participants),
      contributions: Array.from(this.currentRound.contributions.entries())
    });

    console.log(`Round ${this.currentRound.id} completed successfully`);
  }

  /**
   * Get round history
   */
  getRoundHistory() {
    return this.roundHistory;
  }

  /**
   * Get current round status
   */
  getCurrentRound() {
    return this.currentRound;
  }

  /**
   * Get participant information
   */
  getParticipant(participantId) {
    return this.participants.get(participantId);
  }

  /**
   * Get all participants
   */
  getAllParticipants() {
    return Array.from(this.participants.values());
  }

  /**
   * Update aggregation configuration
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    console.log('Aggregation configuration updated:', this.config);
  }

  /**
   * Reset the aggregation engine
   */
  reset() {
    this.currentRound = null;
    this.roundHistory = [];
    this.participants.clear();
    console.log('Federated aggregation engine reset');
  }
}

// Create default instance
export const federatedAggregationEngine = new FederatedAggregationEngine();

// Utility functions
export const aggregationUtils = {
  getStrategyDisplayName(strategy) {
    return AGGREGATION_CONFIG[strategy]?.name || strategy;
  },

  getStrategyDescription(strategy) {
    return AGGREGATION_CONFIG[strategy]?.description || 'No description available';
  },

  requiresDataSize(strategy) {
    return AGGREGATION_CONFIG[strategy]?.requiresDataSize || false;
  },

  supportsPrivacy(strategy) {
    return AGGREGATION_CONFIG[strategy]?.supportsPrivacy || false;
  },

  getAllStrategies() {
    return Object.entries(AGGREGATION_CONFIG).map(([key, config]) => ({
      key,
      name: config.name,
      description: config.description,
      requiresDataSize: config.requiresDataSize,
      supportsPrivacy: config.supportsPrivacy
    }));
  }
};

export default federatedAggregationEngine;
