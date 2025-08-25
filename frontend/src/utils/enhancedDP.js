// Enhanced Differential Privacy utilities for ML integration
// Provides multiple noise mechanisms and advanced privacy guarantees

import { addDifferentialPrivacy as baseAddDP } from './dp';

// Noise mechanism types
export const NOISE_MECHANISMS = {
  LAPLACE: 'laplace',
  GAUSSIAN: 'gaussian',
  EXPONENTIAL: 'exponential',
  GEOMETRIC: 'geometric'
};

// Privacy budget management
export class PrivacyBudgetManager {
  constructor(initialBudget = 1.0) {
    this.totalBudget = initialBudget;
    this.usedBudget = 0;
    this.operations = [];
  }

  /**
   * Check if privacy budget is available
   * @param {number} required - Required privacy budget
   * @returns {boolean} - Whether budget is available
   */
  hasBudget(required) {
    return (this.totalBudget - this.usedBudget) >= required;
  }

  /**
   * Use privacy budget
   * @param {number} amount - Amount to use
   * @param {string} operation - Operation description
   * @returns {boolean} - Whether budget was successfully used
   */
  useBudget(amount, operation) {
    if (this.hasBudget(amount)) {
      this.usedBudget += amount;
      this.operations.push({
        timestamp: Date.now(),
        amount,
        operation,
        remaining: this.totalBudget - this.usedBudget
      });
      return true;
    }
    return false;
  }

  /**
   * Get remaining budget
   * @returns {number} - Remaining privacy budget
   */
  getRemainingBudget() {
    return this.totalBudget - this.usedBudget;
  }

  /**
   * Reset budget
   * @param {number} newBudget - New budget amount
   */
  resetBudget(newBudget = null) {
    if (newBudget !== null) {
      this.totalBudget = newBudget;
    }
    this.usedBudget = 0;
    this.operations = [];
  }

  /**
   * Get budget usage report
   * @returns {Object} - Budget usage information
   */
  getBudgetReport() {
    return {
      totalBudget: this.totalBudget,
      usedBudget: this.usedBudget,
      remainingBudget: this.getRemainingBudget(),
      usagePercentage: (this.usedBudget / this.totalBudget) * 100,
      operations: this.operations
    };
  }
}

// Enhanced noise generation functions
export class EnhancedNoiseGenerator {
  constructor(privacyBudgetManager = null) {
    this.budgetManager = privacyBudgetManager;
  }

  /**
   * Generate Laplace noise
   * @param {number} scale - Scale parameter (sensitivity/epsilon)
   * @param {number} epsilon - Privacy budget for this operation
   * @returns {number} - Laplace noise value
   */
  generateLaplaceNoise(scale = 0.5, epsilon = 0.1) {
    if (this.budgetManager && !this.budgetManager.useBudget(epsilon, 'laplace_noise')) {
      throw new Error('Insufficient privacy budget for Laplace noise');
    }

    const u = Math.random() - 0.5;
    return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
  }

  /**
   * Generate Gaussian noise
   * @param {number} scale - Scale parameter
   * @param {number} epsilon - Privacy budget
   * @param {number} delta - Failure probability
   * @returns {number} - Gaussian noise value
   */
  generateGaussianNoise(scale = 0.5, epsilon = 0.1, delta = 1e-5) {
    if (this.budgetManager && !this.budgetManager.useBudget(epsilon, 'gaussian_noise')) {
      throw new Error('Insufficient privacy budget for Gaussian noise');
    }

    // Box-Muller transform for Gaussian noise
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    
    return scale * z0;
  }

  /**
   * Generate Exponential noise
   * @param {number} scale - Scale parameter
   * @param {number} epsilon - Privacy budget
   * @returns {number} - Exponential noise value
   */
  generateExponentialNoise(scale = 0.5, epsilon = 0.1) {
    if (this.budgetManager && !this.budgetManager.useBudget(epsilon, 'exponential_noise')) {
      throw new Error('Insufficient privacy budget for Exponential noise');
    }

    const u = Math.random();
    return -scale * Math.log(u);
  }

