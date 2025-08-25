// Migration utilities for enhanced ModelUpdateRegistry contract
// These utilities help migrate data from old contract to new enhanced contract

import { ethers } from 'ethers';

// Old contract ABI (original version)
const OLD_CONTRACT_ABI = [
  "function getAllUpdates() public view returns (tuple(string updateHash, address submitter, uint256 timestamp)[])",
  "function getUpdateCount() public view returns (uint256)"
];

// Enhanced contract ABI (new version)
const ENHANCED_CONTRACT_ABI = [
  "function addOrganization(string memory organizationId, address organizationAddress) public",
  "function storeUpdateHash(string memory updateHash, uint256 roundNumber, uint256 privacyEpsilon, uint256 contributionScore) public",
  "function isOrganizationRegistered(string memory organizationId) public view returns (bool)",
  "function getOrganizationByAddress(address addr) public view returns (string memory)"
];

/**
 * Migrate data from old contract to new enhanced contract
 * @param {string} oldContractAddress - Address of the old contract
 * @param {string} newContractAddress - Address of the new enhanced contract
 * @param {ethers.Signer} signer - Signer for transactions
 * @param {Object} options - Migration options
 * @returns {Promise<Object>} Migration results
 */
export async function migrateContractData(oldContractAddress, newContractAddress, signer, options = {}) {
  try {
    console.log('🔄 Starting contract data migration...');
    console.log(`📤 From: ${oldContractAddress}`);
    console.log(`📥 To: ${newContractAddress}`);

    // Connect to contracts
    const oldContract = new ethers.Contract(oldContractAddress, OLD_CONTRACT_ABI, signer);
    const newContract = new ethers.Contract(newContractAddress, ENHANCED_CONTRACT_ABI, signer);

    // Fetch all updates from old contract
    console.log('📊 Fetching updates from old contract...');
    const oldUpdates = await oldContract.getAllUpdates();
    console.log(`Found ${oldUpdates.length} updates to migrate`);

    if (oldUpdates.length === 0) {
      return {
        success: true,
        message: 'No updates to migrate',
        migratedCount: 0,
        totalCount: 0
      };
    }

    // Migration settings
    const defaultRoundNumber = options.defaultRoundNumber || 1;
    const defaultPrivacyEpsilon = options.defaultPrivacyEpsilon || 500; // 0.5 scaled by 1000
    const defaultContributionScore = options.defaultContributionScore || 100;

    // Migrate each update
    const migrationResults = [];
    let successCount = 0;

    for (let i = 0; i < oldUpdates.length; i++) {
      const update = oldUpdates[i];
      
      try {
        console.log(`🔄 Migrating update ${i + 1}/${oldUpdates.length}...`);
        
        // Store update in new contract with default enhanced fields
        const tx = await newContract.storeUpdateHash(
          update.updateHash,
          defaultRoundNumber,
          defaultPrivacyEpsilon,
          defaultContributionScore,
          {
            gasLimit: options.gasLimit || 200000
          }
        );

        const receipt = await tx.wait();
        
        migrationResults.push({
          index: i,
          updateHash: update.updateHash,
          originalSubmitter: update.submitter,
          originalTimestamp: update.timestamp.toString(),
          success: true,
          transactionHash: receipt.transactionHash,
          gasUsed: receipt.gasUsed.toString()
        });

        successCount++;
        console.log(`✅ Successfully migrated update ${i + 1}`);

        // Add delay between transactions to avoid rate limiting
        if (options.delayMs && i < oldUpdates.length - 1) {
          await new Promise(resolve => setTimeout(resolve, options.delayMs));
        }

      } catch (error) {
        console.error(`❌ Failed to migrate update ${i + 1}:`, error.message);
        
        migrationResults.push({
          index: i,
          updateHash: update.updateHash,
          originalSubmitter: update.submitter,
          originalTimestamp: update.timestamp.toString(),
          success: false,
          error: error.message
        });
      }
    }

    console.log(`🎉 Migration completed: ${successCount}/${oldUpdates.length} updates migrated`);

    return {
      success: true,
      totalCount: oldUpdates.length,
      migratedCount: successCount,
      failedCount: oldUpdates.length - successCount,
      results: migrationResults
    };

  } catch (error) {
    console.error('❌ Migration failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Register default organizations in the enhanced contract
 * @param {string} contractAddress - Address of the enhanced contract
 * @param {ethers.Signer} signer - Signer (must be contract owner)
 * @param {Array} organizations - Array of organization objects
 * @returns {Promise<Object>} Registration results
 */
export async function registerOrganizations(contractAddress, signer, organizations) {
  try {
    console.log('🏢 Registering organizations...');
    
    const contract = new ethers.Contract(contractAddress, ENHANCED_CONTRACT_ABI, signer);
    const registrationResults = [];
    let successCount = 0;

    for (const org of organizations) {
      try {
        // Check if organization is already registered
        const isRegistered = await contract.isOrganizationRegistered(org.id);
        
        if (isRegistered) {
          console.log(`⚠️ Organization ${org.id} is already registered, skipping...`);
          registrationResults.push({
            organizationId: org.id,
            address: org.address,
            success: true,
            skipped: true,
            message: 'Already registered'
          });
          successCount++;
          continue;
        }

        console.log(`📝 Registering organization: ${org.id}`);
        
        const tx = await contract.addOrganization(org.id, org.address, {
          gasLimit: 150000
        });

        const receipt = await tx.wait();
        
        registrationResults.push({
          organizationId: org.id,
          address: org.address,
          success: true,
          transactionHash: receipt.transactionHash,
          gasUsed: receipt.gasUsed.toString()
        });

        successCount++;
        console.log(`✅ Successfully registered: ${org.id}`);

      } catch (error) {
        console.error(`❌ Failed to register ${org.id}:`, error.message);
        
        registrationResults.push({
          organizationId: org.id,
          address: org.address,
          success: false,
          error: error.message
        });
      }
    }

    console.log(`🎉 Organization registration completed: ${successCount}/${organizations.length} registered`);

    return {
      success: true,
      totalCount: organizations.length,
      registeredCount: successCount,
      results: registrationResults
    };

  } catch (error) {
    console.error('❌ Organization registration failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Verify migration by comparing data between old and new contracts
 * @param {string} oldContractAddress - Address of the old contract
 * @param {string} newContractAddress - Address of the new enhanced contract
 * @param {ethers.Provider} provider - Ethereum provider
 * @returns {Promise<Object>} Verification results
 */
export async function verifyMigration(oldContractAddress, newContractAddress, provider) {
  try {
    console.log('🔍 Verifying migration...');

    const oldContract = new ethers.Contract(oldContractAddress, OLD_CONTRACT_ABI, provider);
    const newContract = new ethers.Contract(newContractAddress, [
      "function getAllUpdates() public view returns (tuple(string updateHash, address submitter, uint256 timestamp, uint256 roundNumber, string organizationId, uint256 privacyEpsilon, uint256 contributionScore)[])"
    ], provider);

    // Get updates from both contracts
    const oldUpdates = await oldContract.getAllUpdates();
    const newUpdates = await newContract.getAllUpdates();

    console.log(`📊 Old contract: ${oldUpdates.length} updates`);
    console.log(`📊 New contract: ${newUpdates.length} updates`);

    // Verify hash matching
    const verificationResults = [];
    let matchCount = 0;

    for (let i = 0; i < oldUpdates.length; i++) {
      const oldUpdate = oldUpdates[i];
      const matchingNewUpdate = newUpdates.find(nu => nu.updateHash === oldUpdate.updateHash);

      if (matchingNewUpdate) {
        matchCount++;
        verificationResults.push({
          index: i,
          updateHash: oldUpdate.updateHash,
          matched: true,
          oldSubmitter: oldUpdate.submitter,
          newSubmitter: matchingNewUpdate.submitter,
          submitterMatch: oldUpdate.submitter.toLowerCase() === matchingNewUpdate.submitter.toLowerCase()
        });
      } else {
        verificationResults.push({
          index: i,
          updateHash: oldUpdate.updateHash,
          matched: false
        });
      }
    }

    const migrationComplete = matchCount === oldUpdates.length;
    
    console.log(`🎯 Verification complete: ${matchCount}/${oldUpdates.length} updates matched`);
    
    return {
      success: true,
      migrationComplete,
      oldContractUpdates: oldUpdates.length,
      newContractUpdates: newUpdates.length,
      matchedUpdates: matchCount,
      verificationResults
    };

  } catch (error) {
    console.error('❌ Verification failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Default organizations for testing
export const DEFAULT_TEST_ORGANIZATIONS = [
  {
    id: 'hospital_001',
    address: '0x742d35Cc6634C0532925a3b8D0C9e3e0C0C0C0C0',
    name: 'City General Hospital'
  },
  {
    id: 'university_002',
    address: '0x742d35Cc6634C0532925a3b8D0C9e3e0C1C1C1C1',
    name: 'Tech University Research Lab'
  },
  {
    id: 'pharma_003',
    address: '0x742d35Cc6634C0532925a3b8D0C9e3e0C2C2C2C2',
    name: 'Global Pharma Corp'
  }
];

export default {
  migrateContractData,
  registerOrganizations,
  verifyMigration,
  DEFAULT_TEST_ORGANIZATIONS
};