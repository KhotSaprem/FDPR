# Enhanced Smart Contract Deployment Guide

## Overview

This guide will help you deploy the new `FederatedAggregationRegistry.sol` contract which provides complete on-chain federated learning aggregation capabilities.

## Prerequisites

1. **MetaMask** installed and configured
2. **Sepolia testnet ETH** (get from faucet)
3. **Thirdweb account** (recommended) or **Remix IDE**

## Option 1: Deploy with Thirdweb Dashboard (Recommended)

### Step 1: Prepare the Contract

1. Open [Thirdweb Dashboard](https://thirdweb.com/dashboard)
2. Click "Deploy new contract"
3. Upload the `FederatedAggregationRegistry.sol` file

### Step 2: Configure Deployment

1. **Network**: Select "Sepolia Testnet"
2. **Contract Name**: `FederatedAggregationRegistry`
3. **Constructor Parameters**: None required (uses default constructor)

### Step 3: Deploy

1. Click "Deploy Now"
2. Approve the transaction in MetaMask
3. Wait for deployment confirmation
4. **Copy the contract address** - you'll need this for your `.env` file

### Step 4: Update Environment Variables

Update your `frontend/.env` file:

```env
# Replace with your deployed contract address
VITE_FEDERATED_CONTRACT_ADDRESS=0xYourNewContractAddress

# Keep the old address as fallback
VITE_CONTRACT_ADDRESS=0x23f08f19dcfbda2a0fc5e61d67520fdaa37c928f
```

## Option 2: Deploy with Remix IDE

### Step 1: Open Remix

1. Go to [Remix IDE](https://remix.ethereum.org)
2. Create a new file: `FederatedAggregationRegistry.sol`
3. Copy the contract code from `src/contracts/FederatedAggregationRegistry.sol`

### Step 2: Compile

1. Go to the "Solidity Compiler" tab
2. Select compiler version: `0.8.0` or higher
3. Click "Compile FederatedAggregationRegistry.sol"

### Step 3: Deploy

1. Go to the "Deploy & Run Transactions" tab
2. **Environment**: Select "Injected Provider - MetaMask"
3. **Network**: Ensure you're on Sepolia testnet
4. **Contract**: Select "FederatedAggregationRegistry"
5. Click "Deploy"
6. Approve the transaction in MetaMask

### Step 4: Verify Deployment

1. Copy the deployed contract address
2. Update your `.env` file as shown above

## Post-Deployment Setup

### Step 1: Register Organizations

The contract owner (deployer) needs to register organizations:

```javascript
// Example: Register organizations
await contract.registerOrganization("hospital_001", "0xHospitalWalletAddress");
await contract.registerOrganization("university_002", "0xUniversityWalletAddress");
await contract.registerOrganization("pharma_003", "0xPharmaWalletAddress");
```

### Step 2: Test the Deployment

1. Start your frontend application:
   ```bash
   cd frontend
   npm run dev
   ```

2. Navigate to the **Federated Aggregation** page
3. Try starting a new round
4. Submit model updates
5. Perform aggregation

## Contract Features

### Enhanced Data Structures

The new contract stores comprehensive data:

- **Complete aggregation results** with participant weights
- **Round management** with automatic thresholds
- **Organization registration** and access control
- **IPFS integration** for large model storage
- **Event emissions** for real-time monitoring

### Key Functions

#### Round Management
- `startRound()` - Start new federated learning round
- `getCurrentRound()` - Get active round information
- `isAggregationReady()` - Check if aggregation can proceed

#### Model Updates
- `submitModelUpdate()` - Submit model with full metadata
- `getRoundUpdates()` - Get all updates for a round

#### Aggregation
- `triggerAggregation()` - Manually trigger aggregation
- `storeAggregationResult()` - Store complete aggregation data
- `getAggregationResult()` - Retrieve aggregation results

#### Statistics
- `getSystemStatistics()` - Get platform-wide statistics

## Troubleshooting

### Common Issues

1. **"Contract not deployed" error**:
   - Verify the contract address in `.env`
   - Check you're on the correct network (Sepolia)

2. **"Organization not registered" error**:
   - Register your organization using `registerOrganization()`
   - Ensure you're using the correct wallet address

3. **Gas estimation failed**:
   - Ensure you have sufficient Sepolia ETH
   - Try increasing gas limit manually

4. **Transaction reverted**:
   - Check contract requirements (minimum participants, etc.)
   - Verify all parameters are within valid ranges

### Getting Help

1. Check the browser console for detailed error messages
2. Verify your MetaMask is connected to Sepolia
3. Ensure you have test ETH from a Sepolia faucet
4. Check the contract on [Sepolia Etherscan](https://sepolia.etherscan.io/)

## Migration from Old Contract

If you're migrating from the old `ModelUpdateRegistry` contract:

1. **Deploy the new contract** following the steps above
2. **Update environment variables** with the new address
3. **Register organizations** in the new contract
4. **Test functionality** with the new features
5. **Update any custom integrations** to use the new ABI

The new contract is backward compatible for basic functions but provides enhanced features for federated learning.

## Contract Verification (Optional)

To verify your contract on Etherscan:

1. Go to [Sepolia Etherscan](https://sepolia.etherscan.io/)
2. Search for your contract address
3. Click "Contract" tab → "Verify and Publish"
4. Upload the contract source code
5. Set compiler version and optimization settings
6. Submit for verification

This makes your contract publicly verifiable and easier to interact with.

---

## Summary

After successful deployment:

✅ **Contract deployed** to Sepolia testnet
✅ **Environment variables updated** with new address
✅ **Organizations registered** for participation
✅ **Frontend connected** to new contract
✅ **Full federated learning** capabilities enabled

Your platform now has complete on-chain federated aggregation! 🚀