// Enhanced FederatedAggregationRegistry contract integration
// This file contains the contract ABI and utility functions for the new federated aggregation contract

import { ethers } from 'ethers';

// Use the new federated contract address, fallback to old one
export const CONTRACT_ADDRESS = import.meta.env.VITE_FEDERATED_CONTRACT_ADDRESS || import.meta.env.VITE_CONTRACT_ADDRESS;
export const SEPOLIA_CHAIN_ID = 11155111;

// Enhanced contract ABI for FederatedAggregationRegistry
export const CONTRACT_ABI = [
  // Constructor
  "constructor()",
  
  // Organization management
  "function registerOrganization(string memory organizationId, address organizationAddress) external",
  "function isOrganizationRegistered(string memory organizationId) external view returns (bool)",
  "function getOrganizationByAddress(address addr) external view returns (string memory)",
  
  // Round management
  "function startRound(uint256 minParticipants, uint256 maxParticipants, uint256 duration, uint256 aggregationThreshold, string memory description) external",
  "function getCurrentRound() external view returns (uint256, tuple(uint256 roundId, uint256 startTime, uint256 endTime, uint256 minParticipants, uint256 maxParticipants, uint256 aggregationThreshold, bool isActive, bool aggregationComplete, address[] participants, uint256 updateCount, string description))",
  "function getRound(uint256 roundId) external view returns (tuple(uint256 roundId, uint256 startTime, uint256 endTime, uint256 minParticipants, uint256 maxParticipants, uint256 aggregationThreshold, bool isActive, bool aggregationComplete, address[] participants, uint256 updateCount, string description))",
  "function isAggregationReady(uint256 roundId) external view returns (bool)",
  
  // Model updates
  "function submitModelUpdate(uint256 roundId, string memory modelHash, uint256 accuracy, uint256 loss, uint256 dataSize, bytes32 weightsHash, string memory ipfsHash) external",
  "function getRoundUpdates(uint256 roundId) external view returns (tuple(string modelHash, address submitter, uint256 timestamp, uint256 roundId, string organizationId, uint256 dataSize, uint256 accuracy, uint256 loss, bytes32 weightsHash, string ipfsHash, bool isValid)[])",
  
  // Aggregation
  "function triggerAggregation(uint256 roundId) external",
  "function storeAggregationResult(uint256 roundId, bytes32 aggregatedWeightsHash, string memory aggregatedModelIPFS, uint256 aggregatedAccuracy, uint256 aggregatedLoss, uint256 convergenceScore, uint256 fairnessScore, tuple(address participant, uint256 weight, uint256 dataContribution, uint256 qualityScore)[] memory weights) external",
  "function getAggregationResult(uint256 roundId) external view returns (tuple(uint256 roundId, uint256 timestamp, address aggregator, uint256 participantCount, uint256 totalDataSize, uint256 aggregatedAccuracy, uint256 aggregatedLoss, bytes32 aggregatedWeightsHash, string aggregatedModelIPFS, uint256 convergenceScore, uint256 fairnessScore, bool isComplete))",
  "function getParticipantWeights(uint256 roundId) external view returns (tuple(address participant, uint256 weight, uint256 dataContribution, uint256 qualityScore)[])",
  
  // Statistics
  "function getSystemStatistics() external view returns (uint256 totalRoundsCount, uint256 completedRounds, uint256 totalParticipants, uint256 totalUpdates)",
  "function getTotalRounds() external view returns (uint256)",
  
  // State variables
  "function owner() external view returns (address)",
  "function currentRoundId() external view returns (uint256)",
  
  // Events
  "event RoundStarted(uint256 indexed roundId, uint256 startTime, uint256 minParticipants, uint256 maxParticipants, string description)",
  "event ModelUpdateSubmitted(uint256 indexed roundId, address indexed submitter, string modelHash, uint256 accuracy, uint256 loss, string organizationId)",
  "event AggregationTriggered(uint256 indexed roundId, uint256 participantCount, address indexed aggregator)",
  "event AggregationCompleted(uint256 indexed roundId, bytes32 aggregatedWeightsHash, string ipfsHash, uint256 aggregatedAccuracy, uint256 participantCount)",
  "event OrganizationRegistered(string organizationId, address indexed organizationAddress)"
];

