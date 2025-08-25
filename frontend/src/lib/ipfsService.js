// IPFS Service for Decentralized Model Storage
// Handles storing and retrieving ML models on IPFS

export class IPFSService {
  constructor() {
    this.gateway = import.meta.env.VITE_IPFS_GATEWAY || 'https://ipfs.io/ipfs/';
    this.apiUrl = import.meta.env.VITE_IPFS_API_URL;
    this.isInitialized = false;
    this.localCache = new Map(); // For demo purposes
  }

  /**
   * Initialize IPFS service
   */
  async initialize() {
    try {
      console.log('Initializing IPFS service...');
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize IPFS service:', error);
      throw error;
    }
  }

  /**
   * Store model data on IPFS
   */
  async storeModel(modelData, metadata = {}) {
    try {
      console.log('Storing model on IPFS...');

      // Prepare model package
      const modelPackage = {
        modelData,
        metadata: {
          ...metadata,
          timestamp: new Date().toISOString(),
          version: '1.0.0',
          type: 'federated-learning-model'
        }
      };

      // For demo purposes, use local storage simulation
      // In production, this would upload to actual IPFS
      const hash = this.generateIPFSHash();
      this.localCache.set(hash, modelPackage);

      console.log(`Model stored on IPFS with hash: ${hash}`);

      return {
        hash,
        size: JSON.stringify(modelPackage).length,
        gateway: `${this.gateway}${hash}`,
        metadata: modelPackage.metadata
      };

    } catch (error) {
      console.error('Error storing model on IPFS:', error);
      throw error;
    }
  }

