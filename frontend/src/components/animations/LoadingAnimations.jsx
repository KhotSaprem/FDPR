// Loading Animation Components
// Various loading states and micro-interactions

import { motion } from 'framer-motion';

// Spinning loader
export const SpinningLoader = ({ size = 'md', color = 'blue' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const colorClasses = {
    blue: 'border-blue-600',
    green: 'border-green-600',
    purple: 'border-purple-600',
    orange: 'border-orange-600',
    gray: 'border-gray-600'
  };

  return (
    <motion.div
      className={`${sizeClasses[size]} border-2 ${colorClasses[color]} border-t-transparent rounded-full`}
      animate={{ rotate: 360 }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: "linear"
      }}
    />
  );
};

// Pulsing dots loader
export const PulsingDots = ({ color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-600',
    green: 'bg-green-600',
    purple: 'bg-purple-600',
    orange: 'bg-orange-600',
    gray: 'bg-gray-600'
  };

  const dotVariants = {
    initial: { scale: 0.8, opacity: 0.5 },
    animate: { scale: 1.2, opacity: 1 },
  };

  return (
    <div className="flex space-x-1">
      {[0, 1, 2].map((index) => (
        <motion.div
          key={index}
          className={`w-2 h-2 rounded-full ${colorClasses[color]}`}
          variants={dotVariants}
          initial="initial"
          animate="animate"
          transition={{
            duration: 0.6,
            repeat: Infinity,
            repeatType: "reverse",
            delay: index * 0.2
          }}
        />
      ))}
    </div>
  );
};

// Skeleton loader
export const SkeletonLoader = ({ 
  width = 'full', 
  height = '4', 
  className = '',
  animate = true 
}) => {
  const widthClass = width === 'full' ? 'w-full' : `w-${width}`;
  const heightClass = `h-${height}`;

  return (
    <motion.div
      className={`${widthClass} ${heightClass} bg-gray-300 rounded ${className}`}
      animate={animate ? {
        opacity: [0.5, 1, 0.5],
      } : {}}
      transition={animate ? {
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut"
      } : {}}
    />
  );
};

// Progress bar
export const ProgressBar = ({ 
  progress = 0, 
  color = 'blue', 
  height = '2',
  showPercentage = false,
  animated = true 
}) => {
  const colorClasses = {
    blue: 'bg-blue-600',
    green: 'bg-green-600',
    purple: 'bg-purple-600',
    orange: 'bg-orange-600',
    red: 'bg-red-600'
  };

  const heightClass = `h-${height}`;

  return (
    <div className="w-full">
      <div className={`w-full bg-gray-200 rounded-full ${heightClass}`}>
        <motion.div
          className={`${heightClass} ${colorClasses[color]} rounded-full`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          transition={animated ? { duration: 0.5, ease: "easeOut" } : { duration: 0 }}
        />
      </div>
      {showPercentage && (
        <div className="text-sm text-gray-600 mt-1 text-center">
          {Math.round(progress)}%
        </div>
      )}
    </div>
  );
};

// Floating action button with pulse
export const FloatingButton = ({ 
  children, 
  onClick, 
  color = 'blue',
  size = 'md',
  pulse = true 
}) => {
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-12 h-12',
    lg: 'w-16 h-16'
  };

  const colorClasses = {
    blue: 'bg-blue-600 hover:bg-blue-700',
    green: 'bg-green-600 hover:bg-green-700',
    purple: 'bg-purple-600 hover:bg-purple-700',
    orange: 'bg-orange-600 hover:bg-orange-700',
    red: 'bg-red-600 hover:bg-red-700'
  };

  return (
    <motion.button
      className={`${sizeClasses[size]} ${colorClasses[color]} text-white rounded-full shadow-lg flex items-center justify-center fixed bottom-6 right-6 z-50`}
      onClick={onClick}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      animate={pulse ? {
        boxShadow: [
          "0 0 0 0 rgba(59, 130, 246, 0.7)",
          "0 0 0 10px rgba(59, 130, 246, 0)",
          "0 0 0 0 rgba(59, 130, 246, 0)"
        ]
      } : {}}
      transition={pulse ? {
        duration: 2,
        repeat: Infinity,
        ease: "easeOut"
      } : {}}
    >
      {children}
    </motion.button>
  );
};

// Notification toast
export const NotificationToast = ({ 
  message, 
  type = 'info', 
  onClose,
  duration = 5000 
}) => {
  const typeStyles = {
    success: 'bg-green-500 text-white',
    error: 'bg-red-500 text-white',
    warning: 'bg-orange-500 text-white',
    info: 'bg-blue-500 text-white'
  };

  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  return (
    <motion.div
      className={`${typeStyles[type]} px-4 py-3 rounded-lg shadow-lg flex items-center space-x-3 max-w-sm`}
      initial={{ opacity: 0, y: -50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -50, scale: 0.9 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <span className="text-lg">{icons[type]}</span>
      <span className="flex-1 text-sm font-medium">{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          className="text-white hover:text-gray-200 transition-colors"
        >
          ✕
        </button>
      )}
    </motion.div>
  );
};

// Staggered list animation
export const StaggeredList = ({ children, staggerDelay = 0.1 }) => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: staggerDelay
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" }
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {children.map((child, index) => (
        <motion.div key={index} variants={itemVariants}>
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
};

// Counter animation
export const AnimatedCounter = ({ 
  from = 0, 
  to, 
  duration = 1,
  suffix = '',
  prefix = '' 
}) => {
  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <motion.span
        initial={{ textContent: from }}
        animate={{ textContent: to }}
        transition={{
          duration,
          ease: "easeOut",
          type: "tween"
        }}
        onUpdate={(latest) => {
          // This would need a ref to update the actual text content
          // For now, we'll just show the final value
        }}
      >
        {prefix}{to}{suffix}
      </motion.span>
    </motion.span>
  );
};

export default {
  SpinningLoader,
  PulsingDots,
  SkeletonLoader,
  ProgressBar,
  FloatingButton,
  NotificationToast,
  StaggeredList,
  AnimatedCounter
};