// Helper function to check if we're on the correct network
export const checkNetwork = async () => {
  if (!window.ethereum) return false;
  
  try {
    const chainId = await window.ethereum.request({ method: 'eth_chainId' });
    return parseInt(chainId, 16) === SEPOLIA_CHAIN_ID;
  } catch (error) {
    console.error('Error checking network:', error);
    return false;
  }
};

// Helper function to switch to Sepolia network
export const switchToSepolia = async () => {
  if (!window.ethereum) return false;
  
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: '0xaa36a7' }], // Sepolia chain ID in hex
    });
    return true;
  } catch (error) {
    console.error('Error switching network:', error);
    return false;
  }
};

// Get contract instance with signer
export const getContractWithSigner = async () => {
  if (!window.ethereum) throw new Error('MetaMask not available');
  if (!CONTRACT_ADDRESS) throw new Error('Contract address not configured');
  
  const provider = new ethers.providers.Web3Provider(window.ethereum);
  const signer = provider.getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
};

// Get contract instance with provider (read-only)
export const getContractWithProvider = async () => {
  if (!window.ethereum) throw new Error('MetaMask not available');
  if (!CONTRACT_ADDRESS) throw new Error('Contract address not configured');
  
  const provider = new ethers.providers.Web3Provider(window.ethereum);
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
};

// Organization Management Functions
export const organizationUtils = {
  // Check if organization is registered
  async isOrganizationRegistered(organizationId) {
    try {
      const contract = await getContractWithProvider();
      return await contract.isOrganizationRegistered(organizationId);
    } catch (error) {
      console.error('Error checking organization registration:', error);
      return false;
    }
  },

  // Get organization ID by wallet address
  async getOrganizationByAddress(address) {
    try {
      const contract = await getContractWithProvider();
      return await contract.getOrganizationByAddress(address);
    } catch (error) {
      console.error('Error getting organization by address:', error);
      return '';
    }
  },

  // Register organization (owner only) - Updated for new contract
  async registerOrganization(organizationId, organizationAddress) {
    try {
      const contract = await getContractWithSigner();
      const tx = await contract.registerOrganization(organizationId, organizationAddress);
      return await tx.wait();
    } catch (error) {
      console.error('Error registering organization:', error);
      throw error;
    }
  }
};

// Round Management Functions
export const roundUtils = {
  // Start a new federated learning round
  async startRound(minParticipants, maxParticipants, duration, aggregationThreshold, description) {
    try {
      const contract = await getContractWithSigner();
      const tx = await contract.startRound(
        minParticipants,
        maxParticipants,
        duration,
        aggregationThreshold,
        description
      );
      return await tx.wait();
    } catch (error) {
      console.error('Error starting round:', error);
      throw error;
    }
  },

  // Get current active round
  async getCurrentRound() {
    try {
      const contract = await getContractWithProvider();
      const [roundId, roundData] = await contract.getCurrentRound();
      
      if (roundId.toString() === '0') {
        return null;
      }

      return {
        roundId: roundId.toString(),
        startTime: new Date(roundData.startTime.toNumber() * 1000),
        endTime: new Date(roundData.endTime.toNumber() * 1000),
        minParticipants: roundData.minParticipants.toNumber(),
        maxParticipants: roundData.maxParticipants.toNumber(),
        aggregationThreshold: roundData.aggregationThreshold.toNumber(),
        isActive: roundData.isActive,
        aggregationComplete: roundData.aggregationComplete,
        participants: roundData.participants,
        updateCount: roundData.updateCount.toNumber(),
        description: roundData.description
      };
    } catch (error) {
      console.error('Error getting current round:', error);
      return null;
    }
  },

  // Get specific round by ID
  async getRound(roundId) {
    try {
      const contract = await getContractWithProvider();
      const roundData = await contract.getRound(roundId);
      
      return {
        roundId: roundData.roundId.toString(),
        startTime: new Date(roundData.startTime.toNumber() * 1000),
        endTime: new Date(roundData.endTime.toNumber() * 1000),
        minParticipants: roundData.minParticipants.toNumber(),
        maxParticipants: roundData.maxParticipants.toNumber(),
        aggregationThreshold: roundData.aggregationThreshold.toNumber(),
        isActive: roundData.isActive,
        aggregationComplete: roundData.aggregationComplete,
        participants: roundData.participants,
        updateCount: roundData.updateCount.toNumber(),
        description: roundData.description
      };
    } catch (error) {
      console.error('Error getting round:', error);
      return null;
    }
  },

  // Check if aggregation is ready
  async isAggregationReady(roundId) {
    try {
      const contract = await getContractWithProvider();
      return await contract.isAggregationReady(roundId);
    } catch (error) {
      console.error('Error checking aggregation readiness:', error);
      return false;
    }
  }
};

