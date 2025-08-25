// Timeline Chart Component
// Shows submissions per round over time with interactive features

import { useState } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  AreaChart,
  Area,
  ComposedChart,
  Bar,
  ResponsiveContainer
} from 'recharts';
import ResponsiveChartContainer from './ResponsiveChartContainer';
import { CHART_COLORS, CHART_CONFIG, chartUtils } from './ChartUtils';

const TimelineChart = ({ 
  updates = [], 
  rounds = [],
  timeRange = 30,
  chartType = 'line',
  height = 400,
  showControls = true
}) => {
  const [selectedTimeRange, setSelectedTimeRange] = useState(timeRange);
  const [selectedChartType, setSelectedChartType] = useState(chartType);
  const [selectedMetrics, setSelectedMetrics] = useState(['submissionCount', 'averageAccuracy']);

  // Time range options
  const timeRangeOptions = [
    { value: 7, label: '7 Days' },
    { value: 14, label: '14 Days' },
    { value: 30, label: '30 Days' },
    { value: 60, label: '60 Days' },
    { value: 90, label: '90 Days' }
  ];

  // Chart type options
  const chartTypeOptions = [
    { value: 'line', label: 'Line Chart' },
    { value: 'area', label: 'Area Chart' },
    { value: 'composed', label: 'Combined Chart' }
  ];

  // Metric options
  const metricOptions = [
    { key: 'submissionCount', label: 'Submissions', color: CHART_COLORS.primary },
    { key: 'uniqueOrganizations', label: 'Active Orgs', color: CHART_COLORS.secondary },
    { key: 'averageAccuracy', label: 'Avg Accuracy', color: CHART_COLORS.purple },
    { key: 'activeRounds', label: 'Active Rounds', color: CHART_COLORS.orange }
  ];

  // Process timeline data
  const timelineData = chartUtils.processTimelineData(updates, selectedTimeRange);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">{data.displayDate}</p>
          <div className="space-y-1 text-sm">
            <p className="text-blue-600">
              Submissions: <span className="font-medium">{data.submissionCount}</span>
            </p>
            <p className="text-green-600">
              Active Organizations: <span className="font-medium">{data.uniqueOrganizations}</span>
            </p>
            <p className="text-purple-600">
              Avg Accuracy: <span className="font-medium">
                {chartUtils.formatPercentage(data.averageAccuracy)}
              </span>
            </p>
            <p className="text-orange-600">
              Active Rounds: <span className="font-medium">{data.activeRounds}</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // Handle metric toggle
  const toggleMetric = (metricKey) => {
    setSelectedMetrics(prev => 
      prev.includes(metricKey) 
        ? prev.filter(m => m !== metricKey)
        : [...prev, metricKey]
    );
  };

  // Render line chart
  const renderLineChart = () => (
    <LineChart
      data={timelineData}
      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="displayDate" 
        {...CHART_CONFIG.axis}
        tick={{ fontSize: 11 }}
      />
      <YAxis {...CHART_CONFIG.axis} />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      <Legend />
      
      {selectedMetrics.includes('submissionCount') && (
        <Line
          type="monotone"
          dataKey="submissionCount"
          stroke={CHART_COLORS.primary}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.primary, strokeWidth: 2, r: 4 }}
          name="Submissions"
        />
      )}
      
      {selectedMetrics.includes('uniqueOrganizations') && (
        <Line
          type="monotone"
          dataKey="uniqueOrganizations"
          stroke={CHART_COLORS.secondary}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.secondary, strokeWidth: 2, r: 4 }}
          name="Active Organizations"
        />
      )}
      
      {selectedMetrics.includes('averageAccuracy') && (
        <Line
          type="monotone"
          dataKey="averageAccuracy"
          stroke={CHART_COLORS.purple}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.purple, strokeWidth: 2, r: 4 }}
          name="Average Accuracy"
        />
      )}
      
      {selectedMetrics.includes('activeRounds') && (
        <Line
          type="monotone"
          dataKey="activeRounds"
          stroke={CHART_COLORS.orange}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.orange, strokeWidth: 2, r: 4 }}
          name="Active Rounds"
        />
      )}
    </LineChart>
  );

  // Render area chart
  const renderAreaChart = () => (
    <AreaChart
      data={timelineData}
      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="displayDate" 
        {...CHART_CONFIG.axis}
        tick={{ fontSize: 11 }}
      />
      <YAxis {...CHART_CONFIG.axis} />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      <Legend />
      
      {selectedMetrics.includes('submissionCount') && (
        <Area
          type="monotone"
          dataKey="submissionCount"
          stackId="1"
          stroke={CHART_COLORS.primary}
          fill={CHART_COLORS.primary}
          fillOpacity={0.6}
          name="Submissions"
        />
      )}
      
      {selectedMetrics.includes('uniqueOrganizations') && (
        <Area
          type="monotone"
          dataKey="uniqueOrganizations"
          stackId="2"
          stroke={CHART_COLORS.secondary}
          fill={CHART_COLORS.secondary}
          fillOpacity={0.6}
          name="Active Organizations"
        />
      )}
    </AreaChart>
  );

  // Render composed chart
  const renderComposedChart = () => (
    <ComposedChart
      data={timelineData}
      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="displayDate" 
        {...CHART_CONFIG.axis}
        tick={{ fontSize: 11 }}
      />
      <YAxis {...CHART_CONFIG.axis} />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      <Legend />
      
      <Bar 
        dataKey="submissionCount" 
        fill={CHART_COLORS.primary}
        fillOpacity={0.7}
        name="Submissions"
      />
      
      <Line
        type="monotone"
        dataKey="averageAccuracy"
        stroke={CHART_COLORS.purple}
        strokeWidth={3}
        dot={{ fill: CHART_COLORS.purple, strokeWidth: 2, r: 5 }}
        name="Average Accuracy"
      />
    </ComposedChart>
  );

  // Get chart component based on type
  const getChartComponent = () => {
    switch (selectedChartType) {
      case 'area':
        return renderAreaChart();
      case 'composed':
        return renderComposedChart();
      default:
        return renderLineChart();
    }
  };

  // Calculate summary statistics
  const summaryStats = {
    totalSubmissions: timelineData.reduce((sum, day) => sum + day.submissionCount, 0),
    avgDailySubmissions: timelineData.length > 0 ? 
      timelineData.reduce((sum, day) => sum + day.submissionCount, 0) / timelineData.length : 0,
    peakDay: timelineData.reduce((max, day) => 
      day.submissionCount > max.submissionCount ? day : max, 
      { submissionCount: 0, displayDate: 'N/A' }
    ),
    avgAccuracy: timelineData.length > 0 ?
      timelineData.reduce((sum, day) => sum + day.averageAccuracy, 0) / timelineData.length : 0
  };

  // No data state
  if (timelineData.length === 0) {
    return (
      <ResponsiveChartContainer
        title="Submission Timeline"
        subtitle="No timeline data available"
        height={height}
        error="No submission data found for the selected time range"
      />
    );
  }

  return (
    <ResponsiveChartContainer
      title="Submission Timeline"
      subtitle={`Activity over the last ${selectedTimeRange} days`}
      height={height}
      className="timeline-chart"
    >
      {/* Controls */}
      {showControls && (
        <div className="mb-4 space-y-3">
          {/* Time Range and Chart Type */}
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Time Range:</span>
              <select
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(Number(e.target.value))}
                className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {timeRangeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Chart Type:</span>
              <select
                value={selectedChartType}
                onChange={(e) => setSelectedChartType(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {chartTypeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Metric Selection */}
          {selectedChartType !== 'composed' && (
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Metrics:</span>
              <div className="flex flex-wrap gap-2">
                {metricOptions.map(metric => (
                  <button
                    key={metric.key}
                    onClick={() => toggleMetric(metric.key)}
                    className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                      selectedMetrics.includes(metric.key)
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {metric.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Chart */}
      <ResponsiveContainer width="100%" height={height - (showControls ? 150 : 50)}>
        {getChartComponent()}
      </ResponsiveContainer>

      {/* Summary Statistics */}
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-blue-600">
            {summaryStats.totalSubmissions}
          </div>
          <div className="text-sm text-blue-800">Total Submissions</div>
        </div>
        
        <div className="bg-green-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-green-600">
            {chartUtils.formatNumber(summaryStats.avgDailySubmissions, 1)}
          </div>
          <div className="text-sm text-green-800">Avg Daily</div>
        </div>
        
        <div className="bg-purple-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-purple-600">
            {chartUtils.formatPercentage(summaryStats.avgAccuracy)}
          </div>
          <div className="text-sm text-purple-800">Avg Accuracy</div>
        </div>
        
        <div className="bg-orange-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-orange-600">
            {summaryStats.peakDay.submissionCount}
          </div>
          <div className="text-sm text-orange-800">Peak Day</div>
          <div className="text-xs text-orange-600">{summaryStats.peakDay.displayDate}</div>
        </div>
      </div>
    </ResponsiveChartContainer>
  );
};

export default TimelineChart;