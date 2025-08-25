// Responsive chart container component
// Provides consistent styling and responsive behavior for all charts

import { ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';

const ResponsiveChartContainer = ({ 
  children, 
  height = 300, 
  className = '',
  title,
  subtitle,
  loading = false,
  error = null,
  animate = true
}) => {
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" }
    }
  };

  const LoadingSpinner = () => (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <span className="ml-2 text-gray-600">Loading chart...</span>
    </div>
  );

  const ErrorMessage = ({ message }) => (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <div className="text-red-500 text-lg mb-2">⚠️</div>
        <div className="text-gray-600 text-sm">{message}</div>
      </div>
    </div>
  );

  const ChartContent = () => {
    if (loading) return <LoadingSpinner />;
    if (error) return <ErrorMessage message={error} />;
    
    return (
      <ResponsiveContainer width="100%" height={height}>
        {children}
      </ResponsiveContainer>
    );
  };

  const Container = animate ? motion.div : 'div';
  const containerProps = animate ? {
    variants: containerVariants,
    initial: "hidden",
    animate: "visible"
  } : {};

  return (
    <Container
      className={`bg-white rounded-lg shadow-md p-6 ${className}`}
      {...containerProps}
    >
      {/* Chart Header */}
      {(title || subtitle) && (
        <div className="mb-4">
          {title && (
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-sm text-gray-600">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {/* Chart Content */}
      <div style={{ height: `${height}px` }}>
        <ChartContent />
      </div>
    </Container>
  );
};

export default ResponsiveChartContainer;