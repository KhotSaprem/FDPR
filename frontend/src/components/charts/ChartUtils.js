// Chart utility functions and common configurations
// Provides reusable chart configurations and data processing utilities

import { format, parseISO, subDays, startOfDay } from 'date-fns';

// Common chart colors and themes
export const CHART_COLORS = {
  primary: '#3B82F6',
  secondary: '#10B981', 
  accent: '#F59E0B',
  danger: '#EF4444',
  purple: '#8B5CF6',
  pink: '#EC4899',
  indigo: '#6366F1',
  teal: '#14B8A6',
  orange: '#F97316',
  gray: '#6B7280'
};

export const CHART_GRADIENTS = {
  blue: ['#3B82F6', '#1D4ED8'],
  green: ['#10B981', '#047857'],
  purple: ['#8B5CF6', '#7C3AED'],
  orange: ['#F59E0B', '#D97706'],
  pink: ['#EC4899', '#DB2777']
};

// Common chart configurations
export const CHART_CONFIG = {
  responsive: {
    width: '100%',
    height: 300
  },
  
  tooltip: {
    contentStyle: {
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      border: '1px solid #E5E7EB',
      borderRadius: '8px',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      fontSize: '14px'
    },
    cursor: {
      stroke: '#E5E7EB',
      strokeWidth: 1
    }
  },

  grid: {
    strokeDasharray: '3 3',
    stroke: '#E5E7EB'
  },

  axis: {
    tick: {
      fontSize: 12,
      fill: '#6B7280'
    },
    axisLine: {
      stroke: '#E5E7EB'
    },
    tickLine: {
      stroke: '#E5E7EB'
    }
  }
};

// Data processing utilities
export const chartUtils = {
  /**
   * Process organization contribution data for charts
   * @param {Array} updates - Array of updates
   * @returns {Array} Processed data for organization charts
   */
  processOrganizationData(updates) {
    const orgStats = {};
    
    updates.forEach(update => {
      const orgId = update.organizationId || 'Unknown';
      
      if (!orgStats[orgId]) {
        orgStats[orgId] = {
          organizationId: orgId,
          organizationName: this.getOrganizationName(orgId),
          contributionCount: 0,
          totalAccuracy: 0,
          totalLoss: 0,
          totalContributionScore: 0,
          averageAccuracy: 0,
          averageLoss: 0,
          lastUpdate: null
        };
      }
      
      orgStats[orgId].contributionCount++;
      orgStats[orgId].totalAccuracy += update.accuracy || 0;
      orgStats[orgId].totalLoss += update.loss || 0;
      orgStats[orgId].totalContributionScore += update.contributionScore || 0;
      
      const updateTime = new Date(update.timestamp);
      if (!orgStats[orgId].lastUpdate || updateTime > orgStats[orgId].lastUpdate) {
        orgStats[orgId].lastUpdate = updateTime;
      }
    });
    
    // Calculate averages
    Object.values(orgStats).forEach(org => {
      if (org.contributionCount > 0) {
        org.averageAccuracy = org.totalAccuracy / org.contributionCount;
        org.averageLoss = org.totalLoss / org.contributionCount;
      }
    });
    
    return Object.values(orgStats).sort((a, b) => b.contributionCount - a.contributionCount);
  },

  /**
   * Process timeline data for submission charts
   * @param {Array} updates - Array of updates
   * @param {number} days - Number of days to include
   * @returns {Array} Timeline data
   */
  processTimelineData(updates, days = 30) {
    const endDate = new Date();
    const startDate = subDays(endDate, days);
    
    // Create date buckets
    const dateBuckets = {};
    for (let i = 0; i <= days; i++) {
      const date = subDays(endDate, i);
      const dateKey = format(startOfDay(date), 'yyyy-MM-dd');
      dateBuckets[dateKey] = {
        date: dateKey,
        displayDate: format(date, 'MMM dd'),
        submissionCount: 0,
        uniqueOrganizations: new Set(),
        averageAccuracy: 0,
        totalAccuracy: 0,
        roundNumbers: new Set()
      };
    }
    
    // Process updates
    updates.forEach(update => {
      const updateDate = new Date(update.timestamp);
      if (updateDate >= startDate && updateDate <= endDate) {
        const dateKey = format(startOfDay(updateDate), 'yyyy-MM-dd');
        
        if (dateBuckets[dateKey]) {
          dateBuckets[dateKey].submissionCount++;
          dateBuckets[dateKey].uniqueOrganizations.add(update.organizationId || 'Unknown');
          dateBuckets[dateKey].totalAccuracy += update.accuracy || 0;
          dateBuckets[dateKey].roundNumbers.add(update.roundNumber || 1);
        }
      }
    });
    
    // Calculate averages and convert sets to counts
    const timelineData = Object.values(dateBuckets).map(bucket => ({
      ...bucket,
      uniqueOrganizations: bucket.uniqueOrganizations.size,
      averageAccuracy: bucket.submissionCount > 0 ? bucket.totalAccuracy / bucket.submissionCount : 0,
      activeRounds: bucket.roundNumbers.size
    }));
    
    return timelineData.sort((a, b) => new Date(a.date) - new Date(b.date));
  },

  /**
   * Process aggregation trend data
   * @param {Array} aggregations - Array of aggregations
   * @returns {Array} Trend data
   */
  processAggregationTrend(aggregations) {
    return aggregations
      .map(agg => ({
        roundNumber: agg.roundNumber,
        averageAccuracy: agg.averageAccuracy,
        averageLoss: agg.averageLoss,
        participantCount: agg.participantCount,
        timestamp: agg.aggregatedAt || agg.timestamp,
        qualityScore: agg.qualityMetrics?.confidenceScore || 0,
        organizationCount: agg.participatingOrgs?.length || 0
      }))
      .sort((a, b) => a.roundNumber - b.roundNumber);
  },

  /**
   * Process real-time metrics data
   * @param {Object} data - Raw metrics data
   * @returns {Object} Processed metrics
   */
  processRealTimeMetrics(data) {
    const {
      updates = [],
      aggregations = [],
      rounds = [],
      organizations = []
    } = data;

    const now = new Date();
    const last24Hours = subDays(now, 1);
    const last7Days = subDays(now, 7);

    // Recent activity
    const recentUpdates = updates.filter(u => new Date(u.timestamp) >= last24Hours);
    const recentAggregations = aggregations.filter(a => new Date(a.aggregatedAt || a.timestamp) >= last7Days);
    
    // Active rounds
    const activeRounds = rounds.filter(r => r.status === 'active');
    
    // Organization activity
    const activeOrgs = new Set(recentUpdates.map(u => u.organizationId)).size;
    
    return {
      totalUpdates: updates.length,
      recentUpdates: recentUpdates.length,
      totalAggregations: aggregations.length,
      recentAggregations: recentAggregations.length,
      activeRounds: activeRounds.length,
      totalRounds: rounds.length,
      activeOrganizations: activeOrgs,
      totalOrganizations: organizations.length,
      averageAccuracy: updates.length > 0 ? 
        updates.reduce((sum, u) => sum + (u.accuracy || 0), 0) / updates.length : 0,
      networkHealth: this.calculateNetworkHealth(updates, aggregations, rounds)
    };
  },

  /**
   * Calculate network health score
   * @param {Array} updates - Updates array
   * @param {Array} aggregations - Aggregations array  
   * @param {Array} rounds - Rounds array
   * @returns {number} Health score (0-100)
   */
  calculateNetworkHealth(updates, aggregations, rounds) {
    const factors = {
      activityLevel: 0,
      accuracyTrend: 0,
      participationBalance: 0,
      systemReliability: 0
    };

    // Activity level (0-25 points)
    const recentUpdates = updates.filter(u => 
      new Date(u.timestamp) >= subDays(new Date(), 7)
    ).length;
    factors.activityLevel = Math.min(25, recentUpdates * 2);

    // Accuracy trend (0-25 points)
    if (aggregations.length >= 2) {
      const recent = aggregations.slice(-3);
      const avgAccuracy = recent.reduce((sum, a) => sum + a.averageAccuracy, 0) / recent.length;
      factors.accuracyTrend = avgAccuracy * 25;
    }

    // Participation balance (0-25 points)
    const orgCounts = {};
    updates.forEach(u => {
      orgCounts[u.organizationId] = (orgCounts[u.organizationId] || 0) + 1;
    });
    const orgValues = Object.values(orgCounts);
    if (orgValues.length > 1) {
      const mean = orgValues.reduce((sum, v) => sum + v, 0) / orgValues.length;
      const variance = orgValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / orgValues.length;
      const balance = Math.max(0, 1 - (variance / (mean * mean)));
      factors.participationBalance = balance * 25;
    }

    // System reliability (0-25 points)
    const completedRounds = rounds.filter(r => r.status === 'completed').length;
    const totalRounds = rounds.length;
    if (totalRounds > 0) {
      factors.systemReliability = (completedRounds / totalRounds) * 25;
    }

    return Math.round(Object.values(factors).reduce((sum, f) => sum + f, 0));
  },

  /**
   * Get organization name from ID
   * @param {string} orgId - Organization ID
   * @returns {string} Organization name
   */
  getOrganizationName(orgId) {
    const orgNames = {
      'hospital_001': 'City General Hospital',
      'university_002': 'Tech University Research Lab',
      'pharma_003': 'Global Pharma Corp',
      'client_001': 'Healthcare Consortium',
      'client_002': 'Research Institute',
      'client_003': 'Financial Services',
      'client_004': 'Manufacturing Corp',
      'client_005': 'Tech Startup'
    };
    
    return orgNames[orgId] || `Organization ${orgId}`;
  },

  /**
   * Format number for display
   * @param {number} value - Number to format
   * @param {number} decimals - Number of decimal places
   * @returns {string} Formatted number
   */
  formatNumber(value, decimals = 2) {
    if (value === null || value === undefined) return 'N/A';
    return parseFloat(value).toFixed(decimals);
  },

  /**
   * Format percentage for display
   * @param {number} value - Value to format as percentage
   * @param {number} decimals - Number of decimal places
   * @returns {string} Formatted percentage
   */
  formatPercentage(value, decimals = 1) {
    if (value === null || value === undefined) return 'N/A';
    return `${(value * 100).toFixed(decimals)}%`;
  },

  /**
   * Get color for value based on thresholds
   * @param {number} value - Value to evaluate
   * @param {Object} thresholds - Threshold configuration
   * @returns {string} Color code
   */
  getColorForValue(value, thresholds = { good: 0.8, warning: 0.6 }) {
    if (value >= thresholds.good) return CHART_COLORS.secondary;
    if (value >= thresholds.warning) return CHART_COLORS.accent;
    return CHART_COLORS.danger;
  },

  /**
   * Generate chart data for pie/donut charts
   * @param {Object} data - Data object with key-value pairs
   * @param {Array} colors - Array of colors to use
   * @returns {Array} Pie chart data
   */
  generatePieChartData(data, colors = Object.values(CHART_COLORS)) {
    return Object.entries(data).map(([name, value], index) => ({
      name,
      value,
      fill: colors[index % colors.length]
    }));
  }
};

export default chartUtils;