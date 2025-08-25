import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import LoginForm from './LoginForm';
import OrganizationSelector from './OrganizationSelector';

const WalletConnection = () => {
  const [walletAddress, setWalletAddress] = useState('');
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOrgSelector, setShowOrgSelector] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const { user, organization, logout, loading } = useAuth();

  useEffect(() => {
    checkWalletConnection();
    
    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', () => window.location.reload());
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    };
  }, []);

  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      setWalletAddress('');
    } else {
      setWalletAddress(accounts[0]);
    }
  };

  const checkWalletConnection = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0) {
          setWalletAddress(accounts[0]);
        }
      } catch (error) {
        console.error('Error checking wallet connection:', error);
      }
    }
  };

  const handleWalletConnect = async () => {
    setIsConnectingWallet(true);
    try {
      if (window.ethereum) {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts.length > 0) {
          setWalletAddress(accounts[0]);
        }
      } else {
        alert('Please install MetaMask to connect your wallet');
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    } finally {
      setIsConnectingWallet(false);
    }
  };

  const handleWalletDisconnect = () => {
    setWalletAddress('');
  };

  const handleAuthSuccess = (user) => {
    setShowAuthModal(false);
    // Check if user needs to select/create organization
    if (!organization) {
      setShowOrgSelector(true);
    }
  };

  const handleOrgComplete = (org) => {
    setShowOrgSelector(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
      setDropdownOpen(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const truncateAddress = (addr) => {
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  const getDisplayName = () => {
    if (user?.displayName) return user.displayName;
    if (user?.email) return user.email.split('@')[0];
    return 'User';
  };

  if (loading) {
    return (
      <div className="flex items-center space-x-2">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        <span className="text-sm text-gray-600">Loading...</span>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center space-x-4">
        {/* Wallet Connection Status */}
        {walletAddress ? (
          <div className="flex items-center space-x-2">
            <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
              Wallet: {truncateAddress(walletAddress)}
            </div>
            <button
              onClick={handleWalletDisconnect}
              className="text-red-600 hover:text-red-800 text-sm"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            onClick={handleWalletConnect}
            disabled={isConnectingWallet}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {isConnectingWallet ? 'Connecting...' : 'Connect Wallet'}
          </button>
        )}

        {/* Authentication Status */}
        {user ? (
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center space-x-2 bg-white border border-gray-300 rounded-md px-3 py-2 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="Profile"
                  className="w-6 h-6 rounded-full"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs">
                  {getDisplayName().charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-gray-700">{getDisplayName()}</span>
              {organization && (
                <span className="text-xs text-gray-500">({organization.name})</span>
              )}
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                <div className="py-1">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">{getDisplayName()}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                    {organization && (
                      <p className="text-xs text-blue-600 mt-1">{organization.name}</p>
                    )}
                  </div>
                  
                  {!organization && (
                    <button
                      onClick={() => {
                        setShowOrgSelector(true);
                        setDropdownOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Select Organization
                    </button>
                  )}
                  
                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => setShowAuthModal(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            Sign In
          </button>
        )}
      </div>

      {/* Authentication Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <LoginForm
              onSuccess={handleAuthSuccess}
              onCancel={() => setShowAuthModal(false)}
            />
          </div>
        </div>
      )}

      {/* Organization Selector Modal */}
      {showOrgSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <OrganizationSelector
              onComplete={handleOrgComplete}
              onCancel={() => setShowOrgSelector(false)}
            />
          </div>
        </div>
      )}

      {/* Click outside to close dropdown */}
      {dropdownOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setDropdownOpen(false)}
        />
      )}
    </>
  );
};

export default WalletConnection;