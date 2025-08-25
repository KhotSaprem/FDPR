import React, { useState, useEffect } from 'react';
import { modelStorage } from '../utils/modelStorage';
import { useAuth } from '../contexts/AuthContext';
import { FuturisticButton } from './theme/FuturisticTheme';
import { mlUtils } from '../lib/realMLEngine';

const ModelSelector = ({ onModelSelect, filters = {} }) => {
  const { organization } = useAuth();
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [algorithmFilter, setAlgorithmFilter] = useState(filters.algorithm || '');
  const [sortBy, setSortBy] = useState('createdAt');

  useEffect(() => {
    loadModels();
  }, [organization, algorithmFilter]);

  const loadModels = async () => {
    try {
      setLoading(true);
      
      // For demo purposes, create some sample models
      const sampleModels = [
        {
          id: 'model_1',
          name: 'Healthcare Neural Network v1.0',
          algorithm: 'neural_network',
          version: '1.0.0',
          accuracy: 0.89,
          loss: 0.12,
          createdAt: new Date('2024-01-15'),
          organizationId: organization?.id || 'demo_org',
          tags: ['healthcare', 'classification', 'production'],
          description: 'Neural network trained on healthcare data for disease classification',
          performance: {
            accuracy: 0.89,
            precision: 0.87,
            recall: 0.91,
            f1Score: 0.89
          },
          hyperparameters: {
            learningRate: 0.001,
            batchSize: 32,
            epochs: 100,
            hiddenLayers: [64, 32]
          }
        },
        {
          id: 'model_2',
          name: 'Financial Linear Regression v2.1',
          algorithm: 'linear_regression',
          version: '2.1.0',
          accuracy: 0.76,
          loss: 0.24,
          createdAt: new Date('2024-01-10'),
          organizationId: organization?.id || 'demo_org',
          tags: ['finance', 'regression', 'stable'],
          description: 'Linear regression model for financial forecasting',
          performance: {
            accuracy: 0.76,
            mse: 0.24,
            mae: 0.18,
            r2Score: 0.72
          },
          hyperparameters: {
            learningRate: 0.01,
            regularization: 0.001
          }
        },
        {
          id: 'model_3',
          name: 'Image Classification CNN v1.5',
          algorithm: 'neural_network',
          version: '1.5.0',
          accuracy: 0.94,
          loss: 0.08,
          createdAt: new Date('2024-01-20'),
          organizationId: organization?.id || 'demo_org',
          tags: ['computer-vision', 'cnn', 'images'],
          description: 'Convolutional neural network for image classification tasks',
          performance: {
            accuracy: 0.94,
            precision: 0.93,
            recall: 0.95,
            f1Score: 0.94
          },
          hyperparameters: {
            learningRate: 0.0001,
            batchSize: 64,
            epochs: 150,
            hiddenLayers: [128, 64, 32]
          }
        },
        {
          id: 'model_4',
          name: 'Decision Tree Classifier v1.0',
          algorithm: 'decision_tree',
          version: '1.0.0',
          accuracy: 0.82,
          loss: 0.18,
          createdAt: new Date('2024-01-08'),
          organizationId: organization?.id || 'demo_org',
          tags: ['interpretable', 'classification', 'fast'],
          description: 'Decision tree model for interpretable classification',
          performance: {
            accuracy: 0.82,
            precision: 0.80,
            recall: 0.84,
            f1Score: 0.82
          },
          hyperparameters: {
            treeDepth: 5,
            minSamplesSplit: 10,
            minSamplesLeaf: 5
          }
        }
      ];

      // Filter models based on algorithm if specified
      let filteredModels = sampleModels;
      if (algorithmFilter) {
        filteredModels = sampleModels.filter(model => model.algorithm === algorithmFilter);
      }

      setModels(filteredModels);
    } catch (error) {
      console.error('Error loading models:', error);
      setModels([]);
    } finally {
      setLoading(false);
    }
  };

  const handleModelSelect = (model) => {
    setSelectedModel(model);
  };

  const handleConfirmSelection = () => {
    if (selectedModel && onModelSelect) {
      onModelSelect(selectedModel);
    }
  };

  const filteredAndSortedModels = models
    .filter(model => 
      model.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      model.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      model.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'accuracy':
          return b.accuracy - a.accuracy;
        case 'createdAt':
          return new Date(b.createdAt) - new Date(a.createdAt);
        default:
          return 0;
      }
    });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Loading models...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search models..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <div className="flex gap-2">
          <select
            value={algorithmFilter}
            onChange={(e) => setAlgorithmFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Algorithms</option>
            <option value="neural_network">Neural Network</option>
            <option value="linear_regression">Linear Regression</option>
            <option value="logistic_regression">Logistic Regression</option>
            <option value="decision_tree">Decision Tree</option>
          </select>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="createdAt">Newest First</option>
            <option value="name">Name</option>
            <option value="accuracy">Accuracy</option>
          </select>
        </div>
      </div>

      {/* Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
        {filteredAndSortedModels.map((model) => (
          <div
            key={model.id}
            className={`
              p-4 border rounded-lg cursor-pointer transition-all duration-200
              ${selectedModel?.id === model.id 
                ? 'border-blue-500 bg-blue-50 shadow-md' 
                : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
              }
            `}
            onClick={() => handleModelSelect(model)}
          >
            <div className="space-y-3">
              {/* Model Header */}
              <div>
                <h4 className="font-semibold text-gray-900 truncate">{model.name}</h4>
                <p className="text-sm text-gray-500">v{model.version}</p>
              </div>

              {/* Algorithm Badge */}
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                  {mlUtils.getAlgorithmDisplayName(model.algorithm)}
                </span>
              </div>

              {/* Performance Metrics */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-500">Accuracy:</span>
                  <span className="ml-1 font-medium">{(model.accuracy * 100).toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-gray-500">Loss:</span>
                  <span className="ml-1 font-medium">{model.loss.toFixed(3)}</span>
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1">
                {model.tags.slice(0, 3).map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
                  >
                    {tag}
                  </span>
                ))}
                {model.tags.length > 3 && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                    +{model.tags.length - 3}
                  </span>
                )}
              </div>

              {/* Description */}
              <p className="text-sm text-gray-600 line-clamp-2">
                {model.description}
              </p>

              {/* Created Date */}
              <p className="text-xs text-gray-400">
                Created: {model.createdAt.toLocaleDateString()}
              </p>
            </div>
          </div>
        ))}
      </div>

      {filteredAndSortedModels.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No models found</h3>
          <p className="text-gray-500">
            {searchTerm || algorithmFilter 
              ? 'Try adjusting your search or filter criteria.' 
              : 'No models available. Create your first model to get started.'
            }
          </p>
        </div>
      )}

      {/* Selection Actions */}
      {selectedModel && (
        <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div>
            <h4 className="font-medium text-blue-900">Selected: {selectedModel.name}</h4>
            <p className="text-sm text-blue-700">
              {mlUtils.getAlgorithmDisplayName(selectedModel.algorithm)} • v{selectedModel.version}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedModel(null)}
              className="px-4 py-2 text-blue-600 hover:text-blue-800 text-sm underline"
            >
              Clear
            </button>
            <FuturisticButton onClick={handleConfirmSelection}>
              Select Model
            </FuturisticButton>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModelSelector;