// Real Blockchain Service
// Replaces mock implementations with actual blockchain interactions

import { ethers } from 'ethers';

// Contract configuration
export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_RPC_URL = 'https://sepolia.infura.io/v3/YOUR_INFURA_KEY';

// Enhanced contract ABI for FederatedAggregationRegistry
export const FEDERATED_CONTRACT_ABI = [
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

/**
 * Real Blockchain Service for Federated Learning
 */
export class RealBlockchainService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.contractAddress = null;
    this.eventListeners = new Map();
    this.isInitialized = false;
    this.networkInfo = null;
  }

  /**
   * Initialize the blockchain service
   */
  async initialize(contractAddress) {
    try {
      if (!window.ethereum) {
        throw new Error('MetaMask not installed. Please install MetaMask to use this application.');
      }

      this.contractAddress = contractAddress;

      // Request account access
      await window.ethereum.request({ method: 'eth_requestAccounts' });

      // Create provider and signer
      this.provider = new ethers.providers.Web3Provider(window.ethereum);
      this.signer = this.provider.getSigner();

      // Get network info
      this.networkInfo = await this.provider.getNetwork();
      console.log('Connected to network:', this.networkInfo.name, 'Chain ID:', this.networkInfo.chainId);

      // Check if we're on Sepolia
      if (this.networkInfo.chainId !== SEPOLIA_CHAIN_ID) {
        console.log('Switching to Sepolia network...');
        await this.switchToSepolia();
      }

      // Create contract instance
      this.contract = new ethers.Contract(
        this.contractAddress,
        FEDERATED_CONTRACT_ABI,
        this.signer
      );

      // Verify contract is deployed
      const code = await this.provider.getCode(this.contractAddress);
      if (code === '0x') {
        throw new Error(`No contract deployed at address ${this.contractAddress}`);
      }

      // Set up event listeners
      this.setupEventListeners();

      this.isInitialized = true;
      console.log('Blockchain service initialized successfully');

      return {
        success: true,
        network: this.networkInfo,
        contractAddress: this.contractAddress,
        userAddress: await this.signer.getAddress()
      };

    } catch (error) {
      console.error('Failed to initialize blockchain service:', error);
      throw error;
    }
  }

  /**
   * Switch to Sepolia network
   */
  async switchToSepolia() {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0xaa36a7' }], // Sepolia chain ID in hex
      });

      // Update provider after network switch
      this.provider = new ethers.providers.Web3Provider(window.ethereum);
      this.signer = this.provider.getSigner();
      this.networkInfo = await this.provider.getNetwork();

    } catch (switchError) {
      // If network doesn't exist, add it
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0xaa36a7',
            chainName: 'Sepolia Test Network',
            nativeCurrency: {
              name: 'ETH',
              symbol: 'ETH',
              decimals: 18
            },
            rpcUrls: ['https://sepolia.infura.io/v3/YOUR_INFURA_KEY'],
            blockExplorerUrls: ['https://sepolia.etherscan.io/']
          }]
        });
      } else {
        throw switchError;
      }
    }
  }

  /**
   * Register an organization
   */
  async registerOrganization(organizationId, organizationAddress) {
    this._checkInitialized();

    try {
      console.log(`Registering organization: ${organizationId} at ${organizationAddress}`);

      // Estimate gas
      const gasEstimate = await this.contract.estimateGas.registerOrganization(
        organizationId,
        organizationAddress
      );

      // Add 20% buffer to gas estimate
      const gasLimit = gasEstimate.mul(120).div(100);

      // Execute transaction
      const tx = await this.contract.registerOrganization(
        organizationId,
        organizationAddress,
        { gasLimit }
      );

      console.log('Organization registration transaction sent:', tx.hash);

      // Wait for confirmation
      const receipt = await this.monitorTransaction(tx.hash);

      return {
        success: true,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        organizationId,
        organizationAddress
      };

    } catch (error) {
      console.error('Error registering organization:', error);
      throw this.handleContractError(error, 'registerOrganization');
    }
  }

  /**
   * Start a new federated learning round
   */
  async startRound(minParticipants, maxParticipants, duration, aggregationThreshold, description) {
    this._checkInitialized();

    try {
      console.log('Starting new federated learning round...');

      const gasEstimate = await this.contract.estimateGas.startRound(
        minParticipants,
        maxParticipants,
        duration,
        aggregationThreshold,
        description
      );

      const gasLimit = gasEstimate.mul(120).div(100);

      const tx = await this.contract.startRound(
        minParticipants,
        maxParticipants,
        duration,
        aggregationThreshold,
        description,
        { gasLimit }
      );

      console.log('Round start transaction sent:', tx.hash);

      const receipt = await this.monitorTransaction(tx.hash);

      // Get the round ID from the event
      const roundStartedEvent = receipt.events?.find(event => event.event === 'RoundStarted');
      const roundId = roundStartedEvent?.args?.roundId?.toString();

      return {
        success: true,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        roundId
      };

    } catch (error) {
      console.error('Error starting round:', error);
      throw this.handleContractError(error, 'startRound');
    }
  }

  /**
   * Submit a model update
   */
  async submitModelUpdate(roundId, modelHash, accuracy, loss, dataSize, weightsHash, ipfsHash) {
    this._checkInitialized();

    try {
      console.log(`Submitting model update for round ${roundId}...`);

      // Convert accuracy and loss to scaled integers
      const scaledAccuracy = Math.round(accuracy * 10000);
      const scaledLoss = Math.round(loss * 10000);

      const gasEstimate = await this.contract.estimateGas.submitModelUpdate(
        roundId,
        modelHash,
        scaledAccuracy,
        scaledLoss,
        dataSize,
        weightsHash,
        ipfsHash
      );

      const gasLimit = gasEstimate.mul(120).div(100);

      const tx = await this.contract.submitModelUpdate(
        roundId,
        modelHash,
        scaledAccuracy,
        scaledLoss,
        dataSize,
        weightsHash,
        ipfsHash,
        { gasLimit }
      );

      console.log('Model update transaction sent:', tx.hash);

      const receipt = await this.monitorTransaction(tx.hash);

      return {
        success: true,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        roundId,
        modelHash
      };

    } catch (error) {
      console.error('Error submitting model update:', error);
      throw this.handleContractError(error, 'submitModelUpdate');
    }
  }

  /**
   * Trigger aggregation for a round
   */
  async triggerAggregation(roundId) {
    this._checkInitialized();

    try {
      console.log(`Triggering aggregation for round ${roundId}...`);

      const gasEstimate = await this.contract.estimateGas.triggerAggregation(roundId);
      const gasLimit = gasEstimate.mul(120).div(100);

      const tx = await this.contract.triggerAggregation(roundId, { gasLimit });

      console.log('Aggregation trigger transaction sent:', tx.hash);

      const receipt = await this.monitorTransaction(tx.hash);

      return {
        success: true,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        roundId
      };

    } catch (error) {
      console.error('Error triggering aggregation:', error);
      throw this.handleContractError(error, 'triggerAggregation');
    }
  }

  /**
   * Store aggregation result
   */
  async storeAggregationResult(roundId, aggregationData) {
    this._checkInitialized();

    try {
      console.log(`Storing aggregation result for round ${roundId}...`);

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

      const gasEstimate = await this.contract.estimateGas.storeAggregationResult(
        roundId,
        aggregatedWeightsHash,
        aggregatedModelIPFS,
        scaledAccuracy,
        scaledLoss,
        scaledConvergence,
        scaledFairness,
        formattedWeights
      );

      const gasLimit = gasEstimate.mul(120).div(100);

      const tx = await this.contract.storeAggregationResult(
        roundId,
        aggregatedWeightsHash,
        aggregatedModelIPFS,
        scaledAccuracy,
        scaledLoss,
        scaledConvergence,
        scaledFairness,
        formattedWeights,
        { gasLimit }
      );

      console.log('Aggregation result transaction sent:', tx.hash);

      const receipt = await this.monitorTransaction(tx.hash);

      return {
        success: true,
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        roundId
      };

    } catch (error) {
      console.error('Error storing aggregation result:', error);
      throw this.handleContractError(error, 'storeAggregationResult');
    }
  }

  /**
   * Get current round information
   */
  async getCurrentRound() {
    this._checkInitialized();

    try {
      const [roundId, roundData] = await this.contract.getCurrentRound();
      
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
      throw this.handleContractError(error, 'getCurrentRound');
    }
  }

  /**
   * Get round updates
   */
  async getRoundUpdates(roundId) {
    this._checkInitialized();

    try {
      const updates = await this.contract.getRoundUpdates(roundId);
      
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
      throw this.handleContractError(error, 'getRoundUpdates');
    }
  }

  /**
   * Get aggregation result
   */
  async getAggregationResult(roundId) {
    this._checkInitialized();

    try {
      const result = await this.contract.getAggregationResult(roundId);
      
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
      throw this.handleContractError(error, 'getAggregationResult');
    }
  }

  /**
   * Get system statistics
   */
  async getSystemStatistics() {
    this._checkInitialized();

    try {
      const [totalRounds, completedRounds, totalParticipants, totalUpdates] = 
        await this.contract.getSystemStatistics();

      return {
        totalRounds: totalRounds.toNumber(),
        completedRounds: completedRounds.toNumber(),
        totalParticipants: totalParticipants.toNumber(),
        totalUpdates: totalUpdates.toNumber()
      };

    } catch (error) {
      console.error('Error getting system statistics:', error);
      throw this.handleContractError(error, 'getSystemStatistics');
    }
  }

  /**
   * Check if aggregation is ready
   */
  async isAggregationReady(roundId) {
    this._checkInitialized();

    try {
      return await this.contract.isAggregationReady(roundId);
    } catch (error) {
      console.error('Error checking aggregation readiness:', error);
      return false;
    }
  }

  /**
   * Monitor transaction until confirmation
   */
  async monitorTransaction(txHash, confirmations = 1, timeout = 300000) {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Transaction ${txHash} timed out after ${timeout}ms`));
      }, timeout);

      console.log(`Monitoring transaction: ${txHash}`);

      this.provider.waitForTransaction(txHash, confirmations).then((receipt) => {
        clearTimeout(timeoutId);
        
        if (receipt.status === 1) {
          console.log(`Transaction confirmed: ${txHash} in block ${receipt.blockNumber}`);
          resolve(receipt);
        } else {
          reject(new Error(`Transaction failed: ${txHash}`));
        }
      }).catch((error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
    });
  }

  /**
   * Set up event listeners
   */
  setupEventListeners() {
    if (!this.contract) return;

    // Listen for round started events
    this.contract.on('RoundStarted', (roundId, startTime, minParticipants, maxParticipants, description, event) => {
      this.notifyEventListeners('RoundStarted', {
        roundId: roundId.toString(),
        startTime: new Date(startTime.toNumber() * 1000),
        minParticipants: minParticipants.toNumber(),
        maxParticipants: maxParticipants.toNumber(),
        description,
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash
      });
    });

    // Listen for model update events
    this.contract.on('ModelUpdateSubmitted', (roundId, submitter, modelHash, accuracy, loss, organizationId, event) => {
      this.notifyEventListeners('ModelUpdateSubmitted', {
        roundId: roundId.toString(),
        submitter,
        modelHash,
        accuracy: accuracy.toNumber() / 10000,
        loss: loss.toNumber() / 10000,
        organizationId,
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash
      });
    });

    // Listen for aggregation triggered events
    this.contract.on('AggregationTriggered', (roundId, participantCount, aggregator, event) => {
      this.notifyEventListeners('AggregationTriggered', {
        roundId: roundId.toString(),
        participantCount: participantCount.toNumber(),
        aggregator,
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash
      });
    });

    // Listen for aggregation completed events
    this.contract.on('AggregationCompleted', (roundId, aggregatedWeightsHash, ipfsHash, aggregatedAccuracy, participantCount, event) => {
      this.notifyEventListeners('AggregationCompleted', {
        roundId: roundId.toString(),
        aggregatedWeightsHash,
        ipfsHash,
        aggregatedAccuracy: aggregatedAccuracy.toNumber() / 10000,
        participantCount: participantCount.toNumber(),
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash
      });
    });

    // Listen for organization registered events
    this.contract.on('OrganizationRegistered', (organizationId, organizationAddress, event) => {
      this.notifyEventListeners('OrganizationRegistered', {
        organizationId,
        organizationAddress,
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash
      });
    });

    console.log('Blockchain event listeners set up');
  }

  /**
   * Add event listener
   */
  addEventListener(eventName, callback) {
    if (!this.eventListeners.has(eventName)) {
      this.eventListeners.set(eventName, []);
    }
    this.eventListeners.get(eventName).push(callback);
  }

  /**
   * Remove event listener
   */
  removeEventListener(eventName, callback) {
    const listeners = this.eventListeners.get(eventName);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Notify event listeners
   */
  notifyEventListeners(eventName, data) {
    const listeners = this.eventListeners.get(eventName) || [];
    listeners.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in event listener for ${eventName}:`, error);
      }
    });
  }

  /**
   * Handle contract errors
   */
  handleContractError(error, operation) {
    console.error(`Contract error in ${operation}:`, error);

    if (error.code === 'INSUFFICIENT_FUNDS') {
      return new Error('Insufficient funds for transaction. Please add ETH to your wallet.');
    }
    
    if (error.code === 'USER_REJECTED') {
      return new Error('Transaction was rejected by user.');
    }
    
    if (error.code === 'NETWORK_ERROR') {
      return new Error('Network error. Please check your connection and try again.');
    }
    
    if (error.message && error.message.includes('execution reverted')) {
      const reason = error.reason || 'Unknown contract error';
      return new Error(`Contract execution failed: ${reason}`);
    }
    
    if (error.message && error.message.includes('gas')) {
      return new Error('Transaction failed due to gas issues. Please try with higher gas limit.');
    }

    return new Error(`Blockchain operation failed: ${error.message || 'Unknown error'}`);
  }

  /**
   * Get current user address
   */
  async getCurrentUserAddress() {
    this._checkInitialized();
    return await this.signer.getAddress();
  }

  /**
   * Get network information
   */
  getNetworkInfo() {
    return this.networkInfo;
  }

  /**
   * Check if service is initialized
   */
  _checkInitialized() {
    if (!this.isInitialized) {
      throw new Error('Blockchain service not initialized. Call initialize() first.');
    }
  }

  /**
   * Clean up resources
   */
  dispose() {
    if (this.contract) {
      this.contract.removeAllListeners();
    }
    this.eventListeners.clear();
    this.isInitialized = false;
    console.log('Blockchain service disposed');
  }
}

// Create singleton instance
export const realBlockchainService = new RealBlockchainService();

export default realBlockchainService;