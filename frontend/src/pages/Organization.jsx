import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { updateUtils } from '../lib/thirdweb';

const Organization = () => {
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [orgStats, setOrgStats] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('totalUpdates');

  useEffect(() => {
    fetchOrganizationData();
  }, []);

  const fetchOrganizationData = async () => {
    setIsLoading(true);
    try {
      // Try to fetch from multiple sources
      let allUpdates = [];
      
      // Try blockchain first
      try {
        const blockchainUpdates = await updateUtils.getAllUpdates();
        if (blockchainUpdates.length > 0) {
          allUpdates = blockchainUpdates;
        }
      } catch (error) {
        console.log('Blockchain fetch failed, trying Firebase...');
      }
      
      // Try Firebase if blockchain failed
      if (allUpdates.length === 0) {
        try {
          const querySnapshot = await getDocs(collection(db, 'modelUpdates'));
          allUpdates = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp
          }));
        } catch (error) {
          console.log('Firebase fetch failed, using localStorage...');
        }
      }
      
      // Fallback to localStorage
      if (allUpdates.length === 0) {
        allUpdates = JSON.parse(localStorage.getItem('modelUpdates') || '[]');
      }
      
      // Group updates by organization
      const orgGroups = {};
      allUpdates.forEach(update => {
        const orgId = update.organizationId || update.clientId || 'unknown';
        if (!orgGroups[orgId]) {
          orgGroups[orgId] = {
            id: orgId,
            name: getOrgName(orgId),
            type: getOrgType(orgId),
            updates: [],
            totalUpdates: 0,
            avgAccuracy: 0,
            avgLoss: 0,
            lastUpdate: null,
            contributionScore: 0,
            privacyLevel: 'High'
          };
        }
        orgGroups[orgId].updates.push(update);
      });

      // Calculate stats for each organization
      const orgList = Object.values(orgGroups).map(org => {
        const updates = org.updates;
        const totalUpdates = updates.length;
        const avgAccuracy = totalUpdates > 0 
          ? updates.reduce((sum, u) => sum + (u.accuracy || 0), 0) / totalUpdates 
          : 0;
        const avgLoss = totalUpdates > 0 
          ? updates.reduce((sum, u) => sum + (u.loss || 0), 0) / totalUpdates 
          : 0;
        const lastUpdate = totalUpdates > 0 
          ? Math.max(...updates.map(u => u.timestamp || 0)) 
          : null;
        const contributionScore = Math.min(100, Math.round(avgAccuracy * 100 + totalUpdates * 2));

        return {
          ...org,
          totalUpdates,
          avgAccuracy,
          avgLoss,
          lastUpdate,
          contributionScore
        };
      });

      setOrganizations(orgList);
      
      // Calculate overall stats
      const totalUpdates = orgList.reduce((sum, org) => sum + org.totalUpdates, 0);
      const avgAccuracy = orgList.length > 0 
        ? orgList.reduce((sum, org) => sum + org.avgAccuracy, 0) / orgList.length 
        : 0;
      
      setOrgStats({
        totalOrganizations: orgList.length,
        totalUpdates,
        avgAccuracy,
        activeOrganizations: orgList.filter(org => org.lastUpdate && (Date.now() - org.lastUpdate) < 86400000).length
      });

    } catch (error) {
      console.error('Error fetching organization data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getOrgName = (orgId) => {
    const orgNames = {
      'client_001': 'Global Healthcare Consortium',
      'client_002': 'Advanced Research Institute',
      'client_003': 'Financial Analytics Corp',
      'client_004': 'Smart Manufacturing Ltd',
      'client_005': 'AI Innovation Labs',
      'hospital_001': 'Metropolitan Medical Center',
      'university_002': 'Tech University Research',
      'pharma_003': 'BioTech Pharmaceuticals'
    };
    return orgNames[orgId] || `Organization ${orgId.replace('_', ' ').toUpperCase()}`;
  };

  const getOrgType = (orgId) => {
    if (orgId.includes('hospital')) return 'Healthcare';
    if (orgId.includes('university')) return 'Research';
    if (orgId.includes('pharma')) return 'Pharmaceutical';
    if (orgId.includes('client_001')) return 'Healthcare';
    if (orgId.includes('client_002')) return 'Research';
    if (orgId.includes('client_003')) return 'Financial';
    if (orgId.includes('client_004')) return 'Manufacturing';
    if (orgId.includes('client_005')) return 'Technology';
    return 'Enterprise';
  };

  const getOrgIcon = (type) => {
    const icons = {
      'Healthcare': '🏥',
      'Research': '🔬',
      'Pharmaceutical': '💊',
      'Financial': '💰',
      'Manufacturing': '🏭',
      'Technology': '💻',
      'Enterprise': '🏢'
    };
    return icons[type] || '🏢';
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleDateString();
  };

  const getStatusColor = (lastUpdate) => {
    if (!lastUpdate) return 'bg-gray-100 text-gray-800';
    const daysSince = (Date.now() - lastUpdate) / (1000 * 60 * 60 * 24);
    if (daysSince < 1) return 'bg-green-100 text-green-800';
    if (daysSince < 7) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const getStatusText = (lastUpdate) => {
    if (!lastUpdate) return 'Inactive';
    const daysSince = (Date.now() - lastUpdate) / (1000 * 60 * 60 * 24);
    if (daysSince < 1) return 'Active';
    if (daysSince < 7) return 'Recent';
    return 'Inactive';
  };

  const filteredOrganizations = organizations.filter(org =>
    org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    org.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedOrganizations = [...filteredOrganizations].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'accuracy':
        return b.avgAccuracy - a.avgAccuracy;
      case 'contribution':
        return b.contributionScore - a.contributionScore;
      default:
        return b.totalUpdates - a.totalUpdates;
    }
  });

  if (isLoading) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="card p-8 text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-200 border-t-purple-600 mx-auto mb-4"></div>
          <p className="text-lg text-gray-600">Loading organization data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="section-header">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-black mb-3">
                🏢 Organization Network
              </h1>
              <p className="text-black/80 text-lg">
                Monitor federated learning participants and their contributions
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search organizations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-field w-64 text-black placeholder-black/60"
                />
                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-black/60">🔍</span>
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-field text-black"
              >
                <option value="totalUpdates">Sort by Updates</option>
                <option value="name">Sort by Name</option>
                <option value="accuracy">Sort by Accuracy</option>
                <option value="contribution">Sort by Contribution</option>
              </select>
            </div>
          </div>
        </div>

        {/* Overall Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">🏢</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">TOTAL</span>
            </div>
            <div className="metric-value">{orgStats.totalOrganizations || 0}</div>
            <div className="metric-label">Organizations</div>
          </div>
          
          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">✅</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">ACTIVE</span>
            </div>
            <div className="metric-value">{orgStats.activeOrganizations || 0}</div>
            <div className="metric-label">Active (24h)</div>
          </div>
          
          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">📊</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">TOTAL</span>
            </div>
            <div className="metric-value">{orgStats.totalUpdates || 0}</div>
            <div className="metric-label">Contributions</div>
          </div>
          
          <div className="metric-card card-hover">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-600 rounded-xl flex items-center justify-center">
                <span className="text-black text-xl">🎯</span>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">AVG</span>
            </div>
            <div className="metric-value">{(orgStats.avgAccuracy * 100 || 0).toFixed(1)}%</div>
            <div className="metric-label">Network Accuracy</div>
          </div>
        </div>

        {/* Organizations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {sortedOrganizations.map((org) => (
            <div key={org.id} className="card card-hover p-6 cursor-pointer" onClick={() => setSelectedOrg(org)}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-xl flex items-center justify-center">
                    <span className="text-xl">{getOrgIcon(org.type)}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{org.name}</h3>
                    <p className="text-sm text-gray-500">{org.type}</p>
                  </div>
                </div>
                <span className={`status-badge ${getStatusColor(org.lastUpdate)}`}>
                  {getStatusText(org.lastUpdate)}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-2xl font-bold gradient-text">{org.totalUpdates}</div>
                  <div className="text-xs text-gray-500">Updates</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold gradient-text">{(org.avgAccuracy * 100).toFixed(1)}%</div>
                  <div className="text-xs text-gray-500">Accuracy</div>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-500">Contribution Score:</span>
                  <span className="font-semibold text-purple-600">{org.contributionScore}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <span className="text-xs text-gray-500">Privacy:</span>
                  <span className="text-xs font-medium text-green-600">{org.privacyLevel}</span>
                </div>
              </div>
              
              {org.lastUpdate && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500">
                    Last update: {formatDate(org.lastUpdate)}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>

        {sortedOrganizations.length === 0 && (
          <div className="card p-12 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Organizations Found</h3>
            <p className="text-gray-600">
              {searchTerm ? `No organizations match "${searchTerm}"` : 'No organizations have submitted updates yet'}
            </p>
          </div>
        )}

        {/* Organization Details Modal */}
        {selectedOrg && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-8">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center">
                      <span className="text-2xl">{getOrgIcon(selectedOrg.type)}</span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900">{selectedOrg.name}</h3>
                      <p className="text-gray-600">{selectedOrg.type} Organization</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedOrg(null)}
                    className="btn-secondary p-2 text-gray-400 hover:text-gray-600"
                  >
                    ✕
                  </button>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold gradient-text">{selectedOrg.totalUpdates}</div>
                    <div className="text-sm text-gray-500">Total Updates</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold gradient-text">{(selectedOrg.avgAccuracy * 100).toFixed(1)}%</div>
                    <div className="text-sm text-gray-500">Avg Accuracy</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold gradient-text">{selectedOrg.avgLoss.toFixed(4)}</div>
                    <div className="text-sm text-gray-500">Avg Loss</div>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-xl">
                    <div className="text-2xl font-bold gradient-text">{selectedOrg.contributionScore}</div>
                    <div className="text-sm text-gray-500">Score</div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                    <span className="font-medium text-gray-700">Organization ID:</span>
                    <span className="text-gray-900 font-mono text-sm">{selectedOrg.id}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                    <span className="font-medium text-gray-700">Industry Type:</span>
                    <span className="text-gray-900">{selectedOrg.type}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                    <span className="font-medium text-gray-700">Privacy Level:</span>
                    <span className="status-badge status-active">{selectedOrg.privacyLevel}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                    <span className="font-medium text-gray-700">Status:</span>
                    <span className={`status-badge ${getStatusColor(selectedOrg.lastUpdate)}`}>
                      {getStatusText(selectedOrg.lastUpdate)}
                    </span>
                  </div>
                  {selectedOrg.lastUpdate && (
                    <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                      <span className="font-medium text-gray-700">Last Update:</span>
                      <span className="text-gray-900">{formatDate(selectedOrg.lastUpdate)}</span>
                    </div>
                  )}
                </div>
                
                <div className="mt-6 flex space-x-4">
                  <button className="btn-primary flex-1">
                    📊 View Updates
                  </button>
                  <button className="btn-secondary flex-1">
                    📈 Analytics
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Organization;