  /**
   * Generate Geometric noise
   * @param {number} scale - Scale parameter
   * @param {number} epsilon - Privacy budget
   * @returns {number} - Geometric noise value
   */
  generateGeometricNoise(scale = 0.5, epsilon = 0.1) {
    if (this.budgetManager && !this.budgetManager.useBudget(epsilon, 'geometric_noise')) {
      throw new Error('Insufficient privacy budget for Geometric noise');
    }

    const u = Math.random();
    return Math.floor(Math.log(u) / Math.log(1 - scale));
  }
}

// Enhanced differential privacy application
export class EnhancedDifferentialPrivacy {
  constructor(noiseGenerator = null, budgetManager = null) {
    this.noiseGenerator = noiseGenerator || new EnhancedNoiseGenerator(budgetManager);
    this.budgetManager = budgetManager;
  }

  /**
   * Apply differential privacy with advanced noise mechanisms
   * @param {Object} data - Data to protect
   * @param {Object} options - Privacy options
   * @returns {Object} - Privacy-protected data
   */
  applyDifferentialPrivacy(data, options = {}) {
    const {
      mechanism = NOISE_MECHANISMS.LAPLACE,
      epsilon = 1.0,
      delta = 1e-5,
      scale = 0.5,
      featureWeights = {},
      preserveStructure = true
    } = options;

    if (this.budgetManager && !this.budgetManager.hasBudget(epsilon)) {
      throw new Error(`Insufficient privacy budget. Required: ${epsilon}, Available: ${this.budgetManager.getRemainingBudget()}`);
    }

    const protectedData = this.processData(data, {
      mechanism,
      epsilon,
      delta,
      scale,
      featureWeights,
      preserveStructure
    });

    // Add privacy metadata
    protectedData._privacyMetadata = {
      mechanism,
      epsilon,
      delta,
      scale,
      timestamp: Date.now(),
      budgetUsed: epsilon,
      remainingBudget: this.budgetManager ? this.budgetManager.getRemainingBudget() : null
    };

    return protectedData;
  }

  /**
   * Process data with specified privacy mechanism
   * @param {Object} data - Input data
   * @param {Object} options - Processing options
   * @returns {Object} - Processed data
   */
  processData(data, options) {
    const { mechanism, epsilon, scale, featureWeights, preserveStructure } = options;

    if (Array.isArray(data)) {
      return data.map(item => this.processItem(item, options));
    } else if (typeof data === 'object' && data !== null) {
      return this.processItem(data, options);
    } else if (typeof data === 'number') {
      return this.addNoiseToValue(data, mechanism, epsilon, scale);
    }

    return data;
  }

  /**
   * Process individual data item
   * @param {Object} item - Data item
   * @param {Object} options - Processing options
   * @returns {Object} - Processed item
   */
  processItem(item, options) {
    const { mechanism, epsilon, scale, featureWeights, preserveStructure } = options;
    const processedItem = preserveStructure ? { ...item } : {};

    Object.keys(item).forEach(key => {
      const value = item[key];
      
      if (typeof value === 'number') {
        // Apply feature-specific weights if provided
        const featureScale = featureWeights[key] || scale;
        processedItem[key] = this.addNoiseToValue(value, mechanism, epsilon, featureScale);
      } else if (typeof value === 'object' && value !== null) {
        // Recursively process nested objects
        processedItem[key] = this.processData(value, options);
      } else {
        // Preserve non-numeric values
        processedItem[key] = value;
      }
    });

    return processedItem;
  }

