// Aggregation Trend Chart Component
// Displays aggregation results trend lines over multiple rounds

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
  ScatterChart,
  Scatter,
  ResponsiveContainer
} from 'recharts';
import ResponsiveChartContainer from './ResponsiveChartContainer';
import { CHART_COLORS, CHART_CONFIG, chartUtils } from './ChartUtils';

const AggregationTrendChart = ({ 
  aggregations = [], 
  chartType = 'line',
  height = 400,
  showControls = true,
  showTrendLine = true
}) => {
  const [selectedChartType, setSelectedChartType] = useState(chartType);
  const [selectedMetrics, setSelectedMetrics] = useState(['averageAccuracy', 'participantCount']);
  const [showQualityScore, setShowQualityScore] = useState(false);

  // Chart type options
  const chartTypeOptions = [
    { value: 'line', label: 'Line Chart' },
    { value: 'area', label: 'Area Chart' },
    { value: 'composed', label: 'Combined Chart' },
    { value: 'scatter', label: 'Scatter Plot' }
  ];

  // Metric options
  const metricOptions = [
    { key: 'averageAccuracy', label: 'Avg Accuracy', color: CHART_COLORS.primary, yAxis: 'left' },
    { key: 'averageLoss', label: 'Avg Loss', color: CHART_COLORS.danger, yAxis: 'left' },
    { key: 'participantCount', label: 'Participants', color: CHART_COLORS.secondary, yAxis: 'right' },
    { key: 'organizationCount', label: 'Organizations', color: CHART_COLORS.purple, yAxis: 'right' },
    { key: 'qualityScore', label: 'Quality Score', color: CHART_COLORS.orange, yAxis: 'left' }
  ];

  // Process aggregation data
  const trendData = chartUtils.processAggregationTrend(aggregations);

  // Calculate trend statistics
  const calculateTrend = (data, metric) => {
    if (data.length < 2) return { slope: 0, direction: 'stable' };
    
    const firstValue = data[0][metric];
    const lastValue = data[data.length - 1][metric];
    const slope = (lastValue - firstValue) / (data.length - 1);
    
    let direction = 'stable';
    if (Math.abs(slope) > 0.001) {
      direction = slope > 0 ? 'improving' : 'declining';
    }
    
    return { slope, direction, change: lastValue - firstValue };
  };

  const accuracyTrend = calculateTrend(trendData, 'averageAccuracy');
  const participantTrend = calculateTrend(trendData, 'participantCount');

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">Round {data.roundNumber}</p>
          <div className="space-y-1 text-sm">
            <p className="text-blue-600">
              Avg Accuracy: <span className="font-medium">
                {chartUtils.formatPercentage(data.averageAccuracy)}
              </span>
            </p>
            <p className="text-red-600">
              Avg Loss: <span className="font-medium">
                {chartUtils.formatNumber(data.averageLoss, 4)}
              </span>
            </p>
            <p className="text-green-600">
              Participants: <span className="font-medium">{data.participantCount}</span>
            </p>
            <p className="text-purple-600">
              Organizations: <span className="font-medium">{data.organizationCount}</span>
            </p>
            {data.qualityScore > 0 && (
              <p className="text-orange-600">
                Quality Score: <span className="font-medium">
                  {chartUtils.formatNumber(data.qualityScore, 2)}
                </span>
              </p>
            )}
            {data.timestamp && (
              <p className="text-gray-500 text-xs mt-2">
                {new Date(data.timestamp).toLocaleDateString()}
              </p>
            )}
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
      data={trendData}
      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="roundNumber" 
        {...CHART_CONFIG.axis}
        type="number"
        domain={['dataMin', 'dataMax']}
      />
      <YAxis yAxisId="left" {...CHART_CONFIG.axis} />
      <YAxis yAxisId="right" orientation="right" {...CHART_CONFIG.axis} />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      <Legend />
      
      {selectedMetrics.includes('averageAccuracy') && (
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="averageAccuracy"
          stroke={CHART_COLORS.primary}
          strokeWidth={3}
          dot={{ fill: CHART_COLORS.primary, strokeWidth: 2, r: 5 }}
          name="Average Accuracy"
        />
      )}
      
      {selectedMetrics.includes('averageLoss') && (
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="averageLoss"
          stroke={CHART_COLORS.danger}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.danger, strokeWidth: 2, r: 4 }}
          name="Average Loss"
        />
      )}
      
      {selectedMetrics.includes('participantCount') && (
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="participantCount"
          stroke={CHART_COLORS.secondary}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.secondary, strokeWidth: 2, r: 4 }}
          name="Participants"
        />
      )}
      
      {selectedMetrics.includes('organizationCount') && (
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="organizationCount"
          stroke={CHART_COLORS.purple}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.purple, strokeWidth: 2, r: 4 }}
          name="Organizations"
        />
      )}
      
      {selectedMetrics.includes('qualityScore') && (
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="qualityScore"
          stroke={CHART_COLORS.orange}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS.orange, strokeWidth: 2, r: 4 }}
          name="Quality Score"
        />
      )}
    </LineChart>
  );

  // Render area chart
  const renderAreaChart = () => (
    <AreaChart
      data={trendData}
      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="roundNumber" 
        {...CHART_CONFIG.axis}
        type="number"
        domain={['dataMin', 'dataMax']}
      />
      <YAxis {...CHART_CONFIG.axis} />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      <Legend />
      
      <Area
        type="monotone"
        dataKey="averageAccuracy"
        stackId="1"
        stroke={CHART_COLORS.primary}
        fill={CHART_COLORS.primary}
        fillOpacity={0.6}
        name="Average Accuracy"
      />
    </AreaChart>
  );

  // Render composed chart
  const renderComposedChart = () => (
    <ComposedChart
      data={trendData}
      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="roundNumber" 
        {...CHART_CONFIG.axis}
        type="number"
        domain={['dataMin', 'dataMax']}
      />
      <YAxis yAxisId="left" {...CHART_CONFIG.axis} />
      <YAxis yAxisId="right" orientation="right" {...CHART_CONFIG.axis} />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      <Legend />
      
      <Bar 
        yAxisId="right"
        dataKey="participantCount" 
        fill={CHART_COLORS.secondary}
        fillOpacity={0.7}
        name="Participants"
      />
      
      <Line
        yAxisId="left"
        type="monotone"
        dataKey="averageAccuracy"
        stroke={CHART_COLORS.primary}
        strokeWidth={3}
        dot={{ fill: CHART_COLORS.primary, strokeWidth: 2, r: 5 }}
        name="Average Accuracy"
      />
    </ComposedChart>
  );

  // Render scatter plot
  const renderScatterChart = () => (
    <ScatterChart
      data={trendData}
      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="participantCount" 
        {...CHART_CONFIG.axis}
        name="Participants"
      />
      <YAxis 
        dataKey="averageAccuracy" 
        {...CHART_CONFIG.axis}
        name="Accuracy"
      />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      
      <Scatter 
        name="Rounds" 
        data={trendData} 
        fill={CHART_COLORS.primary}
      />
    </ScatterChart>
  );

  // Get chart component based on type
  const getChartComponent = () => {
    switch (selectedChartType) {
      case 'area':
        return renderAreaChart();
      case 'composed':
        return renderComposedChart();
      case 'scatter':
        return renderScatterChart();
      default:
        return renderLineChart();
    }
  };

  // No data state
  if (trendData.length === 0) {
    return (
      <ResponsiveChartContainer
        title="Aggregation Trends"
        subtitle="No aggregation data available"
        height={height}
        error="No aggregation results found to display trends"
      />
    );
  }

  return (
    <ResponsiveChartContainer
      title="Aggregation Trends"
      subtitle={`Performance trends across ${trendData.length} rounds`}
      height={height}
      className="aggregation-trend-chart"
    >
      {/* Controls */}
      {showControls && (
        <div className="mb-4 space-y-3">
          {/* Chart Type Selection */}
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

          {/* Metric Selection */}
          {selectedChartType !== 'composed' && selectedChartType !== 'scatter' && (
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

      {/* Trend Analysis */}
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-blue-600">
            {chartUtils.formatPercentage(trendData[trendData.length - 1]?.averageAccuracy || 0)}
          </div>
          <div className="text-sm text-blue-800">Latest Accuracy</div>
          <div className={`text-xs mt-1 ${
            accuracyTrend.direction === 'improving' ? 'text-green-600' :
            accuracyTrend.direction === 'declining' ? 'text-red-600' : 'text-gray-600'
          }`}>
            {accuracyTrend.direction === 'improving' ? '↗️' : 
             accuracyTrend.direction === 'declining' ? '↘️' : '→'} 
            {accuracyTrend.direction}
          </div>
        </div>
        
        <div className="bg-green-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-green-600">
            {trendData[trendData.length - 1]?.participantCount || 0}
          </div>
          <div className="text-sm text-green-800">Latest Participants</div>
          <div className={`text-xs mt-1 ${
            participantTrend.direction === 'improving' ? 'text-green-600' :
            participantTrend.direction === 'declining' ? 'text-red-600' : 'text-gray-600'
          }`}>
            {participantTrend.direction === 'improving' ? '↗️' : 
             participantTrend.direction === 'declining' ? '↘️' : '→'} 
            {participantTrend.direction}
          </div>
        </div>
        
        <div className="bg-purple-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-purple-600">
            {trendData.length}
          </div>
          <div className="text-sm text-purple-800">Total Rounds</div>
        </div>
        
        <div className="bg-orange-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-orange-600">
            {chartUtils.formatNumber(
              trendData.reduce((sum, round) => sum + round.participantCount, 0) / trendData.length, 1
            )}
          </div>
          <div className="text-sm text-orange-800">Avg Participants</div>
        </div>
      </div>
    </ResponsiveChartContainer>
  );
};

export default AggregationTrendChart;