  /**
   * Retrieve model data from IPFS
   */
  async retrieveModel(hash) {
    try {
      console.log(`Retrieving model from IPFS: ${hash}`);

      // For demo purposes, retrieve from local cache
      // In production, this would fetch from actual IPFS
      const modelPackage = this.localCache.get(hash);

      if (!modelPackage) {
        throw new Error(`Model not found on IPFS: ${hash}`);
      }

      return {
        modelData: modelPackage.modelData,
        metadata: modelPackage.metadata,
        hash,
        retrievedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error retrieving model from IPFS:', error);
      throw error;
    }
  }

  /**
   * Store aggregated model weights
   */
  async storeAggregatedWeights(weights, roundInfo = {}) {
    try {
      console.log('Storing aggregated weights on IPFS...');

      const weightsPackage = {
        weights,
        roundInfo: {
          ...roundInfo,
          aggregatedAt: new Date().toISOString(),
          type: 'aggregated-weights'
        }
      };

      const hash = this.generateIPFSHash();
      this.localCache.set(hash, weightsPackage);

      console.log(`Aggregated weights stored on IPFS with hash: ${hash}`);

      return {
        hash,
        size: JSON.stringify(weightsPackage).length,
        gateway: `${this.gateway}${hash}`,
        roundInfo: weightsPackage.roundInfo
      };

    } catch (error) {
      console.error('Error storing aggregated weights on IPFS:', error);
      throw error;
    }
  }

  /**
   * Retrieve aggregated weights from IPFS
   */
  async retrieveAggregatedWeights(hash) {
    try {
      console.log(`Retrieving aggregated weights from IPFS: ${hash}`);

      const weightsPackage = this.localCache.get(hash);

      if (!weightsPackage) {
        throw new Error(`Aggregated weights not found on IPFS: ${hash}`);
      }

      return {
        weights: weightsPackage.weights,
        roundInfo: weightsPackage.roundInfo,
        hash,
        retrievedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error retrieving aggregated weights from IPFS:', error);
      throw error;
    }
  }

  /**
   * Store model update with privacy metadata
   */
  async storeModelUpdate(modelUpdate, privacyInfo = {}) {
    try {
      console.log('Storing model update on IPFS...');

      const updatePackage = {
        modelUpdate,
        privacyInfo: {
          ...privacyInfo,
          storedAt: new Date().toISOString(),
          type: 'model-update'
        }
      };

      const hash = this.generateIPFSHash();
      this.localCache.set(hash, updatePackage);

      console.log(`Model update stored on IPFS with hash: ${hash}`);

      return {
        hash,
        size: JSON.stringify(updatePackage).length,
        gateway: `${this.gateway}${hash}`,
        privacyInfo: updatePackage.privacyInfo
      };

    } catch (error) {
      console.error('Error storing model update on IPFS:', error);
      throw error;
    }
  }

  /**
   * Pin content to ensure persistence
   */
  async pinContent(hash) {
    try {
      console.log(`Pinning content to IPFS: ${hash}`);

      // For demo purposes, mark as pinned in local cache
      const content = this.localCache.get(hash);
      if (content) {
        content._pinned = true;
        content._pinnedAt = new Date().toISOString();
      }

      return {
        hash,
        pinned: true,
        pinnedAt: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error pinning content to IPFS:', error);
      throw error;
    }
  }

  /**
   * Get content information
   */
  async getContentInfo(hash) {
    try {
      const content = this.localCache.get(hash);

      if (!content) {
        return null;
      }

      return {
        hash,
        size: JSON.stringify(content).length,
        type: content.metadata?.type || content.privacyInfo?.type || content.roundInfo?.type || 'unknown',
        pinned: content._pinned || false,
        pinnedAt: content._pinnedAt,
        gateway: `${this.gateway}${hash}`
      };

    } catch (error) {
      console.error('Error getting content info:', error);
      return null;
    }
  }

  /**
   * List all stored content
   */
  async listContent() {
    try {
      const contentList = [];

      for (const [hash, content] of this.localCache.entries()) {
        const info = await this.getContentInfo(hash);
        if (info) {
          contentList.push(info);
        }
      }

      return contentList.sort((a, b) => new Date(b.pinnedAt || 0) - new Date(a.pinnedAt || 0));

    } catch (error) {
      console.error('Error listing content:', error);
      return [];
    }
  }

  /**
   * Validate IPFS hash format
   */
  validateHash(hash) {
    // Basic IPFS hash validation (simplified)
    const ipfsHashRegex = /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/;
    return ipfsHashRegex.test(hash);
  }

  /**
   * Generate mock IPFS hash for demo
   */
  generateIPFSHash() {
    const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let hash = 'Qm';
    
    for (let i = 0; i < 44; i++) {
      hash += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return hash;
  }

  /**
   * Calculate content hash (for verification)
   */
  calculateContentHash(content) {
    // Simple hash calculation for demo
    let hash = 0;
    const str = JSON.stringify(content);
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    return Math.abs(hash).toString(16);
  }

  /**
   * Verify content integrity
   */
  async verifyContent(hash, expectedHash = null) {
    try {
      const content = this.localCache.get(hash);
      
      if (!content) {
        return { valid: false, error: 'Content not found' };
      }

      if (expectedHash) {
        const calculatedHash = this.calculateContentHash(content);
        return {
          valid: calculatedHash === expectedHash,
          calculatedHash,
          expectedHash
        };
      }

      return { valid: true };

    } catch (error) {
      console.error('Error verifying content:', error);
      return { valid: false, error: error.message };
    }
  }

  /**
   * Get storage statistics
   */
  getStorageStats() {
    let totalSize = 0;
    let pinnedCount = 0;
    const typeCount = {};

    for (const [hash, content] of this.localCache.entries()) {
      const size = JSON.stringify(content).length;
      totalSize += size;

      if (content._pinned) {
        pinnedCount++;
      }

      const type = content.metadata?.type || content.privacyInfo?.type || content.roundInfo?.type || 'unknown';
      typeCount[type] = (typeCount[type] || 0) + 1;
    }

    return {
      totalItems: this.localCache.size,
      totalSize,
      pinnedCount,
      typeCount,
      averageSize: this.localCache.size > 0 ? Math.round(totalSize / this.localCache.size) : 0
    };
  }

  /**
   * Clear local cache (for demo purposes)
   */
  clearCache() {
    this.localCache.clear();
    console.log('IPFS local cache cleared');
  }

  /**
   * Check if service is initialized
   */
  isReady() {
    return this.isInitialized;
  }
}

// Create singleton instance
export const ipfsService = new IPFSService();

// Utility functions
export const ipfsUtils = {
  /**
   * Format file size for display
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  /**
   * Generate IPFS gateway URL
   */
  getGatewayUrl(hash, gateway = null) {
    const baseGateway = gateway || import.meta.env.VITE_IPFS_GATEWAY || 'https://ipfs.io/ipfs/';
    return `${baseGateway}${hash}`;
  },

  /**
   * Extract hash from IPFS URL
   */
  extractHashFromUrl(url) {
    const match = url.match(/\/ipfs\/([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  },

  /**
   * Validate IPFS hash
   */
  isValidHash(hash) {
    return ipfsService.validateHash(hash);
  }
};

export default ipfsService;