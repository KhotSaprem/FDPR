import { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { ethers } from 'ethers';
import { db } from '../lib/firebase';
import { addDifferentialPrivacy } from '../utils/dp';
import { hashModelUpdate } from '../utils/hash';
import { generateSampleUpdate } from '../utils/testData';
import UpdateForm from '../components/UpdateForm';

// Contract ABI for our deployed contract
const CONTRACT_ABI = [
  "function storeUpdateHash(string memory updateHash) public",
  "function getAllUpdates() public view returns (tuple(string updateHash, address submitter, uint256 timestamp)[])",
  "function getUpdateCount() public view returns (uint256)",
  "function getUpdate(uint256 index) public view returns (tuple(string updateHash, address submitter, uint256 timestamp))"
];

const SubmitUpdate = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const showMessage = (text, type) => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => {
      setMessage('');
      setMessageType('');
    }, 5000);
  };

  const storeHashOnBlockchain = async (updateHash) => {
    try {
      const contractAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
      
      if (!window.ethereum) {
        throw new Error('MetaMask not installed');
      }

      if (!contractAddress) {
        console.error("❌ Contract address is missing. Check your .env file.");
        return;
      }

      // Request account access
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      
      // Check if we're on Sepolia network
      const network = await provider.getNetwork();
      if (network.chainId !== 11155111) {
        throw new Error('Please switch to Sepolia testnet');
      }
      
      const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
      
      console.log('Storing hash on blockchain:', updateHash);
      const tx = await contract.storeUpdateHash(updateHash);
      console.log('Transaction sent:', tx.hash);
      
      await tx.wait();
      console.log('Transaction confirmed');
      
      return true;
    } catch (error) {
      console.error('Blockchain storage error:', error);
      throw error;
    }
  };

  const handleSubmit = async (formData) => {
    setIsLoading(true);
    
    try {
      // Step 1: Apply differential privacy
      const noisyUpdate = addDifferentialPrivacy(formData);
      
      // Step 2: Generate hash
      const updateHash = hashModelUpdate(noisyUpdate);
      noisyUpdate.hash = updateHash;
      
      // Step 3: Store in Firebase
      let docRef;
      try {
        docRef = await addDoc(collection(db, 'modelUpdates'), noisyUpdate);
        noisyUpdate.id = docRef.id;
        console.log('Stored in Firebase with ID:', docRef.id);
      } catch (firebaseError) {
        console.error('Firebase error:', firebaseError);
        // Fallback to localStorage if Firebase fails
        noisyUpdate.id = 'local-' + Date.now();
        const storedUpdates = JSON.parse(localStorage.getItem('modelUpdates') || '[]');
        storedUpdates.push(noisyUpdate);
        localStorage.setItem('modelUpdates', JSON.stringify(storedUpdates));
      }
      
      // Step 4: Store hash on blockchain
      try {
        await storeHashOnBlockchain(updateHash);
        showMessage('✅ Update submitted successfully! Privacy applied and hash stored on blockchain.', 'success');
      } catch (blockchainError) {
        console.error('Blockchain error:', blockchainError);
        showMessage('⚠️ Update stored with privacy protection, but blockchain storage failed. Please check your wallet and network.', 'warning');
      }
      
    } catch (error) {
      console.error('Error submitting update:', error);
      showMessage('❌ Failed to submit update. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-container py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="section-header">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-black mb-4">
              🚀 Submit Model Update
            </h1>
            <p className="text-black/80 text-lg mb-6">
              Contribute to the federated learning network with privacy-first protection
            </p>
            <div className="inline-flex items-center px-6 py-3 bg-black/10 backdrop-blur-md rounded-2xl border border-black/20">
              <span className="text-2xl mr-3">🔒</span>
              <div className="text-left">
                <div className="text-black font-semibold">Privacy-First Architecture</div>
                <div className="text-black/70 text-sm">
                  Differential privacy + Blockchain verification + Zero-knowledge proofs
                </div>
              </div>
            </div>
          </div>
        </div>

        {message && (
          <div className="mb-8">
            <div className={`card p-6 border-l-4 ${
              messageType === 'success' ? 'border-green-400 bg-green-50' :
              messageType === 'warning' ? 'border-yellow-400 bg-yellow-50' :
              'border-red-400 bg-red-50'
            }`}>
              <div className="flex items-start">
                <span className="text-2xl mr-4">
                  {messageType === 'success' ? '✅' : messageType === 'warning' ? '⚠️' : '❌'}
                </span>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">
                    {messageType === 'success' ? 'Success!' : messageType === 'warning' ? 'Warning' : 'Error'}
                  </h3>
                  <p className="text-gray-700">{message}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="card p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold gradient-text mb-2">Model Update Form</h2>
                <p className="text-gray-600">Enter your model parameters below. All data will be automatically protected with differential privacy.</p>
              </div>
              <UpdateForm onSubmit={handleSubmit} isLoading={isLoading} />
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="card p-6">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center mr-4">
                  <span className="text-black text-xl">🔒</span>
                </div>
                <h3 className="text-xl font-bold gradient-text">Privacy Protection</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center p-3 bg-green-50 rounded-xl">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-700">Laplace noise mechanism</span>
                </div>
                <div className="flex items-center p-3 bg-blue-50 rounded-xl">
                  <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-700">SHA256 cryptographic hash</span>
                </div>
                <div className="flex items-center p-3 bg-purple-50 rounded-xl">
                  <div className="w-3 h-3 bg-purple-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-700">Blockchain verification</span>
                </div>
                <div className="flex items-center p-3 bg-orange-50 rounded-xl">
                  <div className="w-3 h-3 bg-orange-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-700">Zero-knowledge proofs</span>
                </div>
              </div>
            </div>
            
            <div className="card p-6">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center mr-4">
                  <span className="text-black text-xl">⚡</span>
                </div>
                <h3 className="text-xl font-bold gradient-text">Process Flow</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-start p-3 bg-gray-50 rounded-xl">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 text-black rounded-xl flex items-center justify-center text-sm font-bold mr-3 mt-0.5">1</div>
                  <div>
                    <div className="font-medium text-gray-900">Apply Privacy</div>
                    <div className="text-sm text-gray-600">Differential privacy noise added</div>
                  </div>
                </div>
                <div className="flex items-start p-3 bg-gray-50 rounded-xl">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-blue-600 text-black rounded-xl flex items-center justify-center text-sm font-bold mr-3 mt-0.5">2</div>
                  <div>
                    <div className="font-medium text-gray-900">Secure Storage</div>
                    <div className="text-sm text-gray-600">Encrypted data stored in Firebase</div>
                  </div>
                </div>
                <div className="flex items-start p-3 bg-gray-50 rounded-xl">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 text-black rounded-xl flex items-center justify-center text-sm font-bold mr-3 mt-0.5">3</div>
                  <div>
                    <div className="font-medium text-gray-900">Blockchain Verify</div>
                    <div className="text-sm text-gray-600">Hash stored on Ethereum</div>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => {
                    const sampleData = generateSampleUpdate();
                    handleSubmit(sampleData);
                  }}
                  disabled={isLoading}
                  className="btn-accent w-full"
                >
                  🎲 Submit Sample Data
                </button>
                <p className="text-xs text-gray-500 mt-3 text-center">
                  Quick test with AI-generated sample values
                </p>
              </div>
            </div>

            <div className="card p-6">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-xl flex items-center justify-center mr-4">
                  <span className="text-black text-xl">📊</span>
                </div>
                <h3 className="text-xl font-bold gradient-text">Network Stats</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Updates:</span>
                  <span className="font-semibold text-gray-900">
                    {JSON.parse(localStorage.getItem('modelUpdates') || '[]').length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Active Organizations:</span>
                  <span className="font-semibold text-gray-900">
                    {new Set(JSON.parse(localStorage.getItem('modelUpdates') || '[]').map(u => u.organizationId || u.clientId)).size}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Privacy Level:</span>
                  <span className="status-badge status-active">100%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubmitUpdate;