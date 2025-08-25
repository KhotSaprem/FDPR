// Real-time Metrics Dashboard Component
// Displays live update counts, scores, and system health metrics

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, onSnapshot, query, orderBy, limit, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { roundManager } from '../lib/rounds';
import { aggregationBlockchain } from '../lib/aggregationBlockchain';
import { updateUtils, aggregationUtils } from '../lib/thirdweb';
import { chartUtils } from './charts/ChartUtils';

const RealTimeMetrics = ({ 
  refreshInterval = 30000, // 30 seconds
  showAnimations = true,
  compact = false 
}) => {
  const [metrics, setMetrics] = useState({
    totalUpdates: 0,
    recentUpdates: 0,
    activeRounds: 0,
    totalAggregations: 0,
    activeOrganizations: 0,
    networkAccuracy: 0,
    networkHealth: 0,
    pendingAggregations: 0,
    blockchainVerified: 0,
    lastUpdated: new Date()
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [realtimeData, setRealtimeData] = useState({
    updates: [],
    rounds: [],
    aggregations: [],
    organizations: []
  });

  // Animation variants
  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    visible: { 
      opacity: 1, 
      scale: 1, 
      y: 0,
      transition: { duration: 0.3, ease: "easeOut" }
    },
    updated: {
      scale: [1, 1.05, 1],
      transition: { duration: 0.5 }
    }
  };

  const numberVariants = {
    hidden: { opacity: 0, y: -10 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.3 }
    }
  };

  // Fetch initial data
  const fetchInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch data from multiple sources
      const [
        blockchainUpdates,
        blockchainAggregations,
        firebaseRounds,
        firebaseAggregations
      ] = await Promise.all([
        updateUtils.getAllUpdates().catch(() => []),
        aggregationUtils.getAllAggregations().catch(() => []),
        roundManager.getRounds().catch(() => []),
        aggregationBlockchain.getAggregations().catch(() => [])
      ]);

      // Fallback to localStorage if needed
      const localUpdates = JSON.parse(localStorage.getItem('modelUpdates') || '[]');
      const updates = blockchainUpdates.length > 0 ? blockchainUpdates : localUpdates;

      setRealtimeData({
        updates,
        rounds: firebaseRounds,
        aggregations: firebaseAggregations,
        organizations: [] // Will be populated from updates
      });

    } catch (err) {
      console.error('Error fetching initial data:', err);
      setError('Failed to load metrics data');
    } finally {
      setLoading(false);
    }
  }, []);

  // Process real-time metrics
  const processMetrics = useCallback((data) => {
    const processed = chartUtils.processRealTimeMetrics(data);
    
    // Add additional calculations
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const recentUpdates = data.updates.filter(u => 
      new Date(u.timestamp) >= last24Hours
    ).length;

    const activeRounds = data.rounds.filter(r => r.status === 'active').length;
    
    const pendingAggregations = data.rounds.filter(r => 
      r.status === 'aggregating'
    ).length;

    const blockchainVerified = data.aggregations.filter(a => 
      a.blockchainConfirmed
    ).length;

    const uniqueOrgs = new Set(data.updates.map(u => u.organizationId)).size;

    setMetrics({
      totalUpdates: processed.totalUpdates,
      recentUpdates,
      activeRounds,
      totalAggregations: processed.totalAggregations,
      activeOrganizations: uniqueOrgs,
      networkAccuracy: processed.averageAccuracy,
      networkHealth: processed.networkHealth,
      pendingAggregations,
      blockchainVerified,
      lastUpdated: now
    });
  }, []);

  // Set up real-time listeners
  useEffect(() => {
    fetchInitialData();

    // Set up Firebase listeners
    const unsubscribers = [];

    // Listen to model updates
    try {
      const updatesQuery = query(
        collection(db, 'modelUpdates'),
        orderBy('timestamp', 'desc'),
        limit(100)
      );
      
      const unsubUpdates = onSnapshot(updatesQuery, (snapshot) => {
        const updates = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp
        }));
        
        setRealtimeData(prev => ({ ...prev, updates }));
      });
      
      unsubscribers.push(unsubUpdates);
    } catch (err) {
      console.warn('Firebase updates listener failed:', err);
    }

    // Listen to rounds
    try {
      const roundsQuery = query(
        collection(db, 'rounds'),
        orderBy('createdAt', 'desc')
      );
      
      const unsubRounds = onSnapshot(roundsQuery, (snapshot) => {
        const rounds = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          startTime: doc.data().startTime?.toDate?.() || doc.data().startTime,
          endTime: doc.data().endTime?.toDate?.() || doc.data().endTime,
          createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt
        }));
        
        setRealtimeData(prev => ({ ...prev, rounds }));
      });
      
      unsubscribers.push(unsubRounds);
    } catch (err) {
      console.warn('Firebase rounds listener failed:', err);
    }

    // Listen to aggregations
    try {
      const aggregationsQuery = query(
        collection(db, 'aggregations'),
        orderBy('createdAt', 'desc')
      );
      
      const unsubAggregations = onSnapshot(aggregationsQuery, (snapshot) => {
        const aggregations = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          aggregatedAt: doc.data().aggregatedAt?.toDate?.() || doc.data().aggregatedAt,
          createdAt: doc.data().createdAt?.toDate?.() || doc.data().createdAt
        }));
        
        setRealtimeData(prev => ({ ...prev, aggregations }));
      });
      
      unsubscribers.push(unsubAggregations);
    } catch (err) {
      console.warn('Firebase aggregations listener failed:', err);
    }

    // Cleanup listeners
    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [fetchInitialData]);

  // Process metrics when data changes
  useEffect(() => {
    if (realtimeData.updates.length > 0 || realtimeData.rounds.length > 0) {
      processMetrics(realtimeData);
    }
  }, [realtimeData, processMetrics]);

  // Periodic refresh for blockchain data
  useEffect(() => {
    const interval = setInterval(() => {
      fetchInitialData();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [fetchInitialData, refreshInterval]);

  // Metric card component
  const MetricCard = ({ 
    title, 
    value, 
    subtitle, 
    icon, 
    color = 'blue',
    trend = null,
    loading: cardLoading = false 
  }) => {
    const colorClasses = {
      blue: 'bg-blue-50 text-blue-600 border-blue-200',
      green: 'bg-green-50 text-green-600 border-green-200',
      purple: 'bg-purple-50 text-purple-600 border-purple-200',
      orange: 'bg-orange-50 text-orange-600 border-orange-200',
      red: 'bg-red-50 text-red-600 border-red-200',
      gray: 'bg-gray-50 text-gray-600 border-gray-200'
    };

    const Container = showAnimations ? motion.div : 'div';
    const NumberContainer = showAnimations ? motion.div : 'div';

    return (
      <Container
        className={`${colorClasses[color]} rounded-lg p-4 border ${compact ? 'p-3' : 'p-4'}`}
        variants={showAnimations ? cardVariants : {}}
        initial={showAnimations ? "hidden" : false}
        animate={showAnimations ? "visible" : false}
        whileHover={showAnimations ? { scale: 1.02 } : {}}
      >
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              {icon && <span className="text-lg">{icon}</span>}
              <h3 className={`font-medium ${compact ? 'text-sm' : 'text-base'}`}>
                {title}
              </h3>
            </div>
            
            <NumberContainer
              className={`font-bold ${compact ? 'text-xl' : 'text-2xl'} mt-1`}
              variants={showAnimations ? numberVariants : {}}
              key={value} // Re-animate when value changes
            >
              {cardLoading ? (
                <div className="animate-pulse bg-gray-300 h-6 w-16 rounded"></div>
              ) : (
                value
              )}
            </NumberContainer>
            
            {subtitle && (
              <p className={`text-sm opacity-75 ${compact ? 'text-xs' : 'text-sm'}`}>
                {subtitle}
              </p>
            )}
          </div>
          
          {trend && (
            <div className="text-right">
              <div className={`text-sm font-medium ${
                trend.direction === 'up' ? 'text-green-600' :
                trend.direction === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {trend.direction === 'up' ? '↗️' : 
                 trend.direction === 'down' ? '↘️' : '→'}
                {trend.value}
              </div>
            </div>
          )}
        </div>
      </Container>
    );
  };

  // Health indicator component
  const HealthIndicator = ({ health }) => {
    const getHealthColor = (score) => {
      if (score >= 80) return 'green';
      if (score >= 60) return 'orange';
      return 'red';
    };

    const getHealthLabel = (score) => {
      if (score >= 80) return 'Excellent';
      if (score >= 60) return 'Good';
      if (score >= 40) return 'Fair';
      return 'Poor';
    };

    const color = getHealthColor(health);
    const label = getHealthLabel(health);

    return (
      <div className="flex items-center space-x-2">
        <div className={`w-3 h-3 rounded-full ${
          color === 'green' ? 'bg-green-500' :
          color === 'orange' ? 'bg-orange-500' : 'bg-red-500'
        }`}></div>
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm text-gray-500">({health}%)</span>
      </div>
    );
  };

  if (loading && metrics.totalUpdates === 0) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="bg-gray-50 rounded-lg p-4 animate-pulse">
            <div className="h-4 bg-gray-300 rounded mb-2"></div>
            <div className="h-8 bg-gray-300 rounded mb-1"></div>
            <div className="h-3 bg-gray-300 rounded w-2/3"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <span className="text-red-500 mr-2">⚠️</span>
            <span className="text-red-800">{error}</span>
          </div>
        </div>
      )}

      {/* Main Metrics Grid */}
      <div className={`grid gap-4 ${
        compact 
          ? 'grid-cols-2 md:grid-cols-4 lg:grid-cols-6' 
          : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
      }`}>
        <MetricCard
          title="Total Updates"
          value={metrics.totalUpdates.toLocaleString()}
          subtitle="All time submissions"
          icon="📊"
          color="blue"
        />
        
        <MetricCard
          title="Recent Updates"
          value={metrics.recentUpdates}
          subtitle="Last 24 hours"
          icon="🔄"
          color="green"
        />
        
        <MetricCard
          title="Active Rounds"
          value={metrics.activeRounds}
          subtitle="Currently accepting updates"
          icon="🎯"
          color="purple"
        />
        
        <MetricCard
          title="Network Accuracy"
          value={chartUtils.formatPercentage(metrics.networkAccuracy)}
          subtitle="Average across all updates"
          icon="🎯"
          color="orange"
        />
        
        <MetricCard
          title="Active Organizations"
          value={metrics.activeOrganizations}
          subtitle="Contributing participants"
          icon="🏢"
          color="blue"
        />
        
        <MetricCard
          title="Total Aggregations"
          value={metrics.totalAggregations}
          subtitle="Completed rounds"
          icon="⚡"
          color="green"
        />
        
        <MetricCard
          title="Blockchain Verified"
          value={metrics.blockchainVerified}
          subtitle="On-chain confirmations"
          icon="⛓️"
          color="purple"
        />
        
        <MetricCard
          title="Pending Aggregations"
          value={metrics.pendingAggregations}
          subtitle="Processing rounds"
          icon="⏳"
          color="orange"
        />
      </div>

      {/* Network Health */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Network Health</h3>
          <HealthIndicator health={metrics.networkHealth} />
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2">
          <motion.div
            className={`h-2 rounded-full ${
              metrics.networkHealth >= 80 ? 'bg-green-500' :
              metrics.networkHealth >= 60 ? 'bg-orange-500' : 'bg-red-500'
            }`}
            initial={{ width: 0 }}
            animate={{ width: `${metrics.networkHealth}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        
        <div className="mt-2 text-sm text-gray-600">
          Last updated: {metrics.lastUpdated.toLocaleTimeString()}
        </div>
      </div>

      {/* Live Activity Feed */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Live Activity</h3>
        
        <div className="space-y-2 max-h-40 overflow-y-auto">
          <AnimatePresence>
            {realtimeData.updates.slice(0, 5).map((update, index) => (
              <motion.div
                key={update.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm">
                    {chartUtils.getOrganizationName(update.organizationId)} submitted update
                  </span>
                </div>
                <span className="text-xs text-gray-500">
                  {new Date(update.timestamp).toLocaleTimeString()}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {realtimeData.updates.length === 0 && (
            <div className="text-center text-gray-500 py-4">
              No recent activity
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RealTimeMetrics;