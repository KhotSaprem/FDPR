// Wallet Avatar Component
// Displays wallet avatar with ENS name resolution and connection status

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ethers } from 'ethers';

const WalletAvatar = ({ 
  address, 
  size = 'md', 
  showName = true, 
  showStatus = true,
  className = '' 
}) => {
  const [ensName, setEnsName] = useState(null);
  const [ensAvatar, setEnsAvatar] = useState(null);
  const [loading, setLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connected');

  // Size configurations
  const sizeConfig = {
    xs: { avatar: 'w-6 h-6', text: 'text-xs' },
    sm: { avatar: 'w-8 h-8', text: 'text-sm' },
    md: { avatar: 'w-10 h-10', text: 'text-base' },
    lg: { avatar: 'w-12 h-12', text: 'text-lg' },
    xl: { avatar: 'w-16 h-16', text: 'text-xl' }
  };

  const config = sizeConfig[size];

  // Fetch ENS data
  useEffect(() => {
    if (address && ethers.utils.isAddress(address)) {
      fetchENSData(address);
    }
  }, [address]);

  const fetchENSData = async (walletAddress) => {
    try {
      setLoading(true);
      
      // Check if we have a provider
      if (!window.ethereum) {
        console.log('No ethereum provider available for ENS lookup');
        return;
      }

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      
      // Lookup ENS name
      try {
        const name = await provider.lookupAddress(walletAddress);
        setEnsName(name);
        
        // If we have an ENS name, try to get the avatar
        if (name) {
          try {
            const resolver = await provider.getResolver(name);
            if (resolver) {
              const avatar = await resolver.getAvatar();
              setEnsAvatar(avatar);
            }
          } catch (avatarError) {
            console.log('No ENS avatar found:', avatarError.message);
          }
        }
      } catch (ensError) {
        console.log('ENS lookup failed:', ensError.message);
      }
    } catch (error) {
      console.error('Error fetching ENS data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Generate identicon-style avatar
  const generateIdenticon = (address) => {
    if (!address) return null;
    
    // Simple hash function for consistent colors
    const hash = address.slice(2, 10);
    const hue = parseInt(hash.slice(0, 2), 16) * 360 / 255;
    const saturation = 70 + (parseInt(hash.slice(2, 4), 16) % 30);
    const lightness = 45 + (parseInt(hash.slice(4, 6), 16) % 20);
    
    return {
      backgroundColor: `hsl(${hue}, ${saturation}%, ${lightness}%)`,
      color: lightness > 55 ? '#000' : '#fff'
    };
  };

  // Truncate address for display
  const truncateAddress = (addr) => {
    if (!addr) return '';
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  // Get display name
  const getDisplayName = () => {
    if (ensName) return ensName;
    if (address) return truncateAddress(address);
    return 'Not Connected';
  };

  // Get avatar initials
  const getInitials = () => {
    if (ensName) {
      return ensName.substring(0, 2).toUpperCase();
    }
    if (address) {
      return address.slice(2, 4).toUpperCase();
    }
    return '??';
  };

  // Connection status colors
  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500';
      case 'disconnected': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  // Avatar component
  const Avatar = () => {
    const identiconStyle = generateIdenticon(address);
    
    if (ensAvatar) {
      return (
        <img
          src={ensAvatar}
          alt="ENS Avatar"
          className={`${config.avatar} rounded-full object-cover border-2 border-white/20`}
          onError={() => setEnsAvatar(null)}
        />
      );
    }

    return (
      <div
        className={`${config.avatar} rounded-full flex items-center justify-center font-semibold border-2 border-white/20`}
        style={identiconStyle}
      >
        {loading ? (
          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
        ) : (
          getInitials()
        )}
      </div>
    );
  };

  if (!address) {
    return (
      <div className={`flex items-center space-x-3 ${className}`}>
        <div className={`${config.avatar} rounded-full bg-gray-300 flex items-center justify-center`}>
          <span className="text-gray-500">?</span>
        </div>
        {showName && (
          <div className="flex flex-col">
            <span className={`${config.text} text-white/80`}>Not Connected</span>
            {showStatus && (
              <span className="text-xs text-white/60">Connect wallet to continue</span>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <motion.div
      className={`flex items-center space-x-3 ${className}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      {/* Avatar with status indicator */}
      <div className="relative">
        <Avatar />
        {showStatus && (
          <motion.div
            className={`absolute -bottom-1 -right-1 w-3 h-3 ${getStatusColor()} rounded-full border-2 border-white`}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2 }}
          />
        )}
      </div>

      {/* Name and details */}
      {showName && (
        <div className="flex flex-col min-w-0">
          <motion.span
            className={`${config.text} font-medium text-white truncate`}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            {getDisplayName()}
          </motion.span>
          
          {showStatus && (
            <motion.div
              className="flex items-center space-x-2"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <span className="text-xs text-white/60">
                {connectionStatus === 'connected' ? 'Connected' : 'Connecting...'}
              </span>
              
              {ensName && (
                <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full">
                  ENS
                </span>
              )}
            </motion.div>
          )}
        </div>
      )}
    </motion.div>
  );
};

// Enhanced Wallet Connection Component
export const EnhancedWalletConnection = () => {
  const [address, setAddress] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState('');
  const [networkInfo, setNetworkInfo] = useState(null);

  useEffect(() => {
    checkConnection();
    setupEventListeners();
  }, []);

  const checkConnection = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0) {
          setAddress(accounts[0]);
          await getNetworkInfo();
        }
      } catch (error) {
        console.error('Error checking connection:', error);
      }
    }
  };

  const setupEventListeners = () => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        setAddress(accounts[0] || '');
        if (accounts.length === 0) {
          setNetworkInfo(null);
        }
      });

      window.ethereum.on('chainChanged', () => {
        getNetworkInfo();
      });
    }
  };

  const getNetworkInfo = async () => {
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const network = await provider.getNetwork();
      setNetworkInfo(network);
    } catch (error) {
      console.error('Error getting network info:', error);
    }
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    setError('');
    
    try {
      if (window.ethereum) {
        const accounts = await window.ethereum.request({ 
          method: 'eth_requestAccounts' 
        });
        
        if (accounts.length > 0) {
          setAddress(accounts[0]);
          await getNetworkInfo();
        }
      } else {
        setError('Please install MetaMask to connect your wallet');
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      setError('Failed to connect wallet. Please try again.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setAddress('');
    setNetworkInfo(null);
    setError('');
  };

  const getNetworkName = (chainId) => {
    const networks = {
      1: 'Ethereum Mainnet',
      11155111: 'Sepolia Testnet',
      137: 'Polygon',
      80001: 'Mumbai Testnet'
    };
    return networks[chainId] || `Chain ID: ${chainId}`;
  };

  if (address) {
    return (
      <div className="flex items-center space-x-4">
        <WalletAvatar 
          address={address} 
          size="md" 
          showName={true} 
          showStatus={true} 
        />
        
        {networkInfo && (
          <div className="hidden md:flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm text-white/80">
              {getNetworkName(networkInfo.chainId)}
            </span>
          </div>
        )}
        
        <button
          onClick={handleDisconnect}
          className="text-red-400 hover:text-red-300 text-sm transition-colors"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-3">
      {error && (
        <span className="text-red-400 text-sm">{error}</span>
      )}
      
      <motion.button
        onClick={handleConnect}
        disabled={isConnecting}
        className="glass-button px-4 py-2 text-white font-medium rounded-lg disabled:opacity-50 transition-all duration-300"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        {isConnecting ? (
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            <span>Connecting...</span>
          </div>
        ) : (
          'Connect Wallet'
        )}
      </motion.button>
    </div>
  );
};

export default WalletAvatar;