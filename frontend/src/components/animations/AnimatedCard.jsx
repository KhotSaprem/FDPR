import React from 'react';
import { motion } from 'framer-motion';

const AnimatedCard = ({ 
  children, 
  delay = 0, 
  className = '',
  whileHover = { scale: 1.02 },
  initial = { opacity: 0, y: 20 },
  animate = { opacity: 1, y: 0 },
  transition = { duration: 0.4 }
}) => {
  return (
    <motion.div
      initial={initial}
      animate={animate}
      transition={{ ...transition, delay }}
      whileHover={whileHover}
      className={`bg-white/80 backdrop-blur-sm rounded-lg shadow-md p-6 border border-white/20 ${className}`}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedCard;