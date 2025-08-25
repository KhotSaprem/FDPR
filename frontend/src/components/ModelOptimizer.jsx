import React, { useState, useEffect } from 'react';
import { realMLEngine, ML_ALGORITHMS, mlUtils } from '../lib/realMLEngine';
import { enhancedDP } from '../utils/enhancedDP';
import { modelStorage } from '../utils/modelStorage';
import { useAuth } from '../contexts/AuthContext';
import ModelSelector from './ModelSelector';
import AnimatedCard from './animations/AnimatedCard';
import { FuturisticCard, FuturisticButton } from './theme/FuturisticTheme';

const ModelOptimizer = () => {
  const { organization } = useAuth();
  const [selectedAlgorithm, setSelectedAlgorithm] = useState(ML_ALGORITHMS.NEURAL_NETWORK);
  const [optimizationConfig, setOptimizationConfig] = useState({
    epochs: [50, 100, 200],
    batchSize: [16, 32, 64],
    learningRate: [0.001, 0.01, 0.1]
  });
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState(0);
  const [optimizationResults, setOptimizationResults] = useState([]);
  const [bestConfig, setBestConfig] = useState(null);
  const [privacySettings, setPrivacySettings] = useState({
    enabled: true,
    epsilon: 1.0,
    mechanism: 'laplace'
  });
  const [selectedBaseModel, setSelectedBaseModel] = useState(null);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [modelStorageOptions, setModelStorageOptions] = useState({
    modelName: '',
    description: '',
    tags: [],
    autoSave: true
  });

  useEffect(() => {
    initializeOptimizer();
  }, []);

  const initializeOptimizer = async () => {
    try {
      if (!realMLEngine.isInitialized) {
        await realMLEngine.initialize();
      }
      console.log('ML Engine initialized successfully');
    } catch (error) {
      console.error('Error initializing optimizer:', error);
      alert('Failed to initialize ML engine: ' + error.message);
    }
  };

  const handleAlgorithmChange = async (algorithm) => {
    setSelectedAlgorithm(algorithm);
    setOptimizationResults([]);
    setBestConfig(null);
    
    try {
      console.log(`Algorithm changed to: ${algorithm}`);
    } catch (error) {
      console.error('Error changing algorithm:', error);
    }
  };

  const startOptimization = async () => {
    if (!realMLEngine.isInitialized) {
      alert('ML Engine not initialized. Please wait for initialization to complete.');
      return;
    }

    setIsOptimizing(true);
    setOptimizationProgress(0);
    setOptimizationResults([]);

    try {
      // Generate sample data based on algorithm
      const { trainingData, validationData } = generateSampleDataForAlgorithm(selectedAlgorithm);

      const totalCombinations = Object.values(optimizationConfig).reduce(
        (total, values) => total * values.length, 1
      );
      let currentCombination = 0;

      const results = [];

      // Grid search optimization
      for (const epochs of optimizationConfig.epochs) {
        for (const batchSize of optimizationConfig.batchSize) {
          for (const learningRate of optimizationConfig.learningRate) {
            const config = { epochs, batchSize, learningRate };

            try {
              console.log(`Testing configuration ${currentCombination + 1}/${totalCombinations}:`, config);
              
              const result = await testConfiguration(trainingData, validationData, config);
              results.push({ config, ...result });
              
              currentCombination++;
              setOptimizationProgress((currentCombination / totalCombinations) * 100);
              setOptimizationResults([...results]);
              
            } catch (error) {
              console.error('Error testing configuration:', config, error);
              results.push({
                config,
                accuracy: 0,
                loss: Infinity,
                trainingTime: 0,
                error: error.message
              });
            }
          }
        }
      }

      const bestResult = findBestConfiguration(results);
      setBestConfig(bestResult);
      
      console.log('Optimization completed. Best result:', bestResult);
      
    } catch (error) {
      console.error('Optimization error:', error);
      alert('Optimization failed: ' + error.message);
    } finally {
      setIsOptimizing(false);
      setOptimizationProgress(100);
    }
  };

  const generateSampleDataForAlgorithm = (algorithm) => {
    const inputSize = 10;
    const outputSize = algorithm === ML_ALGORITHMS.LINEAR_REGRESSION ? 1 : 1;
    const taskType = algorithm === ML_ALGORITHMS.LINEAR_REGRESSION ? 'regression' : 'classification';
    
    const trainingData = realMLEngine.generateSampleData(100, inputSize, outputSize, taskType);
    const validationData = realMLEngine.generateSampleData(25, inputSize, outputSize, taskType);
    
    return { trainingData, validationData };
  };

  const testConfiguration = async (trainingData, validationData, config) => {
    try {
      // Create model based on selected algorithm
      let modelResult;
      const modelConfig = {
        inputSize: 10,
        outputSize: 1,
        learningRate: config.learningRate,
        ...config
      };

      switch (selectedAlgorithm) {
        case ML_ALGORITHMS.NEURAL_NETWORK:
          modelResult = await realMLEngine.createNeuralNetwork({
            ...modelConfig,
            hiddenLayers: [64, 32],
            outputActivation: 'sigmoid'
          });
          break;
        case ML_ALGORITHMS.LINEAR_REGRESSION:
          modelResult = await realMLEngine.createLinearRegression(modelConfig);
          break;
        case ML_ALGORITHMS.LOGISTIC_REGRESSION:
          modelResult = await realMLEngine.createLogisticRegression(modelConfig);
          break;
        case ML_ALGORITHMS.DECISION_TREE:
          modelResult = await realMLEngine.createDecisionTree({
            ...modelConfig,
            treeDepth: 5
          });
          break;
        default:
          modelResult = await realMLEngine.createNeuralNetwork(modelConfig);
      }

      const { modelId } = modelResult;
      
      // Apply differential privacy if enabled
      let privateTrainingData = trainingData;
      if (privacySettings.enabled) {
        // Apply noise to training data features
        privateTrainingData = {
          features: trainingData.features.map(row => 
            row.map(val => val + (Math.random() - 0.5) * privacySettings.epsilon * 0.1)
          ),
          labels: trainingData.labels
        };
      }

      const startTime = Date.now();
      
      // Train the model
      const trainingResult = await realMLEngine.trainModel(
        modelId, 
        privateTrainingData, 
        null, // Use validation split instead
        {
          epochs: config.epochs,
          batchSize: config.batchSize,
          validationSplit: 0.2,
          verbose: 0
        }
      );
      
      const trainingTime = Date.now() - startTime;

      // Evaluate the model
      const evaluationResult = await realMLEngine.evaluateModel(modelId, validationData);

      // Clean up the temporary model
      if (realMLEngine.models.has(modelId)) {
        const model = realMLEngine.models.get(modelId);
        model.dispose();
        realMLEngine.models.delete(modelId);
      }

      return {
        accuracy: evaluationResult.accuracy || trainingResult.finalAccuracy || 0,
        loss: evaluationResult.loss || trainingResult.finalLoss || 0,
        trainingTime,
        modelSize: calculateModelSize(modelResult.model),
        privacyApplied: privacySettings.enabled,
        privacyEpsilon: privacySettings.epsilon,
        precision: evaluationResult.precision || 0,
        recall: evaluationResult.recall || 0,
        f1Score: evaluationResult.f1Score || 0
      };
      
    } catch (error) {
      console.error('Configuration test failed:', error);
      throw error;
    }
  };

  const findBestConfiguration = (results) => {
    const validResults = results.filter(r => !r.error);
    
    if (validResults.length === 0) {
      return null;
    }

    const scoredResults = validResults.map(result => {
      const score = (
        result.accuracy * 0.4 +
        (1 - result.loss) * 0.3 +
        (1 - result.trainingTime / 10000) * 0.2 +
        (1 - result.modelSize / 1000000) * 0.1
      );
      
      return { ...result, score };
    });

    scoredResults.sort((a, b) => b.score - a.score);
    return scoredResults[0];
  };

  const calculateModelSize = (model) => {
    let size = 0;
    
    if (model.layers) {
      size += model.layers.length * 1024;
    }
    
    if (model.coefficients) {
      size += model.coefficients.length * 8;
    }
    
    return size;
  };

  const applyBestConfiguration = async () => {
    if (!bestConfig) {
      alert('No best configuration available');
      return;
    }

    try {
      // Create a new model with the best configuration
      let modelResult;
      const modelConfig = {
        inputSize: 10,
        outputSize: 1,
        learningRate: bestConfig.config.learningRate,
        ...bestConfig.config
      };

      switch (selectedAlgorithm) {
        case ML_ALGORITHMS.NEURAL_NETWORK:
          modelResult = await realMLEngine.createNeuralNetwork({
            ...modelConfig,
            hiddenLayers: [64, 32],
            outputActivation: 'sigmoid'
          });
          break;
        case ML_ALGORITHMS.LINEAR_REGRESSION:
          modelResult = await realMLEngine.createLinearRegression(modelConfig);
          break;
        case ML_ALGORITHMS.LOGISTIC_REGRESSION:
          modelResult = await realMLEngine.createLogisticRegression(modelConfig);
          break;
        case ML_ALGORITHMS.DECISION_TREE:
          modelResult = await realMLEngine.createDecisionTree({
            ...modelConfig,
            treeDepth: 5
          });
          break;
        default:
          modelResult = await realMLEngine.createNeuralNetwork(modelConfig);
      }

      console.log('Best configuration applied:', modelResult);
      alert(`Best configuration applied successfully! Model ID: ${modelResult.modelId}`);
    } catch (error) {
      console.error('Error applying best configuration:', error);
      alert('Failed to apply best configuration: ' + error.message);
    }
  };

  const handleBaseModelSelect = (model) => {
    setSelectedBaseModel(model);
    setShowModelSelector(false);
    
    // Pre-fill storage options with model info
    setModelStorageOptions(prev => ({
      ...prev,
      modelName: `${model.name} - Optimized`,
      description: `Optimized version of ${model.name} using hyperparameter optimization`,
      tags: [...(model.tags || []), 'optimized', 'hyperparameter-tuned']
    }));
  };

  const storeOptimizedModel = async () => {
    if (!bestConfig || !organization?.id) {
      alert('No optimized model available or organization not selected');
      return;
    }

    try {
      const modelData = {
        config: bestConfig.config,
        performance: {
          accuracy: bestConfig.accuracy,
          loss: bestConfig.loss,
          trainingTime: bestConfig.trainingTime
        },
        hyperparameters: bestConfig.config,
        privacySettings: privacySettings,
        baseModelId: selectedBaseModel?.id || null
      };

      const storageResult = await modelStorage.storeModel(modelData, organization.id, {
        modelName: modelStorageOptions.modelName || 'Optimized Model',
        description: modelStorageOptions.description || 'Model optimized through hyperparameter tuning',
        algorithm: selectedAlgorithm,
        version: '1.0.0',
        tags: modelStorageOptions.tags,
        performance: modelData.performance,
        hyperparameters: modelData.hyperparameters,
        privacySettings: modelData.privacySettings,
        source: 'optimization'
      });

      alert(`Model stored successfully! Model ID: ${storageResult.modelId}`);
      
      // Reset form
      setModelStorageOptions({
        modelName: '',
        description: '',
        tags: [],
        autoSave: true
      });
      
    } catch (error) {
      console.error('Error storing optimized model:', error);
      alert('Failed to store model: ' + error.message);
    }
  };

  const addTag = (tag) => {
    if (tag && !modelStorageOptions.tags.includes(tag)) {
      setModelStorageOptions(prev => ({
        ...prev,
        tags: [...prev.tags, tag]
      }));
    }
  };

  const removeTag = (tagToRemove) => {
    setModelStorageOptions(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Model Hyperparameter Optimizer
        </h1>
        <p className="text-gray-600">
          Find the optimal model configuration using grid search with differential privacy integration
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Configuration */}
        <div className="space-y-6">
          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Base Model Selection</h2>
            
            <div className="space-y-4">
              {selectedBaseModel ? (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium text-blue-900">{selectedBaseModel.name}</h4>
                    <button
                      onClick={() => setSelectedBaseModel(null)}
                      className="text-blue-600 hover:text-blue-800 text-sm underline"
                    >
                      Change
                    </button>
                  </div>
                  <p className="text-sm text-blue-700 mb-2">
                    Algorithm: {mlUtils.getAlgorithmDisplayName(selectedBaseModel.algorithm)}
                  </p>
                  <p className="text-sm text-blue-700">
                    Version: {selectedBaseModel.version}
                  </p>
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-gray-500 mb-4">No base model selected</p>
                  <FuturisticButton
                    onClick={() => setShowModelSelector(true)}
                    variant="secondary"
                  >
                    Select Base Model
                  </FuturisticButton>
                </div>
              )}
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Algorithm Selection</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ML Algorithm
                </label>
                <select
                  value={selectedAlgorithm}
                  onChange={(e) => handleAlgorithmChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {Object.entries(ML_ALGORITHMS).map(([key, value]) => (
                    <option key={key} value={value}>
                      {mlUtils.getAlgorithmDisplayName(value)}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Category: {mlUtils.getAlgorithmCategory(selectedAlgorithm)}
                </p>
              </div>
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Privacy Settings</h2>
            
            <div className="space-y-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={privacySettings.enabled}
                  onChange={(e) => setPrivacySettings(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="ml-2 text-sm text-gray-700">
                  Enable Differential Privacy
                </label>
              </div>

              {privacySettings.enabled && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Epsilon (Privacy Budget)
                    </label>
                    <input
                      type="number"
                      value={privacySettings.epsilon}
                      onChange={(e) => setPrivacySettings(prev => ({ ...prev, epsilon: parseFloat(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      step="0.1"
                      min="0.1"
                      max="10"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Noise Mechanism
                    </label>
                    <select
                      value={privacySettings.mechanism}
                      onChange={(e) => setPrivacySettings(prev => ({ ...prev, mechanism: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="laplace">Laplace</option>
                      <option value="gaussian">Gaussian</option>
                    </select>
                  </div>
                </>
              )}
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Model Storage Options</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Model Name
                </label>
                <input
                  type="text"
                  value={modelStorageOptions.modelName}
                  onChange={(e) => setModelStorageOptions(prev => ({ ...prev, modelName: e.target.value }))}
                  placeholder="Enter model name..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={modelStorageOptions.description}
                  onChange={(e) => setModelStorageOptions(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter model description..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tags
                </label>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add tag..."
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(e.target.value.trim());
                          e.target.value = '';
                        }
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => {
                        const input = document.querySelector('input[placeholder="Add tag..."]');
                        if (input) {
                          addTag(input.value.trim());
                          input.value = '';
                        }
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </div>
                  
                  {modelStorageOptions.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {modelStorageOptions.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center gap-1"
                        >
                          {tag}
                          <button
                            onClick={() => removeTag(tag)}
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={modelStorageOptions.autoSave}
                  onChange={(e) => setModelStorageOptions(prev => ({ ...prev, autoSave: e.target.checked }))}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="ml-2 text-sm text-gray-700">
                  Auto-save optimized model
                </label>
              </div>
            </div>
          </AnimatedCard>
        </div>

        {/* Right Column - Results & Control */}
        <div className="space-y-6">
          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Optimization Control</h2>
            
            <div className="space-y-4">
              <FuturisticButton
                onClick={startOptimization}
                disabled={isOptimizing}
                className="w-full"
              >
                {isOptimizing ? 'Optimizing...' : 'Start Optimization'}
              </FuturisticButton>

              {isOptimizing && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Optimization Progress</span>
                    <span>{Math.round(optimizationProgress)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${optimizationProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {bestConfig && (
                <>
                  <FuturisticButton
                    onClick={applyBestConfiguration}
                    variant="secondary"
                    className="w-full"
                  >
                    Apply Best Configuration
                  </FuturisticButton>
                  
                  <FuturisticButton
                    onClick={storeOptimizedModel}
                    variant="secondary"
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    Store Optimized Model
                  </FuturisticButton>
                </>
              )}
            </div>
          </AnimatedCard>

          {bestConfig && (
            <AnimatedCard>
              <h2 className="text-xl font-semibold mb-4">Best Configuration</h2>
              
              <div className="space-y-3">
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <h3 className="font-medium text-green-800 mb-2">Optimal Parameters:</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>Epochs: <span className="font-medium">{bestConfig.config.epochs}</span></div>
                    <div>Batch Size: <span className="font-medium">{bestConfig.config.batchSize}</span></div>
                    <div>Learning Rate: <span className="font-medium">{bestConfig.config.learningRate}</span></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {(bestConfig.accuracy * 100).toFixed(2)}%
                    </div>
                    <div className="text-blue-800">Accuracy</div>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">
                      {bestConfig.loss.toFixed(4)}
                    </div>
                    <div className="text-red-800">Loss</div>
                  </div>
                </div>

                <div className="text-xs text-gray-600">
                  <div>Training Time: {bestConfig.trainingTime}ms</div>
                  <div>Model Size: {bestConfig.modelSize} bytes</div>
                  <div>Score: {bestConfig.score.toFixed(4)}</div>
                </div>
              </div>
            </AnimatedCard>
          )}

          {optimizationResults.length > 0 && (
            <AnimatedCard>
              <h2 className="text-xl font-semibold mb-4">All Results</h2>
              
              <div className="max-h-64 overflow-y-auto space-y-2">
                {optimizationResults
                  .sort((a, b) => (b.score || 0) - (a.score || 0))
                  .slice(0, 10)
                  .map((result, index) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg text-sm">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium">Config {index + 1}</span>
                        <span className="text-xs text-gray-500">
                          {(result.accuracy * 100).toFixed(1)}% | {result.loss.toFixed(3)}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600">
                        E:{result.config.epochs} B:{result.config.batchSize} LR:{result.config.learningRate}
                      </div>
                    </div>
                  ))}
              </div>
            </AnimatedCard>
          )}
        </div>
      </div>

      {/* Model Selector Modal */}
      {showModelSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-semibold">Select Base Model</h3>
              <button
                onClick={() => setShowModelSelector(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>
            
            <ModelSelector
              onModelSelect={handleBaseModelSelect}
              filters={{ algorithm: selectedAlgorithm }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelOptimizer;
