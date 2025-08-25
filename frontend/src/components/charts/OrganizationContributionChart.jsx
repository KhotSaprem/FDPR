// Organization Contribution Chart Component
// Displays contribution metrics for different organizations

import { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer
} from 'recharts';
import ResponsiveChartContainer from './ResponsiveChartContainer';
import { CHART_COLORS, CHART_CONFIG, chartUtils } from './ChartUtils';

const OrganizationContributionChart = ({ 
  updates = [], 
  chartType = 'bar',
  height = 350,
  showLegend = true,
  interactive = true
}) => {
  const [selectedMetric, setSelectedMetric] = useState('contributionCount');
  const [hoveredOrg, setHoveredOrg] = useState(null);

  // Process data for charts
  const organizationData = chartUtils.processOrganizationData(updates);

  // Metric options for interactive mode
  const metricOptions = [
    { key: 'contributionCount', label: 'Contributions', color: CHART_COLORS.primary },
    { key: 'averageAccuracy', label: 'Avg Accuracy', color: CHART_COLORS.secondary },
    { key: 'totalContributionScore', label: 'Total Score', color: CHART_COLORS.purple },
    { key: 'averageLoss', label: 'Avg Loss', color: CHART_COLORS.danger, invert: true }
  ];

  const currentMetric = metricOptions.find(m => m.key === selectedMetric);

  // Custom tooltip for bar chart
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">{data.organizationName}</p>
          <div className="space-y-1 text-sm">
            <p className="text-blue-600">
              Contributions: <span className="font-medium">{data.contributionCount}</span>
            </p>
            <p className="text-green-600">
              Avg Accuracy: <span className="font-medium">{chartUtils.formatPercentage(data.averageAccuracy)}</span>
            </p>
            <p className="text-purple-600">
              Total Score: <span className="font-medium">{data.totalContributionScore}</span>
            </p>
            <p className="text-red-600">
              Avg Loss: <span className="font-medium">{chartUtils.formatNumber(data.averageLoss, 4)}</span>
            </p>
            {data.lastUpdate && (
              <p className="text-gray-500 text-xs mt-2">
                Last Update: {new Date(data.lastUpdate).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom tooltip for pie chart
  const PieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const total = organizationData.reduce((sum, org) => sum + org[selectedMetric], 0);
      const percentage = total > 0 ? (data[selectedMetric] / total * 100).toFixed(1) : 0;
      
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900">{data.organizationName}</p>
          <p className="text-sm text-gray-600">
            {currentMetric.label}: <span className="font-medium">{data[selectedMetric]}</span>
          </p>
          <p className="text-sm text-gray-500">
            {percentage}% of total
          </p>
        </div>
      );
    }
    return null;
  };

  // Handle bar click for drill-down
  const handleBarClick = (data) => {
    if (interactive) {
      console.log('Organization selected:', data.organizationId);
      // Could emit event or call callback for drill-down functionality
    }
  };

  // Render bar chart
  const renderBarChart = () => (
    <BarChart
      data={organizationData}
      margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
    >
      <CartesianGrid {...CHART_CONFIG.grid} />
      <XAxis 
        dataKey="organizationName"
        {...CHART_CONFIG.axis}
        angle={-45}
        textAnchor="end"
        height={80}
        interval={0}
      />
      <YAxis {...CHART_CONFIG.axis} />
      <Tooltip content={<CustomTooltip />} {...CHART_CONFIG.tooltip} />
      {showLegend && <Legend />}
      
      {selectedMetric === 'contributionCount' && (
        <Bar 
          dataKey="contributionCount" 
          fill={CHART_COLORS.primary}
          name="Contributions"
          onClick={handleBarClick}
          cursor="pointer"
        />
      )}
      
      {selectedMetric === 'averageAccuracy' && (
        <Bar 
          dataKey="averageAccuracy" 
          fill={CHART_COLORS.secondary}
          name="Average Accuracy"
          onClick={handleBarClick}
          cursor="pointer"
        />
      )}
      
      {selectedMetric === 'totalContributionScore' && (
        <Bar 
          dataKey="totalContributionScore" 
          fill={CHART_COLORS.purple}
          name="Total Score"
          onClick={handleBarClick}
          cursor="pointer"
        />
      )}
      
      {selectedMetric === 'averageLoss' && (
        <Bar 
          dataKey="averageLoss" 
          fill={CHART_COLORS.danger}
          name="Average Loss"
          onClick={handleBarClick}
          cursor="pointer"
        />
      )}
    </BarChart>
  );

  // Render pie chart
  const renderPieChart = () => {
    const pieData = organizationData.map((org, index) => ({
      ...org,
      fill: Object.values(CHART_COLORS)[index % Object.values(CHART_COLORS).length]
    }));

    return (
      <PieChart margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        <Pie
          data={pieData}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ organizationName, [selectedMetric]: value }) => 
            `${organizationName}: ${value}`
          }
          outerRadius={80}
          fill="#8884d8"
          dataKey={selectedMetric}
          onMouseEnter={(_, index) => setHoveredOrg(index)}
          onMouseLeave={() => setHoveredOrg(null)}
        >
          {pieData.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={entry.fill}
              stroke={hoveredOrg === index ? '#374151' : 'none'}
              strokeWidth={hoveredOrg === index ? 2 : 0}
            />
          ))}
        </Pie>
        <Tooltip content={<PieTooltip />} />
        {showLegend && <Legend />}
      </PieChart>
    );
  };

  // No data state
  if (organizationData.length === 0) {
    return (
      <ResponsiveChartContainer
        title="Organization Contributions"
        subtitle="No contribution data available"
        height={height}
        error="No organizations have submitted updates yet"
      />
    );
  }

  return (
    <ResponsiveChartContainer
      title="Organization Contributions"
      subtitle={`${organizationData.length} organizations contributing to federated learning`}
      height={height}
      className="organization-contribution-chart"
    >
      {/* Interactive Controls */}
      {interactive && (
        <div className="mb-4 flex flex-wrap gap-2">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">Metric:</span>
            <select
              value={selectedMetric}
              onChange={(e) => setSelectedMetric(e.target.value)}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {metricOptions.map(option => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">View:</span>
            <div className="flex border border-gray-300 rounded overflow-hidden">
              <button
                onClick={() => setChartType('bar')}
                className={`px-3 py-1 text-sm ${
                  chartType === 'bar' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                Bar
              </button>
              <button
                onClick={() => setChartType('pie')}
                className={`px-3 py-1 text-sm ${
                  chartType === 'pie' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                Pie
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chart Content */}
      <ResponsiveContainer width="100%" height={height - (interactive ? 100 : 50)}>
        {chartType === 'bar' ? renderBarChart() : renderPieChart()}
      </ResponsiveContainer>

      {/* Summary Stats */}
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-blue-600">
            {organizationData.length}
          </div>
          <div className="text-sm text-blue-800">Organizations</div>
        </div>
        
        <div className="bg-green-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-green-600">
            {organizationData.reduce((sum, org) => sum + org.contributionCount, 0)}
          </div>
          <div className="text-sm text-green-800">Total Updates</div>
        </div>
        
        <div className="bg-purple-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-purple-600">
            {chartUtils.formatPercentage(
              organizationData.reduce((sum, org) => sum + org.averageAccuracy, 0) / organizationData.length
            )}
          </div>
          <div className="text-sm text-purple-800">Avg Accuracy</div>
        </div>
        
        <div className="bg-orange-50 rounded-lg p-3">
          <div className="text-2xl font-bold text-orange-600">
            {organizationData.reduce((sum, org) => sum + org.totalContributionScore, 0)}
          </div>
          <div className="text-sm text-orange-800">Total Score</div>
        </div>
      </div>
    </ResponsiveChartContainer>
  );
};

export default OrganizationContributionChart;