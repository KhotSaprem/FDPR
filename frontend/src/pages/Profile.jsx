import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

const Profile = () => {
  const { user } = useAuth();
  const [walletAddress, setWalletAddress] = useState('');
  const [userStats, setUserStats] = useState({
    totalUpdates: 0,
    avgAccuracy: 0,
    totalContributions: 0,
    joinDate: null,
    rank: 'Novice',
    contributionScore: 0,
    privacyScore: 100
  });
  const [userUpdates, setUserUpdates] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkWalletConnection();
  }, []);

  useEffect(() => {
    if (walletAddress) {
      fetchUserData();
    }
  }, [walletAddress]);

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
    setIsLoading(false);
  };

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts.length > 0) {
          setWalletAddress(accounts[0]);
        }
      } catch (error) {
        console.error('Error connecting wallet:', error);
      }
    } else {
      alert('Please install MetaMask to view your profile');
    }
  };

  const fetchUserData = async () => {
    setIsLoading(true);
    try {
      // Try multiple data sources
      let allUpdates = [];
      
      // Try Firebase first
      try {
        const querySnapshot = await getDocs(collection(db, 'modelUpdates'));
        allUpdates = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp
        }));
      } catch (error) {
        console.log('Firebase fetch failed, using localStorage...');
        allUpdates = JSON.parse(localStorage.getItem('modelUpdates') || '[]');
      }
      
      // Filter updates by user (using wallet address or clientId)
      const userUpdates = allUpdates.filter(update => {
        if (walletAddress) {
          return update.submitter === walletAddress || update.walletAddress === walletAddress;
        }
        // Fallback to clientId for demo
        return update.clientId && update.clientId.includes('001');
      });
      
      setUserUpdates(userUpdates);
      
      // Calculate comprehensive stats
      const totalUpdates = userUpdates.length;
      const avgAccuracy = totalUpdates > 0 
        ? userUpdates.reduce((sum, update) => sum + (update.accuracy || 0), 0) / totalUpdates
        : 0;
      
      const contributionScore = Math.min(100, Math.round(avgAccuracy * 100 + totalUpdates * 5));
      const rank = getRank(contributionScore, totalUpdates);
      
      setUserStats({
        totalUpdates,
        avgAccuracy,
        totalContributions: totalUpdates,
        joinDate: totalUpdates > 0 ? new Date(Math.min(...userUpdates.map(u => u.timestamp || Date.now()))) : null,
        rank,
        contributionScore,
        privacyScore: 100 // All updates use differential privacy
      });
      
      // Calculate achievements
      const userAchievements = calculateAchievements(totalUpdates, avgAccuracy, contributionScore);
      setAchievements(userAchievements);
      
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getRank = (score, updates) => {
    if (updates >= 50 && score >= 90) return 'Expert';
    if (updates >= 20 && score >= 80) return 'Advanced';
    if (updates >= 10 && score >= 70) return 'Intermediate';
    if (updates >= 5) return 'Contributor';
    return 'Novice';
  };

  const calculateAchievements = (updates, accuracy, score) => {
    const achievements = [];
    
    if (updates >= 1) achievements.push({ name: 'First Contribution', icon: '🎯', description: 'Submitted your first model update' });
    if (updates >= 10) achievements.push({ name: 'Regular Contributor', icon: '📊', description: 'Submitted 10+ model updates' });
    if (updates >= 50) achievements.push({ name: 'Power User', icon: '⚡', description: 'Submitted 50+ model updates' });
    if (accuracy >= 0.9) achievements.push({ name: 'High Accuracy', icon: '🎯', description: 'Achieved 90%+ average accuracy' });
    if (score >= 90) achievements.push({ name: 'Top Performer', icon: '🏆', description: 'Reached top contribution score' });
    
    return achievements;
  };

  const truncateAddress = (address) => {
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!walletAddress) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="card text-center max-w-md mx-auto p-12">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <span className="text-4xl">👤</span>
          </div>
          <h1 className="text-3xl font-bold gradient-text mb-6">Connect Your Wallet</h1>
          <p className="text-gray-600 mb-8 leading-relaxed">
            Connect your MetaMask wallet to access your personalized federated learning profile, 
            track contributions, and view achievements.
          </p>
          <button
            onClick={connectWallet}
            className="btn-primary w-full text-lg py-4"
          >
            🔗 Connect MetaMask Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Profile Header */}
        <div className="section-header">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center">
                <span className="text-4xl">👤</span>
              </div>
              <div>
                <h1 className="text-4xl font-bold text-black mb-2">Your Profile</h1>
                <p className="text-black/80 text-lg">Wallet: {truncateAddress(walletAddress)}</p>
                {userStats.joinDate && (
                  <p className="text-black/60">
                    Member since {formatDate(userStats.joinDate)}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-black mb-1">{userStats.rank}</div>
              <div className="text-black/80">Current Rank</div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">📊</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">TOTAL</span>
            </div>
            <div className="metric-value">{userStats.totalUpdates}</div>
            <div className="metric-label">Model Updates</div>
          </div>

          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">🎯</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">AVG</span>
            </div>
            <div className="metric-value">{(userStats.avgAccuracy * 100).toFixed(1)}%</div>
            <div className="metric-label">Accuracy</div>
          </div>

          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">⭐</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">SCORE</span>
            </div>
            <div className="metric-value">{userStats.contributionScore}</div>
            <div className="metric-label">Contribution</div>
          </div>

          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">🔒</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">PRIVACY</span>
            </div>
            <div className="metric-value">{userStats.privacyScore}%</div>
            <div className="metric-label">Privacy Score</div>
          </div>
        </div>

        {/* Achievements */}
        {achievements.length > 0 && (
          <div className="card p-8 mb-8">
            <h2 className="text-2xl font-bold gradient-text mb-6">🏆 Achievements</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map((achievement, index) => (
                <div key={index} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
                  <div className="text-3xl">{achievement.icon}</div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{achievement.name}</h3>
                    <p className="text-sm text-gray-600">{achievement.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Updates */}
        <div className="card p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold gradient-text">📊 Your Recent Updates</h2>
            {userUpdates.length > 0 && (
              <button
                onClick={() => window.location.href = '/submit'}
                className="btn-primary"
              >
                🚀 Submit New Update
              </button>
            )}
          </div>
          
          {userUpdates.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <span className="text-3xl">📝</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">No Updates Yet</h3>
              <p className="text-gray-600 mb-8 max-w-md mx-auto">
                Start contributing to the federated learning network by submitting your first model update.
              </p>
              <button
                onClick={() => window.location.href = '/submit'}
                className="btn-primary text-lg px-8 py-4"
              >
                🚀 Submit Your First Update
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {userUpdates.slice(0, 10).map((update, index) => (
                <div key={update.id || index} className="card-hover p-6 bg-gray-50 rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-xl flex items-center justify-center">
                        <span className="text-black font-bold">#{index + 1}</span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          Model {update.modelVersion || 'v1.0.0'}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {formatDate(update.timestamp)}
                        </p>
                      </div>
                    </div>
                    <span className="status-badge status-active">
                      🔒 Privacy Protected
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-lg font-bold gradient-text">
                        {(update.accuracy * 100).toFixed(1)}%
                      </div>
                      <div className="text-xs text-gray-500">Accuracy</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold gradient-text">
                        {update.loss?.toFixed(4) || 'N/A'}
                      </div>
                      <div className="text-xs text-gray-500">Loss</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold gradient-text">
                        {update.epochs || 'N/A'}
                      </div>
                      <div className="text-xs text-gray-500">Epochs</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold gradient-text">
                        {update.contributionScore || Math.round(update.accuracy * 100)}
                      </div>
                      <div className="text-xs text-gray-500">Score</div>
                    </div>
                  </div>
                </div>
              ))}
              
              {userUpdates.length > 10 && (
                <div className="text-center pt-4">
                  <button className="btn-secondary">
                    View All {userUpdates.length} Updates
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;