import React from 'react';
import { motion } from 'framer-motion';

export const FuturisticCard = ({ 
  children, 
  className = '',
  glowColor = 'blue',
  ...props 
}) => {
  const glowColors = {
    blue: 'shadow-blue-500/20 border-blue-500/30',
    purple: 'shadow-purple-500/20 border-purple-500/30',
    green: 'shadow-green-500/20 border-green-500/30',
    red: 'shadow-red-500/20 border-red-500/30'
  };

  return (
    <motion.div
      className={`
        bg-gradient-to-br from-white/10 to-white/5 
        backdrop-blur-md rounded-xl border 
        ${glowColors[glowColor]} 
        shadow-2xl hover:shadow-3xl 
        transition-all duration-300
        ${className}
      `}
      whileHover={{ scale: 1.02 }}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export const FuturisticButton = ({ 
  children, 
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
  onClick,
  ...props 
}) => {
  const variants = {
    primary: `
      bg-gradient-to-r from-blue-600 to-purple-600 
      hover:from-blue-700 hover:to-purple-700
      text-white shadow-lg hover:shadow-xl
      border border-blue-500/30
    `,
    secondary: `
      bg-gradient-to-r from-gray-600 to-gray-700 
      hover:from-gray-700 hover:to-gray-800
      text-white shadow-lg hover:shadow-xl
      border border-gray-500/30
    `,
    outline: `
      bg-transparent border-2 border-blue-500/50 
      hover:bg-blue-500/10 text-blue-600 
      hover:border-blue-500
    `,
    ghost: `
      bg-transparent hover:bg-white/10 
      text-gray-700 hover:text-gray-900
    `
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  return (
    <motion.button
      className={`
        ${variants[variant]}
        ${sizes[size]}
        rounded-lg font-medium transition-all duration-200
        disabled:opacity-50 disabled:cursor-not-allowed
        focus:outline-none focus:ring-2 focus:ring-blue-500/50
        ${className}
      `}
      whileHover={disabled ? {} : { scale: 1.05 }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </motion.button>
  );
};

export const FuturisticInput = ({ 
  className = '',
  glowColor = 'blue',
  ...props 
}) => {
  const glowColors = {
    blue: 'focus:border-blue-500 focus:ring-blue-500/20',
    purple: 'focus:border-purple-500 focus:ring-purple-500/20',
    green: 'focus:border-green-500 focus:ring-green-500/20'
  };

  return (
    <input
      className={`
        bg-white/10 backdrop-blur-sm border border-white/20 
        rounded-lg px-4 py-2 text-gray-900 placeholder-gray-500
        ${glowColors[glowColor]}
        focus:outline-none focus:ring-2 transition-all duration-200
        ${className}
      `}
      {...props}
    />
  );
};

export const FuturisticSelect = ({ 
  children,
  className = '',
  glowColor = 'blue',
  ...props 
}) => {
  const glowColors = {
    blue: 'focus:border-blue-500 focus:ring-blue-500/20',
    purple: 'focus:border-purple-500 focus:ring-purple-500/20',
    green: 'focus:border-green-500 focus:ring-green-500/20'
  };

  return (
    <select
      className={`
        bg-white/10 backdrop-blur-sm border border-white/20 
        rounded-lg px-4 py-2 text-gray-900
        ${glowColors[glowColor]}
        focus:outline-none focus:ring-2 transition-all duration-200
        ${className}
      `}
      {...props}
    >
      {children}
    </select>
  );
};

export const GlowingOrb = ({ 
  size = 'md',
  color = 'blue',
  intensity = 'medium',
  className = ''
}) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  const colors = {
    blue: 'bg-blue-500',
    purple: 'bg-purple-500',
    green: 'bg-green-500',
    red: 'bg-red-500',
    yellow: 'bg-yellow-500'
  };

  const intensities = {
    low: 'shadow-lg',
    medium: 'shadow-xl',
    high: 'shadow-2xl'
  };

  return (
    <motion.div
      className={`
        ${sizes[size]} ${colors[color]} 
        rounded-full ${intensities[intensity]}
        ${className}
      `}
      animate={{
        scale: [1, 1.2, 1],
        opacity: [0.7, 1, 0.7]
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut"
      }}
      style={{
        boxShadow: `0 0 20px ${color === 'blue' ? '#3B82F6' : 
                              color === 'purple' ? '#8B5CF6' : 
                              color === 'green' ? '#10B981' : 
                              color === 'red' ? '#EF4444' : '#F59E0B'}`
      }}
    />
  );
};

export const NeonText = ({ 
  children, 
  color = 'blue',
  className = '',
  ...props 
}) => {
  const colors = {
    blue: 'text-blue-400',
    purple: 'text-purple-400',
    green: 'text-green-400',
    red: 'text-red-400',
    yellow: 'text-yellow-400'
  };

  return (
    <span
      className={`
        ${colors[color]} font-bold
        ${className}
      `}
      style={{
        textShadow: `0 0 10px ${color === 'blue' ? '#3B82F6' : 
                                color === 'purple' ? '#8B5CF6' : 
                                color === 'green' ? '#10B981' : 
                                color === 'red' ? '#EF4444' : '#F59E0B'}`
      }}
      {...props}
    >
      {children}
    </span>
  );
};