// Enhanced Update Functions
export const updateUtils = {
  // Submit model update for new contract
  async submitModelUpdate(roundId, modelHash, accuracy, loss, dataSize, weightsHash, ipfsHash) {
    try {
      const contract = await getContractWithSigner();
      
      // Convert accuracy and loss to scaled integers
      const scaledAccuracy = Math.round(accuracy * 10000);
      const scaledLoss = Math.round(loss * 10000);
      
      const tx = await contract.submitModelUpdate(
        roundId,
        modelHash,
        scaledAccuracy,
        scaledLoss,
        dataSize,
        weightsHash,
        ipfsHash
      );
      
      return await tx.wait();
    } catch (error) {
      console.error('Error submitting model update:', error);
      throw error;
    }
  },

  // Get updates for a specific round
  async getRoundUpdates(roundId) {
    try {
      const contract = await getContractWithProvider();
      const updates = await contract.getRoundUpdates(roundId);
      
      return updates.map(update => ({
        modelHash: update.modelHash,
        submitter: update.submitter,
        timestamp: new Date(update.timestamp.toNumber() * 1000),
        roundId: update.roundId.toString(),
        organizationId: update.organizationId,
        dataSize: update.dataSize.toNumber(),
        accuracy: update.accuracy.toNumber() / 10000, // Convert back from scaled
        loss: update.loss.toNumber() / 10000,
        weightsHash: update.weightsHash,
        ipfsHash: update.ipfsHash,
        isValid: update.isValid
      }));
    } catch (error) {
      console.error('Error getting round updates:', error);
      return [];
    }
  },

  // Legacy function for backward compatibility
  async getAllUpdates() {
    try {
      // For the new contract, we'll get updates from the current round
      const currentRound = await roundUtils.getCurrentRound();
      if (currentRound) {
        return await this.getRoundUpdates(currentRound.roundId);
      }
      return [];
    } catch (error) {
      console.error('Error getting all updates:', error);
      return [];
    }
  }
};

