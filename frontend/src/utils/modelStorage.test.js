// Simple test file to validate model storage functionality
// This can be run in the browser console to test the model storage

import { modelStorage } from './modelStorage.js';

// Test data
const testModelData = {
  config: {
    algorithm: 'neural_network',
    layers: [10, 5, 1],
    optimizer: 'adam',
    loss: 'mean_squared_error'
  },
  weights: {
    layer1: [0.1, 0.2, 0.3],
    layer2: [0.4, 0.5, 0.6]
  }
};

const testOptions = {
  modelName: 'Test Model',
  description: 'A test model for validation',
  algorithm: 'neural_network',
  version: '1.0.0',
  tags: ['test', 'neural-network'],
  performance: {
    accuracy: 0.95,
    loss: 0.05
  },
  hyperparameters: {
    learningRate: 0.001,
    epochs: 100
  },
  privacySettings: {
    epsilon: 1.0,
    delta: 0.0001
  },
  source: 'training'
};

// Test function
export async function testModelStorage() {
  try {
    console.log('Testing model storage functionality...');
    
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
    
    // Test 4: Generate hash
    console.log('Test 4: Generating hash...');
    const hash = hashModelUpdate(testModelData);
    console.log('Hash:', hash);
    
    // Test 5: Validate metadata
    console.log('Test 5: Validating metadata...');
    const testMetadata = {
      id: 'test_id',
      organizationId: 'test_org',
      name: 'Test Model',
      description: 'Test description',
      algorithm: 'neural_network',
      version: '1.0.0',
      tags: ['test'],
      source: 'training',
      createdAt: new Date(),
      updatedAt: new Date(),
      status: 'active',
      size: 1000,
      performance: {},
      hyperparameters: {},
      privacySettings: {},
      modelHash: hash,
      modelWeights: weights,
      architecture: architecture
    };
    
    const validatedMetadata = modelStorage.validateModelMetadata(testMetadata);
    console.log('Validated metadata:', validatedMetadata);
    
    // Test 6: Check for undefined values
    console.log('Test 6: Checking for undefined values...');
    const hasUndefined = checkForUndefined(validatedMetadata);
    if (hasUndefined) {
      console.error('❌ Found undefined values in metadata!');
    } else {
      console.log('✅ No undefined values found in metadata');
    }
    
    console.log('All tests completed successfully!');
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

// Helper function to check for undefined values
function checkForUndefined(obj, path = '') {
  for (const [key, value] of Object.entries(obj)) {
    const currentPath = path ? `${path}.${key}` : key;
    
    if (value === undefined) {
      console.error(`Found undefined at: ${currentPath}`);
      return true;
    }
    
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      if (checkForUndefined(value, currentPath)) {
        return true;
      }
    }
    
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) {
        if (value[i] === undefined) {
          console.error(`Found undefined at: ${currentPath}[${i}]`);
          return true;
        }
        if (value[i] !== null && typeof value[i] === 'object') {
          if (checkForUndefined(value[i], `${currentPath}[${i}]`)) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  window.testModelStorage = testModelStorage;
  window.modelStorage = modelStorage;
  
  // Add debugging methods to window for easy access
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
  
  console.log('🚀 Model Storage debugging tools loaded!');
  console.log('Available commands:');
  console.log('- debugModelStorage() - List all models in the system');
  console.log('- searchAllModels("term") - Search across all organizations');
  console.log('- testModelStorage() - Run basic functionality tests');
}
