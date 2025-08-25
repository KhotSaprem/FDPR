# Deployment Guide

## Prerequisites

1. **Firebase Project Setup**:
   - Create a Firebase project at https://console.firebase.google.com
   - Enable Firestore database
   - Get your Firebase config values

2. **Thirdweb Setup**:
   - Create account at https://thirdweb.com
   - Get your client ID
   - Deploy the smart contract to Sepolia testnet

3. **MetaMask Wallet**:
   - Install MetaMask browser extension
   - Add Sepolia testnet
   - Get some test ETH from Sepolia faucet

## Smart Contract Deployment

1. **Using Thirdweb Dashboard**:
   - Go to https://thirdweb.com/dashboard
   - Click "Deploy new contract"
   - Upload `src/contracts/ModelUpdateRegistry.sol`
   - Select Sepolia testnet
   - Deploy and copy the contract address

2. **Update Environment Variables**:
   ```env
   VITE_CONTRACT_ADDRESS=your_deployed_contract_address
   VITE_THIRDWEB_CLIENT_ID=your_thirdweb_client_id
   ```

## Frontend Deployment

### Option 1: Vercel (Recommended)

1. **Build the project**:
   ```bash
   cd frontend
   npm run build
   ```

2. **Deploy to Vercel**:
   - Install Vercel CLI: `npm i -g vercel`
   - Run: `vercel --prod`
   - Set environment variables in Vercel dashboard

### Option 2: Netlify

1. **Build the project**:
   ```bash
   cd frontend
   npm run build
   ```

2. **Deploy to Netlify**:
   - Drag and drop the `dist/` folder to Netlify
   - Or connect your GitHub repo for automatic deployments

### Option 3: Firebase Hosting

1. **Install Firebase CLI**:
   ```bash
   npm install -g firebase-tools
   ```

2. **Initialize and deploy**:
   ```bash
   cd frontend
   npm run build
   firebase login
   firebase init hosting
   firebase deploy
   ```

## Environment Variables

Make sure to set these in your deployment platform:

```env
# Firebase Config
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Thirdweb Config
VITE_THIRDWEB_CLIENT_ID=your_client_id
VITE_CONTRACT_ADDRESS=your_contract_address
VITE_NETWORK=sepolia

# App Config
VITE_DP_NOISE_SCALE=0.5
VITE_APP_NAME=FederatedDPRegistry
```

## Testing

1. **Connect MetaMask** to Sepolia testnet
2. **Submit a test update** with sample data
3. **Check Firebase** for stored noisy data
4. **Verify blockchain** transaction on Sepolia Etherscan
5. **View dashboard** to see the complete flow

## Troubleshooting

- **Wallet connection issues**: Ensure MetaMask is on Sepolia testnet
- **Contract errors**: Verify contract address and network
- **Firebase errors**: Check Firestore rules and configuration
- **Build errors**: Ensure all environment variables are set