  /**
   * Add noise to a numeric value
   * @param {number} value - Original value
   * @param {string} mechanism - Noise mechanism
   * @param {number} epsilon - Privacy budget
   * @param {number} scale - Noise scale
   * @returns {number} - Noisy value
   */
  addNoiseToValue(value, mechanism, epsilon, scale) {
    let noise = 0;

    switch (mechanism) {
      case NOISE_MECHANISMS.LAPLACE:
        noise = this.noiseGenerator.generateLaplaceNoise(scale, epsilon);
        break;
      case NOISE_MECHANISMS.GAUSSIAN:
        noise = this.noiseGenerator.generateGaussianNoise(scale, epsilon);
        break;
      case NOISE_MECHANISMS.EXPONENTIAL:
        noise = this.noiseGenerator.generateExponentialNoise(scale, epsilon);
        break;
      case NOISE_MECHANISMS.GEOMETRIC:
        noise = this.noiseGenerator.generateGeometricNoise(scale, epsilon);
        break;
      default:
        noise = this.noiseGenerator.generateLaplaceNoise(scale, epsilon);
    }

    return value + noise;
  }

  /**
   * Apply adaptive privacy based on data sensitivity
   * @param {Object} data - Input data
   * @param {Object} sensitivityMap - Feature sensitivity mapping
   * @param {number} totalBudget - Total privacy budget
   * @returns {Object} - Privacy-protected data
   */
  applyAdaptivePrivacy(data, sensitivityMap, totalBudget) {
    if (!this.budgetManager) {
      throw new Error('Budget manager required for adaptive privacy');
    }

    // Calculate optimal epsilon distribution
    const featureCount = Object.keys(sensitivityMap).length;
    const baseEpsilon = totalBudget / featureCount;
    
    // Adjust epsilon based on sensitivity
    const adjustedEpsilons = {};
    Object.keys(sensitivityMap).forEach(feature => {
      const sensitivity = sensitivityMap[feature];
      adjustedEpsilons[feature] = baseEpsilon * (1 / sensitivity);
    });

    // Apply privacy with adjusted parameters
    return this.applyDifferentialPrivacy(data, {
      mechanism: NOISE_MECHANISMS.LAPLACE,
      featureWeights: adjustedEpsilons,
      preserveStructure: true
    });
  }

  /**
   * Generate privacy report
   * @param {Object} data - Privacy-protected data
   * @returns {Object} - Privacy report
   */
  generatePrivacyReport(data) {
    if (!data._privacyMetadata) {
      return { error: 'No privacy metadata found' };
    }

    const metadata = data._privacyMetadata;
    const report = {
      mechanism: metadata.mechanism,
      epsilon: metadata.epsilon,
      delta: metadata.delta,
      scale: metadata.scale,
      timestamp: metadata.timestamp,
      budgetUsed: metadata.budgetUsed,
      remainingBudget: metadata.remainingBudget,
      privacyLevel: this.calculatePrivacyLevel(metadata.epsilon),
      recommendations: this.generateRecommendations(metadata)
    };

    return report;
  }

  /**
   * Calculate privacy level based on epsilon
   * @param {number} epsilon - Privacy budget used
   * @returns {string} - Privacy level description
   */
  calculatePrivacyLevel(epsilon) {
    if (epsilon <= 0.1) return 'Very High Privacy';
    if (epsilon <= 0.5) return 'High Privacy';
    if (epsilon <= 1.0) return 'Medium Privacy';
    if (epsilon <= 5.0) return 'Low Privacy';
    return 'Very Low Privacy';
  }

  /**
   * Generate privacy recommendations
   * @param {Object} metadata - Privacy metadata
   * @returns {Array} - Array of recommendations
   */
  generateRecommendations(metadata) {
    const recommendations = [];

    if (metadata.epsilon > 1.0) {
      recommendations.push('Consider reducing epsilon for higher privacy');
    }

    if (metadata.mechanism === NOISE_MECHANISMS.LAPLACE && metadata.epsilon > 0.5) {
      recommendations.push('Consider using Gaussian mechanism for better utility');
    }

    if (this.budgetManager && metadata.remainingBudget < 0.5) {
      recommendations.push('Privacy budget running low. Consider resetting or reducing usage');
    }

    return recommendations;
  }
}

