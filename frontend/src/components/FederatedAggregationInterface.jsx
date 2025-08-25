import React, { useState, useEffect } from 'react';
import { 
  federatedAggregationEngine, 
  AGGREGATION_STRATEGIES, 
  aggregationUtils
} from '../lib/federatedAggregation';
import { realMLEngine, ML_ALGORITHMS } from '../lib/realMLEngine';
import { realBlockchainService } from '../lib/realBlockchainService';
import { roundUtils, updateUtils, aggregationUtils as blockchainAggregationUtils } from '../lib/thirdweb';
import { modelStorage } from '../utils/modelStorage';
import { useAuth } from '../contexts/AuthContext';
import AnimatedCard from './animations/AnimatedCard';
import { FuturisticCard, FuturisticButton } from './theme/FuturisticTheme';

const FederatedAggregationInterface = () => {
  const { organization } = useAuth();
  const [currentRound, setCurrentRound] = useState(null);
  const [roundHistory, setRoundHistory] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [aggregationConfig, setAggregationConfig] = useState({
    strategy: AGGREGATION_STRATEGIES.FED_AVG,
    privacyEnabled: true,
    epsilon: 1.0,
    minParticipants: 2,
    maxParticipants: 10,
    aggregationThreshold: 80, // Percentage (80%)
    duration: 3600 // 1 hour in seconds
  });
  const [isAggregating, setIsAggregating] = useState(false);
  const [aggregationResult, setAggregationResult] = useState(null);
  const [modelStorageOptions, setModelStorageOptions] = useState({
    modelName: '',
    description: '',
    tags: [],
    autoSave: true
  });
  const [blockchainInitialized, setBlockchainInitialized] = useState(false);
  const [isStartingRound, setIsStartingRound] = useState(false);
  const [roundUpdates, setRoundUpdates] = useState([]);

  useEffect(() => {
    initializeBlockchainAndLoadData();
  }, []);

  const initializeBlockchainAndLoadData = async () => {
    try {
      // Try to use the updated thirdweb.js functions first
      setBlockchainInitialized(true);

      // Load current round using thirdweb functions
      await loadCurrentRound();

      // Initialize sample participants for demo
      initializeSampleData();

      console.log('Blockchain integration initialized with thirdweb.js');

    } catch (error) {
      console.error('Error initializing blockchain integration:', error);
      
      // Try the realBlockchainService as fallback
      try {
        const contractAddress = import.meta.env.VITE_FEDERATED_CONTRACT_ADDRESS || import.meta.env.VITE_CONTRACT_ADDRESS;
        if (contractAddress) {
          await realBlockchainService.initialize(contractAddress);
          setBlockchainInitialized(true);

          // Set up event listeners
          realBlockchainService.addEventListener('RoundStarted', handleRoundStarted);
          realBlockchainService.addEventListener('ModelUpdateSubmitted', handleModelUpdateSubmitted);
          realBlockchainService.addEventListener('AggregationCompleted', handleAggregationCompleted);

          // Load current round
          await loadCurrentRound();
          console.log('Fallback to realBlockchainService successful');
        }
      } catch (fallbackError) {
        console.error('Fallback blockchain service also failed:', fallbackError);
        // Fall back to local engine for demo
        updateStateFromEngine();
      }
    }
  };

  const initializeSampleData = () => {
    // Create sample participants
    const sampleParticipants = [
      { id: 'org_001', organizationId: 'hospital_001', dataSize: 1000, modelVersion: '1.0.0' },
      { id: 'org_002', organizationId: 'hospital_002', dataSize: 800, modelVersion: '1.0.0' },
      { id: 'org_003', organizationId: 'hospital_003', dataSize: 1200, modelVersion: '1.0.0' }
    ];

    setParticipants(sampleParticipants);
  };

  const updateStateFromEngine = () => {
    const engine = federatedAggregationEngine;
    setCurrentRound(engine.getCurrentRound());
    setRoundHistory(engine.getRoundHistory());
    setParticipants(engine.getAllParticipants());
  };

  const loadCurrentRound = async () => {
    try {
      // Try using thirdweb.js functions first
      const round = await roundUtils.getCurrentRound();
      setCurrentRound(round);
      
      if (round) {
        // Load updates for current round
        const updates = await updateUtils.getRoundUpdates(round.roundId);
        setRoundUpdates(updates);
      }
    } catch (error) {
      console.error('Error loading current round with thirdweb.js, trying fallback:', error);
      
      // Fallback to realBlockchainService
      try {
        const round = await realBlockchainService.getCurrentRound();
        setCurrentRound(round);
        
        if (round) {
          const updates = await realBlockchainService.getRoundUpdates(round.roundId);
          setRoundUpdates(updates);
        }
      } catch (fallbackError) {
        console.error('Error loading current round with fallback:', fallbackError);
      }
    }
  };

  // Event handlers
  const handleRoundStarted = (eventData) => {
    console.log('Round started:', eventData);
    loadCurrentRound();
  };

  const handleModelUpdateSubmitted = (eventData) => {
    console.log('Model update submitted:', eventData);
    loadCurrentRound();
  };

  const handleAggregationCompleted = (eventData) => {
    console.log('Aggregation completed:', eventData);
    setAggregationResult(eventData);
    loadCurrentRound();
  };

  const startNewRound = async () => {
    if (!blockchainInitialized) {
      alert('Blockchain service not initialized. Please wait...');
      return;
    }

    setIsStartingRound(true);
    
    try {
      console.log('Starting new federated learning round on blockchain...');
      
      // Try using thirdweb.js functions first
      let result;
      try {
        result = await roundUtils.startRound(
          aggregationConfig.minParticipants,
          aggregationConfig.maxParticipants,
          aggregationConfig.duration,
          aggregationConfig.aggregationThreshold,
          `Federated Learning Round - ${new Date().toISOString()}`
        );
      } catch (thirdwebError) {
        console.log('Thirdweb.js failed, trying realBlockchainService:', thirdwebError);
        result = await realBlockchainService.startRound(
          aggregationConfig.minParticipants,
          aggregationConfig.maxParticipants,
          aggregationConfig.duration,
          aggregationConfig.aggregationThreshold,
          `Federated Learning Round - ${new Date().toISOString()}`
        );
      }

      console.log('Round started successfully:', result);
      
      // Load the new round
      await loadCurrentRound();
      
      alert(`Round started successfully! Transaction: ${result.transactionHash || result.hash}`);
      
    } catch (error) {
      console.error('Error starting round:', error);
      alert('Failed to start round: ' + error.message);
    } finally {
      setIsStartingRound(false);
    }
  };

  const submitModelUpdate = async (participantId) => {
    if (!currentRound || !currentRound.isActive) {
      alert('No active round to submit to');
      return;
    }

    if (!blockchainInitialized) {
      alert('Blockchain service not initialized');
      return;
    }

    try {
      console.log(`Submitting model update for participant ${participantId}...`);
      
      // Generate sample model update
      const modelUpdate = generateSampleModelUpdate(participantId);
      
      // Create model hash and weights hash
      const modelHash = `model_${participantId}_${Date.now()}`;
      const weightsHash = `0x${Math.random().toString(16).substr(2, 64)}`;
      const ipfsHash = `Qm${Math.random().toString(36).substr(2, 44)}`;
      
      // Try using thirdweb.js functions first
      let result;
      try {
        result = await updateUtils.submitModelUpdate(
          currentRound.roundId,
          modelHash,
          modelUpdate.metrics.accuracy,
          modelUpdate.metrics.loss,
          modelUpdate.metadata.dataSize,
          weightsHash,
          ipfsHash
        );
      } catch (thirdwebError) {
        console.log('Thirdweb.js failed, trying realBlockchainService:', thirdwebError);
        result = await realBlockchainService.submitModelUpdate(
          currentRound.roundId,
          modelHash,
          modelUpdate.metrics.accuracy,
          modelUpdate.metrics.loss,
          modelUpdate.metadata.dataSize,
          weightsHash,
          ipfsHash
        );
      }

      console.log('Model update submitted successfully:', result);
      alert(`Model update submitted! Transaction: ${result.transactionHash || result.hash}`);
      
      // Reload round data
      await loadCurrentRound();
      
    } catch (error) {
      console.error('Error submitting model update:', error);
      alert('Failed to submit model update: ' + error.message);
    }
  };

  const generateSampleModelUpdate = (participantId) => {
    const participant = participants.find(p => p.id === participantId);
    
    return {
      parameters: {
        weights: Array.from({ length: 10 }, () => Math.random() * 2 - 1),
        biases: Array.from({ length: 5 }, () => Math.random() * 2 - 1),
        learningRate: 0.001 + Math.random() * 0.01
      },
      metrics: {
        accuracy: 0.7 + Math.random() * 0.2,
        loss: 0.3 + Math.random() * 0.4,
        precision: 0.6 + Math.random() * 0.3,
        recall: 0.5 + Math.random() * 0.4
      },
      metadata: {
        participantId,
        organizationId: participant?.organizationId,
        dataSize: participant?.dataSize || 0,
        modelVersion: participant?.modelVersion || '1.0.0',
        submissionTime: Date.now()
      }
    };
  };

  const performAggregation = async () => {
    if (!currentRound) {
      alert('No active round to aggregate');
      return;
    }

    if (!blockchainInitialized) {
      alert('Blockchain service not initialized');
      return;
    }

    setIsAggregating(true);
    
    try {
      console.log('Performing federated aggregation...');
      
      // Check if aggregation is ready
      const isReady = await realBlockchainService.isAggregationReady(currentRound.roundId);
      if (!isReady) {
        alert('Aggregation not ready. Need more participants or updates.');
        return;
      }

      // Get round updates for aggregation
      const updates = await realBlockchainService.getRoundUpdates(currentRound.roundId);
      
      if (updates.length === 0) {
        alert('No updates available for aggregation');
        return;
      }

      // Perform local aggregation computation
      const aggregationResult = await performLocalAggregation(updates);
      
      // Store aggregation result on blockchain
      const storeResult = await realBlockchainService.storeAggregationResult(
        currentRound.roundId,
        aggregationResult
      );

      console.log('Aggregation stored on blockchain:', storeResult);
      setAggregationResult(aggregationResult);
      
      alert(`Aggregation completed! Transaction: ${storeResult.transactionHash}`);
      
      // Reload round data
      await loadCurrentRound();
      
    } catch (error) {
      console.error('Aggregation failed:', error);
      alert('Aggregation failed: ' + error.message);
    } finally {
      setIsAggregating(false);
    }
  };

  const performLocalAggregation = async (updates) => {
    // Compute aggregated metrics
    const totalAccuracy = updates.reduce((sum, update) => sum + update.accuracy, 0);
    const totalLoss = updates.reduce((sum, update) => sum + update.loss, 0);
    const totalDataSize = updates.reduce((sum, update) => sum + update.dataSize, 0);
    
    const aggregatedAccuracy = totalAccuracy / updates.length;
    const aggregatedLoss = totalLoss / updates.length;
    
    // Calculate participant weights based on data size
    const participantWeights = updates.map(update => ({
      participant: update.submitter,
      weight: update.dataSize / totalDataSize,
      dataContribution: update.dataSize,
      qualityScore: update.accuracy // Use accuracy as quality score
    }));

    // Generate aggregation hash and IPFS hash
    const aggregatedWeightsHash = `0x${Math.random().toString(16).substr(2, 64)}`;
    const aggregatedModelIPFS = `Qm${Math.random().toString(36).substr(2, 44)}`;
    
    // Calculate convergence and fairness scores
    const accuracyVariance = updates.reduce((sum, update) => 
      sum + Math.pow(update.accuracy - aggregatedAccuracy, 2), 0) / updates.length;
    const convergenceScore = Math.max(0, 1 - accuracyVariance); // Higher is better
    
    const dataVariance = updates.reduce((sum, update) => 
      sum + Math.pow(update.dataSize - (totalDataSize / updates.length), 2), 0) / updates.length;
    const fairnessScore = Math.max(0, 1 - (dataVariance / (totalDataSize / updates.length))); // Higher is better

    return {
      aggregatedWeightsHash,
      aggregatedModelIPFS,
      aggregatedAccuracy,
      aggregatedLoss,
      convergenceScore,
      fairnessScore,
      participantWeights,
      participantCount: updates.length,
      totalDataSize,
      strategy: aggregationConfig.strategy,
      privacyApplied: aggregationConfig.privacyEnabled
    };
  };

  const storeAggregatedModel = async () => {
    if (!aggregationResult || !organization?.id) {
      alert('No aggregation result available or organization not selected');
      return;
    }

    try {
      const modelData = {
        config: {
          strategy: aggregationConfig.strategy,
          participants: Array.from(currentRound.participants),
          privacySettings: {
            enabled: aggregationConfig.privacyEnabled,
            epsilon: aggregationConfig.epsilon
          }
        },
        performance: {
          accuracy: aggregationResult.metrics?.accuracy || 0,
          loss: aggregationResult.metrics?.loss || 0,
          convergence: aggregationResult.metrics?.convergence || 0
        },
        hyperparameters: aggregationResult.parameters || {},
        privacySettings: {
          enabled: aggregationConfig.privacyEnabled,
          epsilon: aggregationConfig.epsilon
        },
        roundInfo: {
          roundId: currentRound.id,
          roundNumber: currentRound.roundNumber,
          participantCount: currentRound.participants.size
        }
      };

      const storageResult = await modelStorage.storeModel(modelData, organization.id, {
        modelName: modelStorageOptions.modelName || 'Federated Aggregated Model',
        description: modelStorageOptions.description || 'Model aggregated from federated learning round',
        algorithm: 'federated_aggregation',
        version: '1.0.0',
        tags: [...modelStorageOptions.tags, 'federated', 'aggregated'],
        performance: modelData.performance,
        hyperparameters: modelData.hyperparameters,
        privacySettings: modelData.privacySettings,
        source: 'federated_aggregation'
      });

      alert(`Aggregated model stored successfully! Model ID: ${storageResult.modelId}`);
      
      // Reset form
      setModelStorageOptions({
        modelName: '',
        description: '',
        tags: [],
        autoSave: true
      });
      
    } catch (error) {
      console.error('Error storing aggregated model:', error);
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

  const checkAggregationReadiness = async () => {
    if (!currentRound || !blockchainInitialized) return null;
    
    try {
      // Try using thirdweb.js functions first
      let isReady;
      try {
        isReady = await roundUtils.isAggregationReady(currentRound.roundId);
      } catch (thirdwebError) {
        console.log('Thirdweb.js failed, trying realBlockchainService:', thirdwebError);
        isReady = await realBlockchainService.isAggregationReady(currentRound.roundId);
      }
      
      const requiredParticipants = Math.ceil((currentRound.participants?.length || 0) * (currentRound.aggregationThreshold / 100));
      
      return {
        ready: isReady,
        participantCount: currentRound.participants?.length || 0,
        contributionCount: roundUpdates.length,
        threshold: requiredParticipants,
        minParticipants: currentRound.minParticipants,
        reason: isReady ? 'Ready for aggregation' : 'Waiting for more contributions'
      };
    } catch (error) {
      console.error('Error checking aggregation readiness:', error);
      return null;
    }
  };

  const handleConfigChange = (key, value) => {
    setAggregationConfig(prev => ({
      ...prev,
      [key]: value
    }));
    
    // Update engine configuration
    federatedAggregationEngine.updateConfig({ [key]: value });
  };

  const resetEngine = () => {
    federatedAggregationEngine.reset();
    setCurrentRound(null);
    setAggregationResult(null);
    setRoundUpdates([]);
    updateStateFromEngine();
    console.log('Federated aggregation engine reset');
  };

  // Use state for readiness check since it's now async
  const [readiness, setReadiness] = useState(null);
  
  useEffect(() => {
    const updateReadiness = async () => {
      const ready = await checkAggregationReadiness();
      setReadiness(ready);
    };
    
    if (currentRound) {
      updateReadiness();
    }
  }, [currentRound, roundUpdates, blockchainInitialized]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Federated Aggregation Interface
        </h1>
        <p className="text-gray-600">
          Manage federated learning rounds and aggregate model updates from multiple organizations
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Configuration & Control */}
        <div className="space-y-6">
          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Aggregation Configuration</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Aggregation Strategy
                </label>
                <select
                  value={aggregationConfig.strategy}
                  onChange={(e) => handleConfigChange('strategy', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {aggregationUtils.getAllStrategies().map(strategy => (
                    <option key={strategy.key} value={strategy.key}>
                      {strategy.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {aggregationUtils.getStrategyDescription(aggregationConfig.strategy)}
                </p>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={aggregationConfig.privacyEnabled}
                  onChange={(e) => handleConfigChange('privacyEnabled', e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="ml-2 text-sm text-gray-700">
                  Enable Differential Privacy
                </label>
              </div>

              {aggregationConfig.privacyEnabled && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Epsilon (Privacy Budget)
                  </label>
                  <input
                    type="number"
                    value={aggregationConfig.epsilon}
                    onChange={(e) => handleConfigChange('epsilon', parseFloat(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    step="0.1"
                    min="0.1"
                    max="10"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Min Participants
                </label>
                <input
                  type="number"
                  value={aggregationConfig.minParticipants}
                  onChange={(e) => handleConfigChange('minParticipants', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="2"
                  max="50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Participants
                </label>
                <input
                  type="number"
                  value={aggregationConfig.maxParticipants}
                  onChange={(e) => handleConfigChange('maxParticipants', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  min="2"
                  max="100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Aggregation Threshold
                </label>
                <input
                  type="number"
                  value={aggregationConfig.aggregationThreshold}
                  onChange={(e) => handleConfigChange('aggregationThreshold', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  step="0.1"
                  min="0.1"
                  max="1.0"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Percentage of participants required for aggregation
                </p>
              </div>
            </div>
          </AnimatedCard>

          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Round Control</h2>
            
            <div className="space-y-4">
              {!currentRound ? (
                <FuturisticButton
                  onClick={startNewRound}
                  disabled={isStartingRound || !blockchainInitialized}
                  className="w-full"
                >
                  {isStartingRound ? 'Starting Round...' : 
                   !blockchainInitialized ? 'Initializing Blockchain...' : 
                   'Start New Round'}
                </FuturisticButton>
              ) : (
                <>
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <h3 className="font-medium text-blue-800 mb-2">Active Round</h3>
                    <div className="text-sm text-blue-700">
                      <div>Round ID: {currentRound.roundId}</div>
                      <div>Status: {currentRound.isActive ? 'Active' : 'Completed'}</div>
                      <div>Participants: {currentRound.participants?.length || 0}</div>
                      <div>Contributions: {roundUpdates.length}</div>
                      <div>End Time: {currentRound.endTime?.toLocaleString()}</div>
                    </div>
                  </div>

                  {readiness && (
                    <div className={`p-3 rounded-lg border ${
                      readiness.ready 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-yellow-50 border-yellow-200'
                    }`}>
                      <h4 className="font-medium mb-2">
                        {readiness.ready ? 'Ready for Aggregation' : 'Waiting for Contributions'}
                      </h4>
                      <div className="text-sm">
                        <div>Participants: {readiness.participantCount}</div>
                        <div>Contributions: {readiness.contributionCount}</div>
                        <div>Threshold: {readiness.threshold}</div>
                        <div className="text-xs mt-1">{readiness.reason}</div>
                      </div>
                    </div>
                  )}

                  {readiness?.ready && (
                    <FuturisticButton
                      onClick={performAggregation}
                      disabled={isAggregating}
                      className="w-full"
                    >
                      {isAggregating ? 'Aggregating...' : 'Perform Aggregation'}
                    </FuturisticButton>
                  )}

                  <FuturisticButton
                    onClick={resetEngine}
                    variant="outline"
                    className="w-full"
                  >
                    Reset Engine
                  </FuturisticButton>
                </>
              )}
            </div>
          </AnimatedCard>
        </div>

        {/* Center Column - Participants & Contributions */}
        <div className="space-y-6">
          <AnimatedCard>
            <h2 className="text-xl font-semibold mb-4">Participants</h2>
            
            <div className="space-y-3">
              {participants.map(participant => (
                <div key={participant.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-medium text-gray-900">{participant.organizationId}</div>
                      <div className="text-sm text-gray-600">ID: {participant.id}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">{participant.dataSize} samples</div>
                      <div className="text-xs text-gray-500">v{participant.modelVersion}</div>
                    </div>
                  </div>
                  
                  {currentRound && currentRound.isActive && (
                    <div className="mt-2">
                      {roundUpdates.some(update => update.organizationId === participant.organizationId) ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          ✓ Contributed
                        </span>
                      ) : (
                        <div className="flex space-x-2">
                          <FuturisticButton
                            onClick={() => submitModelUpdate(participant.id)}
                            size="sm"
                            variant="secondary"
                          >
                            Submit Update
                          </FuturisticButton>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            Pending
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </AnimatedCard>

          {currentRound && (
            <AnimatedCard>
              <h2 className="text-xl font-semibold mb-4">Current Round Status</h2>
              
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {currentRound.participants?.length || 0}
                    </div>
                    <div className="text-blue-800">Registered</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {roundUpdates.length}
                    </div>
                    <div className="text-green-800">Contributions</div>
                  </div>
                </div>

                <div className="text-xs text-gray-600">
                  <div>Round ID: {currentRound.roundId}</div>
                  <div>Strategy: {aggregationUtils.getStrategyDisplayName(aggregationConfig.strategy)}</div>
                  <div>Started: {currentRound.startTime?.toLocaleString()}</div>
                  <div>Status: {currentRound.isActive ? 'Active' : 'Completed'}</div>
                  <div>Threshold: {currentRound.aggregationThreshold}%</div>
                </div>
              </div>
            </AnimatedCard>
          )}
        </div>

        {/* Right Column - Results & History */}
        <div className="space-y-6">
          {aggregationResult && (
            <>
              <AnimatedCard>
                <h2 className="text-xl font-semibold mb-4">Aggregation Result</h2>
                
                <div className="space-y-3">
                  <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                    <h3 className="font-medium text-green-800 mb-2">Success!</h3>
                    <div className="text-sm text-green-700">
                      <div>Round: {aggregationResult.roundId}</div>
                      <div>Strategy: {aggregationUtils.getStrategyDisplayName(aggregationResult.strategy)}</div>
                      <div>Participants: {aggregationResult.participantCount}</div>
                      <div>Contributions: {aggregationResult.contributionCount}</div>
                      <div>Time: {aggregationResult.aggregationTime}ms</div>
                    </div>
                  </div>

                  <div className="text-xs text-gray-600">
                    <div>Privacy Applied: {aggregationResult.privacyApplied ? 'Yes' : 'No'}</div>
                    <div>Model Parameters: {Object.keys(aggregationResult.aggregatedModel.parameters).length}</div>
                    <div>Metrics: {Object.keys(aggregationResult.aggregatedModel.metrics).length}</div>
                  </div>
                </div>
              </AnimatedCard>

              <AnimatedCard>
                <h2 className="text-xl font-semibold mb-4">Store Aggregated Model</h2>
                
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
                    onClick={storeAggregatedModel}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    Store Aggregated Model
                  </FuturisticButton>
                </div>
              </AnimatedCard>
            </>
          )}

          {roundHistory.length > 0 && (
            <AnimatedCard>
              <h2 className="text-xl font-semibold mb-4">Round History</h2>
              
              <div className="max-h-64 overflow-y-auto space-y-2">
                {roundHistory.slice(-5).reverse().map((round, index) => (
                  <div key={round.id} className="p-3 bg-gray-50 rounded-lg text-sm">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-medium">Round {round.roundNumber}</span>
                      <span className={`text-xs px-2 py-1 rounded ${
                        round.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {round.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600">
                      <div>Strategy: {aggregationUtils.getStrategyDisplayName(round.strategy)}</div>
                      <div>Participants: {round.participants.length}</div>
                      <div>Contributions: {round.contributions.length}</div>
                      <div>Duration: {round.duration}ms</div>
                    </div>
                  </div>
                ))}
              </div>
            </AnimatedCard>
          )}
        </div>
      </div>
    </div>
  );
};

export default FederatedAggregationInterface;