// Aggregation Functions
export const aggregationUtils = {
  // Trigger aggregation for a round
  async triggerAggregation(roundId) {
    try {
      const contract = await getContractWithSigner();
      const tx = await contract.triggerAggregation(roundId);
      return await tx.wait();
    } catch (error) {
      console.error('Error triggering aggregation:', error);
      throw error;
    }
  },

  // Store comprehensive aggregation result (owner only)
  async storeAggregationResult(roundId, aggregationData) {
    try {
      const contract = await getContractWithSigner();
      
      const {
        aggregatedWeightsHash,
        aggregatedModelIPFS,
        aggregatedAccuracy,
        aggregatedLoss,
        convergenceScore,
        fairnessScore,
        participantWeights
      } = aggregationData;

      // Convert values to scaled integers
      const scaledAccuracy = Math.round(aggregatedAccuracy * 10000);
      const scaledLoss = Math.round(aggregatedLoss * 10000);
      const scaledConvergence = Math.round(convergenceScore * 10000);
      const scaledFairness = Math.round(fairnessScore * 10000);

      // Format participant weights
      const formattedWeights = participantWeights.map(pw => ({
        participant: pw.participant,
        weight: Math.round(pw.weight * 10000),
        dataContribution: pw.dataContribution,
        qualityScore: Math.round(pw.qualityScore * 10000)
      }));
      
      const tx = await contract.storeAggregationResult(
        roundId,
        aggregatedWeightsHash,
        aggregatedModelIPFS,
        scaledAccuracy,
        scaledLoss,
        scaledConvergence,
        scaledFairness,
        formattedWeights
      );
      
      return await tx.wait();
    } catch (error) {
      console.error('Error storing aggregation result:', error);
      throw error;
    }
  },

  // Get aggregation result for a round
  async getAggregationResult(roundId) {
    try {
      const contract = await getContractWithProvider();
      const result = await contract.getAggregationResult(roundId);
      
      if (!result.isComplete) {
        return null;
      }

      return {
        roundId: result.roundId.toString(),
        timestamp: new Date(result.timestamp.toNumber() * 1000),
        aggregator: result.aggregator,
        participantCount: result.participantCount.toNumber(),
        totalDataSize: result.totalDataSize.toNumber(),
        aggregatedAccuracy: result.aggregatedAccuracy.toNumber() / 10000,
        aggregatedLoss: result.aggregatedLoss.toNumber() / 10000,
        aggregatedWeightsHash: result.aggregatedWeightsHash,
        aggregatedModelIPFS: result.aggregatedModelIPFS,
        convergenceScore: result.convergenceScore.toNumber() / 10000,
        fairnessScore: result.fairnessScore.toNumber() / 10000,
        isComplete: result.isComplete
      };
    } catch (error) {
      console.error('Error getting aggregation result:', error);
      return null;
    }
  },

  // Get participant weights for a round
  async getParticipantWeights(roundId) {
    try {
      const contract = await getContractWithProvider();
      const weights = await contract.getParticipantWeights(roundId);
      
      return weights.map(weight => ({
        participant: weight.participant,
        weight: weight.weight.toNumber() / 10000,
        dataContribution: weight.dataContribution.toNumber(),
        qualityScore: weight.qualityScore.toNumber() / 10000
      }));
    } catch (error) {
      console.error('Error getting participant weights:', error);
      return [];
    }
  },

  // Get system statistics
  async getSystemStatistics() {
    try {
      const contract = await getContractWithProvider();
      const [totalRounds, completedRounds, totalParticipants, totalUpdates] = 
        await contract.getSystemStatistics();

      return {
        totalRounds: totalRounds.toNumber(),
        completedRounds: completedRounds.toNumber(),
        totalParticipants: totalParticipants.toNumber(),
        totalUpdates: totalUpdates.toNumber()
      };
    } catch (error) {
      console.error('Error getting system statistics:', error);
      return {
        totalRounds: 0,
        completedRounds: 0,
        totalParticipants: 0,
        totalUpdates: 0
      };
    }
  },

  // Legacy functions for backward compatibility
  async getAllAggregations() {
    try {
      // For the new contract, we'll try to get aggregation results from recent rounds
      const stats = await this.getSystemStatistics();
      const aggregations = [];
      
      // Get aggregation results for the last few rounds
      for (let i = Math.max(1, stats.totalRounds - 10); i <= stats.totalRounds; i++) {
        const result = await this.getAggregationResult(i);
        if (result) {
          aggregations.push({
            roundNumber: i,
            aggregationHash: result.aggregatedWeightsHash,
            participantCount: result.participantCount,
            timestamp: result.timestamp.getTime(),
            aggregator: result.aggregator,
            averageAccuracy: result.aggregatedAccuracy
          });
        }
      }
      
      return aggregations;
    } catch (error) {
      console.error('Error getting all aggregations:', error);
      return [];
    }
  },

  async getAggregationByRound(roundNumber) {
    return await this.getAggregationResult(roundNumber);
  }
};

// Contract owner functions
export const ownerUtils = {
  // Get contract owner address
  async getOwner() {
    try {
      const contract = await getContractWithProvider();
      return await contract.owner();
    } catch (error) {
      console.error('Error getting contract owner:', error);
      return null;
    }
  },

  // Check if current user is contract owner
  async isCurrentUserOwner() {
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      const currentAddress = await signer.getAddress();
      const ownerAddress = await this.getOwner();
      
      return currentAddress.toLowerCase() === ownerAddress.toLowerCase();
    } catch (error) {
      console.error('Error checking if current user is owner:', error);
      return false;
    }
  }
};

// Event listening utilities
export const eventUtils = {
  // Listen for UpdateStored events
  onUpdateStored(callback) {
    return this.setupEventListener('UpdateStored', callback);
  },

  // Listen for AggregationStored events
  onAggregationStored(callback) {
    return this.setupEventListener('AggregationStored', callback);
  },

  // Listen for OrganizationRegistered events
  onOrganizationRegistered(callback) {
    return this.setupEventListener('OrganizationRegistered', callback);
  },

  // Generic event listener setup
  async setupEventListener(eventName, callback) {
    try {
      const contract = await getContractWithProvider();
      
      const listener = (...args) => {
        const event = args[args.length - 1]; // Last argument is the event object
        callback({
          eventName,
          args: args.slice(0, -1),
          event
        });
      };

      contract.on(eventName, listener);
      
      // Return cleanup function
      return () => {
        contract.off(eventName, listener);
      };
    } catch (error) {
      console.error(`Error setting up ${eventName} listener:`, error);
      return () => {}; // Return empty cleanup function
    }
  }
};