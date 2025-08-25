# Blockchain-Enabled Federated Learning Platform

A comprehensive platform for privacy-preserving federated learning with blockchain verification, designed for multi-organizational collaboration.

## 🌟 Features

### Core Functionality
- **Differential Privacy**: Laplace noise mechanism protects individual data points
- **Blockchain Verification**: Immutable hash storage on Ethereum Sepolia
- **Firebase Integration**: Secure cloud storage for model updates
- **Real-time Analytics**: Live dashboard with comprehensive metrics

### Platform Pages
- **🏠 Landing Page**: Welcome and feature overview
- **📊 Submit Updates**: Secure form for model parameter submission
- **📈 Dashboard**: Real-time analytics and verification status
- **🏢 Organizations**: Directory of participating organizations
- **👤 Profile**: Personal contribution tracking and statistics

### Privacy & Security
- **Differential Privacy**: Configurable Laplace noise scale
- **Cryptographic Hashing**: SHA256 for data integrity
- **Blockchain Immutability**: Tamper-proof verification
- **MetaMask Integration**: Secure wallet connectivity

## 🛠 Tech Stack

- **Frontend**: Vite + React 18 + JavaScript + TailwindCSS
- **Database**: Firebase Firestore
- **Blockchain**: Ethereum Sepolia + Ethers.js
- **Privacy**: Custom Laplace mechanism implementation
- **Routing**: React Router DOM
- **Styling**: TailwindCSS with responsive design

## 🚀 Quick Start

### Prerequisites
- Node.js 20.19+ or 22.12+
- MetaMask browser extension
- Firebase project
- Sepolia testnet ETH

### Installation

1. **Clone and install dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Configure environment variables** in `.env`:
   ```env
   # Firebase Config
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id

   # Blockchain Config
   VITE_THIRDWEB_CLIENT_ID=your_thirdweb_client_id
   VITE_CONTRACT_ADDRESS=your_deployed_contract_address
   VITE_NETWORK=sepolia

   # Privacy Config
   VITE_DP_NOISE_SCALE=0.5
   VITE_APP_NAME=FederatedDPRegistry
   ```

3. **Deploy smart contract**:
   - Deploy `ModelUpdateRegistry.sol` to Sepolia testnet
   - Update `VITE_CONTRACT_ADDRESS` with deployed address

4. **Start development server**:
   ```bash
   npm run dev
   ```

## 📱 Application Flow

### 1. Landing Page (`/`)
- Feature overview and benefits
- Call-to-action buttons
- How it works explanation

### 2. Submit Updates (`/submit`)
- Secure form for model parameters
- Automatic differential privacy application
- Real-time blockchain storage
- Success/error feedback

### 3. Dashboard (`/dashboard`)
- Real-time statistics cards
- Complete updates history table
- Blockchain verification status
- Refresh and data management

### 4. Organizations (`/organizations`)
- Directory of participating organizations
- Organization-level statistics
- Activity status monitoring
- Contribution tracking

### 5. Profile (`/profile`)
- Personal contribution history
- Individual statistics
- Wallet connection status
- Achievement tracking

## 🔒 Privacy Implementation

### Differential Privacy
```javascript
// Laplace noise generation
export function generateLaplaceNoise(scale = 0.5) {
  const u = Math.random() - 0.5;
  return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
}

// Applied to all numeric model parameters
export function addDifferentialPrivacy(update) {
  const noisyUpdate = { ...update };
  Object.keys(noisyUpdate).forEach(key => {
    if (typeof noisyUpdate[key] === 'number') {
      noisyUpdate[key] = addLaplaceNoise(noisyUpdate[key]);
    }
  });
  return noisyUpdate;
}
```

### Blockchain Verification
```javascript
// Smart contract interaction
const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
const tx = await contract.storeUpdateHash(updateHash);
await tx.wait(); // Wait for confirmation
```

## 📊 Smart Contract

### ModelUpdateRegistry.sol
```solidity
contract ModelUpdateRegistry {
    struct UpdateRecord {
        string updateHash;
        address submitter;
        uint256 timestamp;
    }
    
    function storeUpdateHash(string memory updateHash) public;
    function getAllUpdates() public view returns (UpdateRecord[] memory);
    function getUpdateCount() public view returns (uint256);
}
```

### Key Functions
- **storeUpdateHash**: Store SHA256 hash on blockchain
- **getAllUpdates**: Retrieve all stored update records
- **getUpdateCount**: Get total number of updates

## 🌐 Deployment

### Frontend Deployment
```bash
npm run build
# Deploy dist/ folder to your hosting service
```

### Supported Platforms
- Vercel (recommended)
- Netlify
- Firebase Hosting
- AWS S3 + CloudFront

### Environment Setup
- Set all environment variables in deployment platform
- Ensure Firebase rules allow read/write access
- Verify contract is deployed on Sepolia

## 🔧 Development

### Project Structure
```
frontend/src/
├── components/          # Reusable UI components
├── pages/              # Application pages
├── utils/              # Utility functions
├── lib/                # External service configurations
├── contracts/          # Smart contract files
└── App.jsx            # Main application component
```

### Key Components
- **UpdateForm**: Model parameter input form
- **UpdatesTable**: Data display with verification status
- **StatsCard**: Metric display component
- **WalletConnection**: MetaMask integration

### Utility Functions
- **dp.js**: Differential privacy implementation
- **hash.js**: SHA256 hashing utilities
- **testData.js**: Sample data generation

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Check the troubleshooting guide in DEPLOYMENT.md
- Review Firebase and MetaMask setup
- Ensure Sepolia testnet connectivity
- Verify environment variable configuration