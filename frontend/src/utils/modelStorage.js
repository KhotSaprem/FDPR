// Model Storage Utility for NoiceV2
// Handles storing and retrieving trained models without raw data

import { db } from '../lib/firebase';
import { 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  collection, 
  query, 
  where, 
  orderBy,
  updateDoc,
  deleteDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { hashModelUpdate } from './hash';

export class ModelStorage {
  constructor() {
    this.collections = {
      models: 'models',
      modelVersions: 'modelVersions',
      modelMetadata: 'modelMetadata'
    };
  }

  /**
   * Store a trained model (without raw data) into an organization
   * @param {Object} modelData - The trained model data
   * @param {string} organizationId - Organization ID
   * @param {Object} options - Storage options
   * @returns {Promise<Object>} - Stored model info
   */
  async storeModel(modelData, organizationId, options = {}) {
    try {
      if (!modelData || !organizationId) {
        throw new Error('Model data and organization ID are required');
      }

      // Validate and sanitize model data
      if (typeof modelData !== 'object' || modelData === null) {
        throw new Error('Invalid model data format');
      }

      const {
        modelName = 'Untitled Model',
        description = '',
        algorithm = 'unknown',
        version = '1.0.0',
        tags = [],
        performance = {},
        hyperparameters = {},
        privacySettings = {},
        source = 'training' // 'training', 'optimization', 'federated_aggregation'
      } = options;

      // Generate unique model ID
      const modelId = this.generateModelId();
      
      // Create model metadata (no raw data)
      const modelMetadata = {
        id: modelId,
        organizationId,
        name: modelName || 'Untitled Model',
        description: description || '',
        algorithm: algorithm || 'unknown',
        version: version || '1.0.0',
        tags: Array.isArray(tags) ? tags : [],
        source: source || 'training',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        status: 'active',
        size: (() => {
          try {
            const size = this.calculateModelSize(modelData);
            return typeof size === 'number' && !isNaN(size) ? size : 0;
          } catch (error) {
            console.warn('Error calculating model size:', error);
            return 0;
          }
        })(),
        performance: performance || {},
        hyperparameters: hyperparameters || {},
        privacySettings: privacySettings || {},
        // Store model hash for integrity verification
        modelHash: (() => {
          try {
            const hash = hashModelUpdate(modelData);
            return hash || '';
          } catch (error) {
            console.warn('Error generating model hash:', error);
            return '';
          }
        })(),
        // Store model weights/parameters (serialized)
        modelWeights: (() => {
          try {
            const weights = this.serializeModelWeights(modelData);
            return weights || {};
          } catch (error) {
            console.warn('Error serializing model weights:', error);
            return {};
          }
        })(),
        // Store model architecture (with error handling)
        architecture: (() => {
          try {
            return this.extractModelArchitecture(modelData);
          } catch (error) {
            console.warn('Error extracting architecture, using fallback:', error);
            return {
              type: 'unknown',
              layers: [],
              optimizer: 'unknown',
              loss: 'unknown'
            };
          }
        })()
      };

      // Validate all fields before storing to Firestore
      const validatedMetadata = this.validateModelMetadata(modelMetadata);
      
      // Log the validated metadata for debugging
      console.log('Storing validated model metadata:', {
        id: validatedMetadata.id,
        name: validatedMetadata.name,
        algorithm: validatedMetadata.algorithm,
        architecture: validatedMetadata.architecture,
        size: validatedMetadata.size
      });
      
      // Store in Firestore
      try {
        await setDoc(doc(db, this.collections.models, modelId), validatedMetadata);
        console.log('Model stored successfully in Firestore');
      } catch (firestoreError) {
        console.error('Firestore storage error:', firestoreError);
        console.error('Failed metadata:', validatedMetadata);
        throw new Error(`Firestore storage failed: ${firestoreError.message}`);
      }

      // Add to organization's model collection
      try {
        await this.addModelToOrganization(organizationId, modelId, validatedMetadata);
        console.log('Model added to organization successfully');
      } catch (orgError) {
        console.warn('Failed to add model to organization (non-critical):', orgError);
        // Don't throw here as the main model storage succeeded
      }

      console.log(`Model stored successfully: ${modelId}`);
      return {
        success: true,
        modelId,
        metadata: validatedMetadata
      };

    } catch (error) {
      console.error('Error storing model:', error);
      throw new Error(`Failed to store model: ${error.message}`);
    }
  }

  /**
   * Retrieve all models for an organization
   * @param {string} organizationId - Organization ID
   * @param {Object} filters - Optional filters
   * @returns {Promise<Array>} - Array of model metadata
   */
  async getOrganizationModels(organizationId, filters = {}) {
    try {
      const {
        algorithm = null,
        source = null,
        status = 'active',
        limit = 50,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = filters;

      console.log(`Fetching models for organization: ${organizationId}`);

      // First, try to get models from the main models collection
      // Start with a simple query to avoid index issues
      let q = query(
        collection(db, this.collections.models),
        where('organizationId', '==', organizationId)
      );

      // Add status filter if specified
      if (status && status !== 'all') {
        q = query(q, where('status', '==', status));
      }

      // Add algorithm filter if specified
      if (algorithm) {
        q = query(q, where('algorithm', '==', algorithm));
      }

      // Add source filter if specified
      if (source) {
        q = query(q, where('source', '==', source));
      }

      // Try to add sorting, but don't fail if it doesn't work
      try {
        q = query(q, orderBy(sortBy, sortOrder));
      } catch (sortError) {
        console.warn('Sorting failed, using default order:', sortError);
        // Rebuild query without sorting
        q = query(
          collection(db, this.collections.models),
          where('organizationId', '==', organizationId)
        );
        
        if (status && status !== 'all') {
          q = query(q, where('status', '==', status));
        }
        if (algorithm) {
          q = query(q, where('algorithm', '==', algorithm));
        }
        if (source) {
          q = query(q, where('source', '==', source));
        }
      }

      console.log('Executing query with filters:', { organizationId, status, algorithm, source });

      const querySnapshot = await getDocs(q);
      const models = [];

      querySnapshot.forEach((doc) => {
        const modelData = doc.data();
        console.log(`Found model: ${doc.id}`, { 
          name: modelData.name, 
          algorithm: modelData.algorithm,
          organizationId: modelData.organizationId 
        });
        models.push({
          id: doc.id,
          ...modelData
        });
      });

      console.log(`Found ${models.length} models in main collection`);

      // If no models found in main collection, try organization subcollection as fallback
      if (models.length === 0) {
        console.log('No models found in main collection, trying organization subcollection...');
        try {
          const orgModelsQuery = query(
            collection(db, 'organizations', organizationId, 'models')
          );
          
          const orgQuerySnapshot = await getDocs(orgModelsQuery);
          const orgModels = [];

          orgQuerySnapshot.forEach((doc) => {
            const modelData = doc.data();
            console.log(`Found model in org subcollection: ${doc.id}`, modelData);
            orgModels.push({
              id: doc.id,
              ...modelData
            });
          });

          console.log(`Found ${orgModels.length} models in organization subcollection`);
          
          // If we found models in subcollection, try to get full details from main collection
          for (const orgModel of orgModels) {
            try {
              if (orgModel.modelId) {
                const fullModel = await this.getModel(orgModel.modelId);
                if (fullModel) {
                  models.push(fullModel);
                }
              }
            } catch (modelError) {
              console.warn(`Failed to get full model ${orgModel.modelId}:`, modelError);
              // Add the org model data as fallback
              models.push(orgModel);
            }
          }
        } catch (orgError) {
          console.warn('Failed to query organization subcollection:', orgError);
        }
      }

      // Apply limit after combining results
      const limitedModels = models.slice(0, limit);
      console.log(`Returning ${limitedModels.length} models (limited from ${models.length})`);
      
      return limitedModels;

    } catch (error) {
      console.error('Error retrieving organization models:', error);
      
      // Try fallback approach - get models from organization subcollection
      try {
        console.log('Trying fallback approach...');
        const orgModelsQuery = query(
          collection(db, 'organizations', organizationId, 'models')
        );
        
        const orgQuerySnapshot = await getDocs(orgModelsQuery);
        const fallbackModels = [];

        orgQuerySnapshot.forEach((doc) => {
          fallbackModels.push({
            id: doc.id,
            ...doc.data()
          });
        });

        console.log(`Fallback found ${fallbackModels.length} models`);
        return fallbackModels.slice(0, filters.limit || 50);
        
      } catch (fallbackError) {
        console.error('Fallback approach also failed:', fallbackError);
        throw new Error(`Failed to retrieve models: ${error.message}`);
      }
    }
  }

  /**
   * Get a specific model by ID
   * @param {string} modelId - Model ID
   * @returns {Promise<Object>} - Model metadata and weights
   */
  async getModel(modelId) {
    try {
      console.log(`Attempting to retrieve model: ${modelId}`);
      
      const modelDoc = await getDoc(doc(db, this.collections.models, modelId));
      
      if (!modelDoc.exists()) {
        console.warn(`Model ${modelId} not found in main collection`);
        throw new Error('Model not found');
      }

      const modelData = modelDoc.data();
      console.log(`Retrieved model ${modelId}:`, { 
        name: modelData.name, 
        algorithm: modelData.algorithm,
        organizationId: modelData.organizationId 
      });
      
      // Deserialize model weights
      const deserializedWeights = this.deserializeModelWeights(modelData.modelWeights);
      
      return {
        ...modelData,
        modelWeights: deserializedWeights
      };

    } catch (error) {
      console.error('Error retrieving model:', error);
      
      // Try to find the model in organization subcollections as fallback
      try {
        console.log(`Trying to find model ${modelId} in organization subcollections...`);
        
        // This is a more complex fallback - we'd need to search through all organizations
        // For now, just throw the original error
        throw error;
      } catch (fallbackError) {
        throw new Error(`Failed to retrieve model: ${error.message}`);
      }
    }
  }

  /**
   * Update model metadata
   * @param {string} modelId - Model ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} - Updated model info
   */
  async updateModel(modelId, updates) {
    try {
      const updateData = {
        ...updates,
        updatedAt: serverTimestamp()
      };

      await updateDoc(doc(db, this.collections.models, modelId), updateData);

      console.log(`Model updated successfully: ${modelId}`);
      return { success: true, modelId };

    } catch (error) {
      console.error('Error updating model:', error);
      throw new Error(`Failed to update model: ${error.message}`);
    }
  }

  /**
   * Delete a model (soft delete by setting status to 'deleted')
   * @param {string} modelId - Model ID
   * @returns {Promise<Object>} - Deletion result
   */
  async deleteModel(modelId) {
    try {
      await this.updateModel(modelId, { status: 'deleted' });
      console.log(`Model deleted successfully: ${modelId}`);
      return { success: true, modelId };

    } catch (error) {
      console.error('Error deleting model:', error);
      throw new Error(`Failed to delete model: ${error.message}`);
    }
  }

  /**
   * Get model version history
   * @param {string} modelId - Model ID
   * @returns {Promise<Array>} - Version history
   */
  async getModelVersions(modelId) {
    try {
      const versionsQuery = query(
        collection(db, this.collections.modelVersions),
        where('modelId', '==', modelId),
        orderBy('version', 'desc')
      );

      const querySnapshot = await getDocs(versionsQuery);
      const versions = [];

      querySnapshot.forEach((doc) => {
        versions.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return versions;

    } catch (error) {
      console.error('Error retrieving model versions:', error);
      throw new Error(`Failed to retrieve model versions: ${error.message}`);
    }
  }

  /**
   * Add model to organization's model collection
   * @param {string} organizationId - Organization ID
   * @param {string} modelId - Model ID
   * @param {Object} modelMetadata - Model metadata
   */
  async addModelToOrganization(organizationId, modelId, modelMetadata) {
    try {
      const orgModelRef = doc(db, 'organizations', organizationId, 'models', modelId);
      await setDoc(orgModelRef, {
        modelId,
        name: modelMetadata.name,
        algorithm: modelMetadata.algorithm,
        version: modelMetadata.version,
        source: modelMetadata.source,
        createdAt: modelMetadata.createdAt,
        performance: modelMetadata.performance
      });
    } catch (error) {
      console.error('Error adding model to organization:', error);
      // Don't throw here as the main model storage succeeded
    }
  }

  /**
   * Generate unique model ID
   * @returns {string} - Unique model ID
   */
  generateModelId() {
    return `model_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Calculate model size in bytes
   * @param {Object} modelData - Model data
   * @returns {number} - Model size in bytes
   */
  calculateModelSize(modelData) {
    try {
      if (!modelData || typeof modelData !== 'object') {
        return 0;
      }
      
      const serialized = JSON.stringify(modelData);
      const size = new Blob([serialized]).size;
      return typeof size === 'number' && !isNaN(size) ? size : 0;
    } catch (error) {
      console.warn('Error calculating model size:', error);
      return 0;
    }
  }

  /**
   * Serialize model weights for storage
   * @param {Object} modelData - Model data
   * @returns {Object} - Serialized weights
   */
  serializeModelWeights(modelData) {
    try {
      // Ensure modelData is valid
      if (!modelData || typeof modelData !== 'object') {
        return {};
      }

      // Extract weights from different model types
      if (modelData.weights) {
        return modelData.weights || {};
      }
      
      if (modelData.coefficients) {
        return {
          coefficients: modelData.coefficients || [],
          intercept: modelData.intercept || 0
        };
      }

      if (modelData.layers && Array.isArray(modelData.layers)) {
        return {
          layers: modelData.layers.map(layer => ({
            weights: layer.weights || [],
            bias: layer.bias || 0
          }))
        };
      }

      // For TensorFlow.js models
      if (modelData.model && typeof modelData.model.getWeights === 'function') {
        try {
          const weights = modelData.model.getWeights();
          if (Array.isArray(weights)) {
            return weights.map(w => ({
              shape: w.shape || [],
              data: Array.from(w.dataSync())
            }));
          }
        } catch (tfError) {
          console.warn('Error getting TensorFlow.js weights:', tfError);
        }
      }

      return {};
    } catch (error) {
      console.warn('Error serializing model weights:', error);
      return {};
    }
  }

  /**
   * Deserialize model weights from storage
   * @param {Object} serializedWeights - Serialized weights
   * @returns {Object} - Deserialized weights
   */
  deserializeModelWeights(serializedWeights) {
    try {
      // Return as-is for now, can be enhanced for specific model types
      return serializedWeights;
    } catch (error) {
      console.warn('Error deserializing model weights:', error);
      return {};
    }
  }

  /**
   * Extract model architecture information
   * @param {Object} modelData - Model data
   * @returns {Object} - Architecture info
   */
  extractModelArchitecture(modelData) {
    try {
      // Ensure modelData is valid
      if (!modelData || typeof modelData !== 'object') {
        return {
          type: 'unknown',
          layers: [],
          optimizer: 'unknown',
          loss: 'unknown'
        };
      }

      if (modelData.config && typeof modelData.config === 'object') {
        return {
          type: modelData.config.algorithm || 'unknown',
          layers: Array.isArray(modelData.config.layers) ? modelData.config.layers : [],
          optimizer: modelData.config.optimizer || 'unknown',
          loss: modelData.config.loss || 'unknown'
        };
      }

      if (modelData.architecture && typeof modelData.architecture === 'object') {
        // Ensure all architecture fields have fallback values
        return {
          type: modelData.architecture.type || 'unknown',
          layers: Array.isArray(modelData.architecture.layers) ? modelData.architecture.layers : [],
          optimizer: modelData.architecture.optimizer || 'unknown',
          loss: modelData.architecture.loss || 'unknown'
        };
      }

      return {
        type: 'unknown',
        layers: [],
        optimizer: 'unknown',
        loss: 'unknown'
      };
    } catch (error) {
      console.warn('Error extracting model architecture:', error);
      return {
        type: 'unknown',
        layers: [],
        optimizer: 'unknown',
        loss: 'unknown'
      };
    }
  }

  /**
   * Validate model metadata before storing to Firestore
   * @param {Object} metadata - Model metadata to validate
   * @returns {Object} - Validated metadata with fallback values
   */
  validateModelMetadata(metadata) {
    try {
      const validated = { ...metadata };
      
      // Ensure all string fields have valid values
      validated.name = validated.name || 'Untitled Model';
      validated.description = validated.description || '';
      validated.algorithm = validated.algorithm || 'unknown';
      validated.version = validated.version || '1.0.0';
      validated.source = validated.source || 'training';
      validated.status = validated.status || 'active';
      validated.modelHash = validated.modelHash || '';
      
      // Ensure array fields are arrays
      validated.tags = Array.isArray(validated.tags) ? validated.tags : [];
      validated.layers = Array.isArray(validated.layers) ? validated.layers : [];
      
      // Ensure object fields are objects
      validated.performance = validated.performance || {};
      validated.hyperparameters = validated.hyperparameters || {};
      validated.privacySettings = validated.privacySettings || {};
      validated.architecture = validated.architecture || {
        type: 'unknown',
        layers: [],
        optimizer: 'unknown',
        loss: 'unknown'
      };
      
      // Ensure numeric fields are numbers
      validated.size = typeof validated.size === 'number' ? validated.size : 0;
      
      // Ensure modelWeights is not undefined
      validated.modelWeights = validated.modelWeights || {};
      
      return validated;
    } catch (error) {
      console.warn('Error validating metadata, using fallback values:', error);
      return {
        id: metadata.id || 'unknown',
        organizationId: metadata.organizationId || 'unknown',
        name: 'Untitled Model',
        description: '',
        algorithm: 'unknown',
        version: '1.0.0',
        tags: [],
        source: 'training',
        createdAt: metadata.createdAt,
        updatedAt: metadata.updatedAt,
        status: 'active',
        size: 0,
        performance: {},
        hyperparameters: {},
        privacySettings: {},
        modelHash: '',
        modelWeights: {},
        architecture: {
          type: 'unknown',
          layers: [],
          optimizer: 'unknown',
          loss: 'unknown'
        }
      };
    }
  }

  /**
   * Search models by name or description
   * @param {string} organizationId - Organization ID
   * @param {string} searchTerm - Search term
   * @returns {Promise<Array>} - Matching models
   */
  async searchModels(organizationId, searchTerm) {
    try {
      const models = await this.getOrganizationModels(organizationId);
      
      if (!searchTerm) return models;

      const searchLower = searchTerm.toLowerCase();
      return models.filter(model => 
        model.name.toLowerCase().includes(searchLower) ||
        model.description.toLowerCase().includes(searchLower) ||
        model.algorithm.toLowerCase().includes(searchLower) ||
        model.tags.some(tag => tag.toLowerCase().includes(searchLower))
      );

    } catch (error) {
      console.error('Error searching models:', error);
      throw new Error(`Failed to search models: ${error.message}`);
    }
  }

  /**
   * Search models across all organizations (for debugging)
   * @param {string} searchTerm - Search term
   * @returns {Promise<Array>} - Matching models
   */
  async searchAllModels(searchTerm) {
    try {
      console.log(`Searching all models for term: ${searchTerm}`);
      
      // Search in main collection
      const mainModelsQuery = query(collection(db, this.collections.models));
      const mainSnapshot = await getDocs(mainModelsQuery);
      const allModels = [];
      
      mainSnapshot.forEach((doc) => {
        const data = doc.data();
        allModels.push({
          id: doc.id,
          ...data
        });
      });
      
      if (!searchTerm) return allModels;

      const searchLower = searchTerm.toLowerCase();
      const filteredModels = allModels.filter(model => 
        (model.name && model.name.toLowerCase().includes(searchLower)) ||
        (model.description && model.description.toLowerCase().includes(searchLower)) ||
        (model.algorithm && model.algorithm.toLowerCase().includes(searchLower)) ||
        (model.tags && Array.isArray(model.tags) && model.tags.some(tag => tag.toLowerCase().includes(searchLower)))
      );
      
      console.log(`Found ${filteredModels.length} models matching "${searchTerm}"`);
      return filteredModels;

    } catch (error) {
      console.error('Error searching all models:', error);
      throw new Error(`Failed to search all models: ${error.message}`);
    }
  }

  /**
   * Get models for an organization without any filters (for debugging)
   * @param {string} organizationId - Organization ID
   * @returns {Promise<Array>} - Array of model metadata
   */
  async getOrganizationModelsSimple(organizationId) {
    try {
      console.log(`Getting models for organization (simple query): ${organizationId}`);
      
      // Simple query without complex filters
      const q = query(
        collection(db, this.collections.models),
        where('organizationId', '==', organizationId)
      );
      
      const querySnapshot = await getDocs(q);
      const models = [];
      
      querySnapshot.forEach((doc) => {
        const modelData = doc.data();
        console.log(`Found model: ${doc.id}`, { 
          name: modelData.name, 
          algorithm: modelData.algorithm,
          organizationId: modelData.organizationId,
          status: modelData.status
        });
        models.push({
          id: doc.id,
          ...modelData
        });
      });
      
      console.log(`Simple query found ${models.length} models`);
      return models;
      
    } catch (error) {
      console.error('Error in simple query:', error);
      throw error;
    }
  }

  /**
   * Debug method to list all models in the system
   * @returns {Promise<Array>} - All models
   */
  async debugListAllModels() {
    try {
      console.log('Debug: Listing all models in the system...');
      
      // Get all models from main collection
      const mainModelsQuery = query(collection(db, this.collections.models));
      const mainSnapshot = await getDocs(mainModelsQuery);
      const mainModels = [];
      
      mainSnapshot.forEach((doc) => {
        const data = doc.data();
        mainModels.push({
          id: doc.id,
          name: data.name || 'Unknown',
          algorithm: data.algorithm || 'Unknown',
          organizationId: data.organizationId || 'Unknown',
          status: data.status || 'Unknown',
          source: data.source || 'Unknown'
        });
      });
      
      console.log(`Main collection has ${mainModels.length} models:`, mainModels);
      
      // Try to get organization models
      const orgsQuery = query(collection(db, 'organizations'));
      const orgsSnapshot = await getDocs(orgsQuery);
      const orgModels = [];
      
      for (const orgDoc of orgsSnapshot.docs) {
        try {
          const orgModelsQuery = query(collection(db, 'organizations', orgDoc.id, 'models'));
          const orgModelsSnapshot = await getDocs(orgModelsQuery);
          
          orgModelsSnapshot.forEach((modelDoc) => {
            const data = modelDoc.data();
            orgModels.push({
              orgId: orgDoc.id,
              modelId: modelDoc.id,
              name: data.name || 'Unknown',
              algorithm: data.algorithm || 'Unknown',
              source: data.source || 'Unknown'
            });
          });
        } catch (orgError) {
          console.warn(`Failed to query models for org ${orgDoc.id}:`, orgError);
        }
      }
      
      console.log(`Organization subcollections have ${orgModels.length} model references:`, orgModels);
      
      return {
        mainCollection: mainModels,
        organizationSubcollections: orgModels,
        totalMain: mainModels.length,
        totalOrg: orgModels.length
      };
      
    } catch (error) {
      console.error('Error in debug list all models:', error);
      throw error;
    }
  }

  /**
   * Get model statistics for an organization
   * @param {string} organizationId - Organization ID
   * @returns {Promise<Object>} - Model statistics
   */
  async getModelStatistics(organizationId) {
    try {
      const models = await this.getOrganizationModels(organizationId);
      
      const stats = {
        total: models.length,
        byAlgorithm: {},
        bySource: {},
        byStatus: {},
        totalSize: 0,
        averagePerformance: {
          accuracy: 0,
          loss: 0
        }
      };

      models.forEach(model => {
        // Count by algorithm
        stats.byAlgorithm[model.algorithm] = (stats.byAlgorithm[model.algorithm] || 0) + 1;
        
        // Count by source
        stats.bySource[model.source] = (stats.bySource[model.source] || 0) + 1;
        
        // Count by status
        stats.byStatus[model.status] = (stats.byStatus[model.status] || 0) + 1;
        
        // Accumulate size
        stats.totalSize += model.size || 0;
        
        // Accumulate performance metrics
        if (model.performance && model.performance.accuracy) {
          stats.averagePerformance.accuracy += model.performance.accuracy;
        }
        if (model.performance && model.performance.loss) {
          stats.averagePerformance.loss += model.performance.loss;
        }
      });

      // Calculate averages
      if (models.length > 0) {
        stats.averagePerformance.accuracy /= models.length;
        stats.averagePerformance.loss /= models.length;
      }

      return stats;

    } catch (error) {
      console.error('Error getting model statistics:', error);
      throw new Error(`Failed to get model statistics: ${error.message}`);
    }
  }
}

// Create singleton instance
export const modelStorage = new ModelStorage();

// Add debugging methods to the global modelStorage instance
if (typeof window !== 'undefined') {
  // Make debugging methods available globally
  window.debugModelStorage = async () => {
    try {
      console.log('🔍 Debugging Model Storage...');
      const allModels = await modelStorage.debugListAllModels();
      console.log('📊 Debug Results:', allModels);
      return allModels;
    } catch (error) {
      console.error('❌ Debug failed:', error);
    }
  };
  
  window.searchAllModels = async (searchTerm) => {
    try {
      console.log(`🔍 Searching all models for: "${searchTerm}"`);
      const results = await modelStorage.searchAllModels(searchTerm);
      console.log(`✅ Found ${results.length} models:`, results);
      return results;
    } catch (error) {
      console.error('❌ Search failed:', error);
    }
  };
  
  window.testModelStorage = async () => {
    try {
      console.log('🧪 Testing Model Storage...');
      
      // Test data
      const testModelData = {
        config: {
          algorithm: 'test_algorithm',
          layers: [10, 5, 1],
          optimizer: 'adam',
          loss: 'mse'
        },
        weights: { test: [0.1, 0.2, 0.3] }
      };
      
      // Test 1: Extract architecture
      console.log('Test 1: Extracting architecture...');
      const architecture = modelStorage.extractModelArchitecture(testModelData);
      console.log('Architecture:', architecture);
      
      // Test 2: Serialize weights
      console.log('Test 2: Serializing weights...');
      const weights = modelStorage.serializeModelWeights(testModelData);
      console.log('Weights:', weights);
      
      // Test 3: Calculate size
      console.log('Test 3: Calculating size...');
      const size = modelStorage.calculateModelSize(testModelData);
      console.log('Size:', size);
      
      console.log('✅ All tests completed successfully!');
      
    } catch (error) {
      console.error('❌ Test failed:', error);
    }
  };
  
  window.checkCurrentOrg = () => {
    try {
      console.log('🔍 Checking current organization...');
      
      // Try to get organization ID from various sources
      const orgId = window.authContext?.organizationId || 
                   window.user?.organizationId || 
                   window.currentUser?.organizationId ||
                   'Not found';
      
      console.log('Current organization ID:', orgId);
      
      // Also check if we can access the auth context
      if (window.authContext) {
        console.log('Auth context available:', window.authContext);
      }
      
      if (window.user) {
        console.log('User object available:', window.user);
      }
      
      return orgId;
    } catch (error) {
      console.error('❌ Check current org failed:', error);
      return 'Error';
    }
  };
  
  window.getModelsSimple = async (orgId) => {
    try {
      console.log(`🔍 Getting models for organization (simple): ${orgId}`);
      const models = await modelStorage.getOrganizationModelsSimple(orgId);
      console.log(`✅ Found ${models.length} models with simple query:`, models);
      return models;
    } catch (error) {
      console.error('❌ Simple query failed:', error);
      return [];
    }
  };
  
  console.log('🚀 Model Storage debugging tools loaded!');
  console.log('Available commands:');
  console.log('- checkCurrentOrg() - Check your current organization ID');
  console.log('- getModelsSimple("orgId") - Get models with simple query (no filters)');
  console.log('- debugModelStorage() - List all models in the system');
  console.log('- searchAllModels("term") - Search across all organizations');
  console.log('- testModelStorage() - Run basic functionality tests');
  console.log('- modelStorage - Access the model storage instance directly');
}

export default modelStorage;
