import React, { useState, useEffect } from 'react';
import { mlEngine, ML_ALGORITHMS, mlUtils } from '../lib/mlEngine';
import { addDifferentialPrivacy } from '../utils/dp';
import { dataInputProcessor, dataUtils } from '../utils/dataInput';
import { modelStorage } from '../utils/modelStorage';
import { useAuth } from '../contexts/AuthContext';
import AnimatedCard from './animations/AnimatedCard';
import { FuturisticCard, FuturisticButton } from './theme/FuturisticTheme';

const MLTrainingInterface = () => {
  const { organization } = useAuth();
  const [selectedAlgorithm, setSelectedAlgorithm] = useState(ML_ALGORITHMS.NEURAL_NETWORK);
  const [trainingData, setTrainingData] = useState([]);
  const [validationData, setValidationData] = useState([]);
  const [modelConfig, setModelConfig] = useState({});
  const [isTraining, setIsTraining] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [currentModel, setCurrentModel] = useState(null);
  const [trainingHistory, setTrainingHistory] = useState([]);
  const [privacySettings, setPrivacySettings] = useState({
    enabled: true,
    epsilon: 1.0,
    delta: 1e-5,
    noiseType: 'laplace'
  });
  const [modelStorageOptions, setModelStorageOptions] = useState({
    modelName: '',
    description: '',
    tags: [],
    autoSave: true
  });

  useEffect(() => {
    // Initialize with sample data
    generateSampleData();
    
    // Initialize ML engine
    initializeModel();
  }, []);

  const generateSampleData = () => {
    const sampleData = dataUtils.generateSampleData('classification', 100, 3);
    setTrainingData(sampleData.slice(0, Math.floor(sampleData.length * 0.8)));
    setValidationData(sampleData.slice(Math.floor(sampleData.length * 0.8)));
  };

  const handleDataUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const processedData = await dataInputProcessor.processFileUpload(file);
      setTrainingData(processedData.trainingData);
      setValidationData(processedData.validationData);
      
      alert(`Data loaded successfully! ${processedData.metadata.totalRows} rows, ${processedData.metadata.features.length} features`);
      console.log('Data metadata:', processedData.metadata);
    } catch (error) {
      alert(`Error processing file: ${error.message}`);
    }
  };

  const handleDataInput = () => {
    const dataInput = prompt('Enter training data as JSON array (e.g., [{"feature1": 1, "feature2": 2, "target": 0}])');
    if (!dataInput) return;

    try {
      const data = JSON.parse(dataInput);
      const processedData = dataInputProcessor.processData(data);
      
      setTrainingData(processedData.trainingData);
      setValidationData(processedData.validationData);
      alert(`Data loaded successfully! ${processedData.metadata.totalRows} rows, ${processedData.metadata.features.length} features`);
    } catch (error) {
      alert(`Error processing data: ${error.message}`);
    }
  };

  const clearData = () => {
    setTrainingData([]);
    setValidationData([]);
    alert('Training data cleared. Data is not stored permanently for privacy.');
  };

  const initializeModel = async () => {
    try {
      const model = await mlEngine.initializeModel(selectedAlgorithm, modelConfig);
      setCurrentModel(model);
      console.log('Model initialized:', model);
    } catch (error) {
      console.error('Error initializing model:', error);
    }
  };

  const handleAlgorithmChange = async (algorithm) => {
    setSelectedAlgorithm(algorithm);
    setModelConfig({});
    
    try {
      const model = await mlEngine.initializeModel(algorithm, {});
      setCurrentModel(model);
    } catch (error) {
      console.error('Error changing algorithm:', error);
    }
  };

  const handlePrivacySettingChange = (setting, value) => {
    const newSettings = { ...privacySettings, [setting]: value };
    setPrivacySettings(newSettings);
    mlEngine.updatePrivacySettings(newSettings);
  };

  const startTraining = async () => {
    if (!currentModel || trainingData.length === 0) {
      alert('Please ensure model is initialized and training data is available');
      return;
    }

    setIsTraining(true);
    setTrainingProgress(0);

    try {
      // Simulate training progress
      const progressInterval = setInterval(() => {
        setTrainingProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + Math.random() * 10;
        });
      }, 200);

      // Start training
      const result = await mlEngine.trainModel(trainingData, {
        epochs: modelConfig.epochs || 100,
        batchSize: modelConfig.batchSize || 32,
        validationSplit: 0.2
      });

      clearInterval(progressInterval);
      setTrainingProgress(100);

      // Update training history
      setTrainingHistory(prev => [...prev, {
        timestamp: Date.now(),
        algorithm: selectedAlgorithm,
        result,
        privacySettings
      }]);

      // Update current model
      setCurrentModel(mlEngine.getModelSummary());

      console.log('Training completed:', result);
    } catch (error) {
      console.error('Training error:', error);
      alert('Training failed: ' + error.message);
    } finally {
      setIsTraining(false);
      setTrainingProgress(0);
    }
  };

  const startHyperparameterOptimization = async () => {
    if (!currentModel || trainingData.length === 0 || validationData.length === 0) {
      alert('Please ensure model is initialized and both training and validation data are available');
      return;
    }

    setIsOptimizing(true);

    try {
      const result = await mlEngine.findBestModelFit(
        trainingData,
        validationData,
        {
          learningRate: [0.001, 0.01, 0.1],
          batchSize: [16, 32, 64],
          epochs: [50, 100, 200]
        }
      );

      // Update model with best configuration
      setCurrentModel(mlEngine.getModelSummary());
      setModelConfig(result.config);

      console.log('Hyperparameter optimization completed:', result);
      alert(`Best configuration found! Accuracy: ${(result.accuracy * 100).toFixed(2)}%`);
    } catch (error) {
      console.error('Optimization error:', error);
      alert('Optimization failed: ' + error.message);
    } finally {
      setIsOptimizing(false);
    }
  };

  const exportModel = () => {
    try {
      const exportedModel = mlEngine.exportModel();
      const dataStr = JSON.stringify(exportedModel, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const link = document.createElement('a');
      link.href = URL.createObjectURL(dataBlob);
      link.download = `model_${selectedAlgorithm}_${Date.now()}.json`;
      link.click();
      
      console.log('Model exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      alert('Export failed: ' + error.message);
    }
  };

  const importModel = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedModel = JSON.parse(e.target.result);
        mlEngine.importModel(importedModel);
        
        setCurrentModel(mlEngine.getModelSummary());
        setSelectedAlgorithm(importedModel.model.config.algorithm);
        setPrivacySettings(importedModel.privacySettings);
        setTrainingHistory(importedModel.trainingHistory || []);
        
        console.log('Model imported successfully');
        alert('Model imported successfully!');
      } catch (error) {
        console.error('Import error:', error);
        alert('Import failed: Invalid model file');
      }
    };
    reader.readAsText(file);
  };

  const storeTrainedModel = async () => {
    if (!currentModel || !organization?.id) {
      alert('No trained model available or organization not selected');
      return;
    }

    try {
      const modelData = {
        config: currentModel.config,
        performance: currentModel.metrics,
        hyperparameters: modelConfig,
        privacySettings: privacySettings,
        trainingData: {
          trainingSize: trainingData.length,
          validationSize: validationData.length,
          features: trainingData.length > 0 ? Object.keys(trainingData[0]).filter(k => k !== 'target') : []
        }
      };

      const storageResult = await modelStorage.storeModel(modelData, organization.id, {
        modelName: modelStorageOptions.modelName || 'Trained Model',
        description: modelStorageOptions.description || 'Model trained through ML training interface',
        algorithm: selectedAlgorithm,
        version: '1.0.0',
        tags: [...modelStorageOptions.tags, 'trained', 'ml-training'],
        performance: modelData.performance,
        hyperparameters: modelData.hyperparameters,
        privacySettings: modelData.privacySettings,
        source: 'training'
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
      console.error('Error storing trained model:', error);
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
          Advanced ML Training Interface
        </h1>
        <p className="text-gray-600">
          Train and optimize machine learning models with differential privacy integration
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Model Configuration */}
        <div className="space-y-6">
          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Data Input & Privacy</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Training Data Source
                </label>
                <div className="space-y-2">
                  <input
                    type="file"
                    accept=".json,.csv"
                    onChange={handleDataUpload}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleDataInput}
                    className="w-full px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Input Data Manually
                  </button>
                  <button
                    onClick={generateSampleData}
                    className="w-full px-3 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    Use Sample Data
                  </button>
                  <button
                    onClick={clearData}
                    className="w-full px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    Clear Data
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Data is processed locally and never stored permanently. Privacy is maintained through differential privacy.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data Status
                </label>
                <div className="text-sm text-gray-600">
                  <p>Training Data: {trainingData.length} rows</p>
                  <p>Validation Data: {validationData.length} rows</p>
                  <p>Total Features: {trainingData.length > 0 ? Object.keys(trainingData[0]).filter(k => k !== 'target').length : 0}</p>
                </div>
                
                {trainingData.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <button
                      onClick={() => dataInputProcessor.exportData(trainingData, 'json', 'training_data')}
                      className="w-full px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                    >
                      Export Training Data (JSON)
                    </button>
                    <button
                      onClick={() => dataInputProcessor.exportData(trainingData, 'csv', 'training_data')}
                      className="w-full px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                    >
                      Export Training Data (CSV)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Model Configuration</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Algorithm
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Epochs
                </label>
                <input
                  type="number"
                  value={modelConfig.epochs || 100}
                  onChange={(e) => setModelConfig(prev => ({ ...prev, epochs: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  max="1000"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Batch Size
                </label>
                <input
                  type="number"
                  value={modelConfig.batchSize || 32}
                  onChange={(e) => setModelConfig(prev => ({ ...prev, batchSize: parseInt(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="1"
                  max="256"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Learning Rate
                </label>
                <input
                  type="number"
                  value={modelConfig.learningRate || 0.001}
                  onChange={(e) => setModelConfig(prev => ({ ...prev, learningRate: parseFloat(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  step="0.001"
                  min="0.0001"
                  max="1"
                />
              </div>
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Differential Privacy</h2>
            
            <div className="space-y-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={privacySettings.enabled}
                  onChange={(e) => handlePrivacySettingChange('enabled', e.target.checked)}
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
                      onChange={(e) => handlePrivacySettingChange('epsilon', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      step="0.1"
                      min="0.1"
                      max="10"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Lower values = higher privacy, higher values = better accuracy
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Delta (Failure Probability)
                    </label>
                    <input
                      type="number"
                      value={privacySettings.delta}
                      onChange={(e) => handlePrivacySettingChange('delta', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      step="1e-6"
                      min="1e-10"
                      max="1e-3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Noise Type
                    </label>
                    <select
                      value={privacySettings.noiseType}
                      onChange={(e) => handlePrivacySettingChange('noiseType', e.target.value)}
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
        </div>

        {/* Center Column - Data Preview & Training Control */}
        <div className="space-y-6">
          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Data Preview</h2>
            
            {trainingData.length > 0 ? (
              <div className="space-y-4">
                <div className="text-sm text-gray-600">
                  <p><strong>Sample Training Data (first 5 rows):</strong></p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50">
                        {Object.keys(trainingData[0]).map(key => (
                          <th key={key} className="px-2 py-1 text-left border">{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {trainingData.slice(0, 5).map((row, index) => (
                        <tr key={index} className="border-b">
                          {Object.values(row).map((value, colIndex) => (
                            <td key={colIndex} className="px-2 py-1 border">
                              {typeof value === 'number' ? value.toFixed(3) : String(value)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-gray-500">
                  Data is processed in-memory and never stored permanently. Privacy is maintained through differential privacy.
                </p>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No training data loaded</p>
                <p className="text-sm">Upload a JSON file or input data manually to get started</p>
              </div>
            )}
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Training Control</h2>
            
            <div className="space-y-4">
              <FuturisticButton
                onClick={startTraining}
                disabled={isTraining || !currentModel}
                className="w-full"
              >
                {isTraining ? 'Training...' : 'Start Training'}
              </FuturisticButton>

              <FuturisticButton
                onClick={startHyperparameterOptimization}
                disabled={isOptimizing || !currentModel}
                variant="secondary"
                className="w-full"
              >
                {isOptimizing ? 'Optimizing...' : 'Find Best Fit'}
              </FuturisticButton>

              {isTraining && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Training Progress</span>
                    <span>{Math.round(trainingProgress)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${trainingProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Model Export/Import</h2>
            
            <div className="space-y-4">
              <FuturisticButton
                onClick={exportModel}
                disabled={!currentModel}
                variant="outline"
                className="w-full"
              >
                Export Model
              </FuturisticButton>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Import Model
                </label>
                <input
                  type="file"
                  accept=".json"
                  onChange={importModel}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Store Trained Model</h2>
            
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

              <FuturisticButton
                onClick={storeTrainedModel}
                disabled={!currentModel}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                Store Trained Model
              </FuturisticButton>
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Data Information</h2>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Training Samples:</span>
                <span className="font-medium">{trainingData.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Validation Samples:</span>
                <span className="font-medium">{validationData.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Features:</span>
                <span className="font-medium">
                  {trainingData.length > 0 ? Object.keys(trainingData[0]).filter(k => k !== 'id' && k !== 'target').length : 0}
                </span>
              </div>
            </div>
          </AnimatedCard>
        </div>

        {/* Right Column - Model Status & History */}
        <div className="space-y-6">
          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Current Model</h2>
            
            {currentModel ? (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Algorithm:</span>
                  <span className="text-sm font-medium">
                    {mlUtils.getAlgorithmDisplayName(currentModel.algorithm)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Status:</span>
                  <span className={`text-sm font-medium px-2 py-1 rounded ${
                    currentModel.status === 'initialized' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {currentModel.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Accuracy:</span>
                  <span className="text-sm font-medium">
                    {(currentModel.metrics.accuracy * 100).toFixed(2)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Loss:</span>
                  <span className="text-sm font-medium">
                    {currentModel.metrics.loss.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Model ID:</span>
                  <span className="text-sm font-medium font-mono text-xs">
                    {currentModel.modelId?.substring(0, 8)}...
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">No model initialized</p>
            )}
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Training History</h2>
            
            {trainingHistory.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {trainingHistory.slice(-5).reverse().map((entry, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium">
                        {mlUtils.getAlgorithmDisplayName(entry.algorithm)}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600">
                      Accuracy: {(entry.result.accuracy * 100).toFixed(2)}% | 
                      Loss: {entry.result.loss.toFixed(4)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No training history</p>
            )}
          </AnimatedCard>
        </div>
      </div>
    </div>
  );
};

export default MLTrainingInterface;