// ML-specific privacy utilities
export class MLPrivacyUtils {
  constructor(privacyEngine = null) {
    this.privacyEngine = privacyEngine || new EnhancedDifferentialPrivacy();
  }

  /**
   * Apply privacy to ML model parameters
   * @param {Object} modelParams - Model parameters
   * @param {Object} options - Privacy options
   * @returns {Object} - Privacy-protected parameters
   */
  applyPrivacyToModelParams(modelParams, options = {}) {
    const defaultOptions = {
      mechanism: NOISE_MECHANISMS.LAPLACE,
      epsilon: 0.5,
      scale: 0.01,
      preserveStructure: true
    };

    const finalOptions = { ...defaultOptions, ...options };
    return this.privacyEngine.applyDifferentialPrivacy(modelParams, finalOptions);
  }

  /**
   * Apply privacy to training data
   * @param {Array} trainingData - Training dataset
   * @param {Object} options - Privacy options
   * @returns {Array} - Privacy-protected training data
   */
  applyPrivacyToTrainingData(trainingData, options = {}) {
    const defaultOptions = {
      mechanism: NOISE_MECHANISMS.LAPLACE,
      epsilon: 1.0,
      scale: 0.1,
      preserveStructure: true
    };

    const finalOptions = { ...defaultOptions, ...options };
    return this.privacyEngine.applyDifferentialPrivacy(trainingData, finalOptions);
  }

  /**
   * Apply privacy to gradients
   * @param {Array} gradients - Model gradients
   * @param {Object} options - Privacy options
   * @returns {Array} - Privacy-protected gradients
   */
  applyPrivacyToGradients(gradients, options = {}) {
    const defaultOptions = {
      mechanism: NOISE_MECHANISMS.GAUSSIAN,
      epsilon: 0.3,
      scale: 0.05,
      preserveStructure: true
    };

    const finalOptions = { ...defaultOptions, ...options };
    return this.privacyEngine.applyDifferentialPrivacy(gradients, finalOptions);
  }

  /**
   * Calculate optimal privacy parameters for ML task
   * @param {string} taskType - Type of ML task
   * @param {number} dataSize - Size of dataset
   * @param {number} featureCount - Number of features
   * @returns {Object} - Recommended privacy parameters
   */
  calculateOptimalPrivacyParams(taskType, dataSize, featureCount) {
    const recommendations = {
      'classification': {
        epsilon: Math.min(1.0, 0.5 + (featureCount / 100)),
        mechanism: NOISE_MECHANISMS.LAPLACE,
        scale: 0.1
      },
      'regression': {
        epsilon: Math.min(1.5, 0.8 + (featureCount / 50)),
        mechanism: NOISE_MECHANISMS.GAUSSIAN,
        scale: 0.05
      },
      'clustering': {
        epsilon: Math.min(2.0, 1.0 + (featureCount / 25)),
        mechanism: NOISE_MECHANISMS.LAPLACE,
        scale: 0.15
      }
    };

    return recommendations[taskType] || recommendations.classification;
  }
}

// Create default instances
export const privacyBudgetManager = new PrivacyBudgetManager();
export const enhancedNoiseGenerator = new EnhancedNoiseGenerator(privacyBudgetManager);
export const enhancedDP = new EnhancedDifferentialPrivacy(enhancedNoiseGenerator, privacyBudgetManager);
export const mlPrivacyUtils = new MLPrivacyUtils(enhancedDP);

// Export individual functions for backward compatibility
export const addDifferentialPrivacy = (data, epsilon = 1.0, options = {}) => {
  return enhancedDP.applyDifferentialPrivacy(data, { epsilon, ...options });
};

export const generateLaplaceNoise = (scale = 0.5, epsilon = 0.1) => {
  return enhancedNoiseGenerator.generateLaplaceNoise(scale, epsilon);
};

export const generateGaussianNoise = (scale = 0.5, epsilon = 0.1, delta = 1e-5) => {
  return enhancedNoiseGenerator.generateGaussianNoise(scale, epsilon, delta);
};

export default enhancedDP;
