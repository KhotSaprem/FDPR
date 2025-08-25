// Transaction Status Component
// Shows step-by-step progress for blockchain transactions

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ethers } from 'ethers';

const TransactionStatus = ({ 
  txHash, 
  steps = [], 
  onComplete,
  onError,
  autoClose = false,
  closeDelay = 5000 
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [status, setStatus] = useState('pending'); // pending, success, error
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState(null);
  const [isVisible, setIsVisible] = useState(true);

  // Default transaction steps
  const defaultSteps = [
    { id: 'initiate', label: 'Initiating Transaction', description: 'Preparing transaction data' },
    { id: 'sign', label: 'Waiting for Signature', description: 'Please confirm in your wallet' },
    { id: 'broadcast', label: 'Broadcasting Transaction', description: 'Sending to blockchain network' },
    { id: 'confirm', label: 'Confirming Transaction', description: 'Waiting for network confirmation' },
    { id: 'complete', label: 'Transaction Complete', description: 'Successfully processed on blockchain' }
  ];

  const transactionSteps = steps.length > 0 ? steps : defaultSteps;

  // Monitor transaction status
  useEffect(() => {
    if (txHash) {
      monitorTransaction(txHash);
    }
  }, [txHash]);

  // Auto close after success
  useEffect(() => {
    if (autoClose && status === 'success') {
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, closeDelay);
      return () => clearTimeout(timer);
    }
  }, [status, autoClose, closeDelay]);

  const monitorTransaction = async (hash) => {
    try {
      if (!window.ethereum) {
        throw new Error('No ethereum provider available');
      }

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      
      // Set to broadcasting step
      setCurrentStep(2);
      setStatus('pending');

      // Wait for transaction receipt
      const txReceipt = await provider.waitForTransaction(hash, 1);
      
      if (txReceipt.status === 1) {
        // Transaction successful
        setCurrentStep(transactionSteps.length - 1);
        setStatus('success');
        setReceipt(txReceipt);
        
        if (onComplete) {
          onComplete(txReceipt);
        }
      } else {
        // Transaction failed
        throw new Error('Transaction failed');
      }
    } catch (err) {
      console.error('Transaction monitoring error:', err);
      setStatus('error');
      setError(err.message);
      
      if (onError) {
        onError(err);
      }
    }
  };

  // Step component
  const Step = ({ step, index, isActive, isCompleted, isError }) => {
    const getStepIcon = () => {
      if (isError && isActive) {
        return (
          <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">✕</span>
          </div>
        );
      }
      
      if (isCompleted) {
        return (
          <motion.div
            className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <span className="text-white text-sm">✓</span>
          </motion.div>
        );
      }
      
      if (isActive) {
        return (
          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
            <motion.div
              className="w-3 h-3 bg-white rounded-full"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
            />
          </div>
        );
      }
      
      return (
        <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center">
          <span className="text-gray-600 text-sm">{index + 1}</span>
        </div>
      );
    };

    const getStepColor = () => {
      if (isError && isActive) return 'text-red-600';
      if (isCompleted) return 'text-green-600';
      if (isActive) return 'text-blue-600';
      return 'text-gray-500';
    };

    return (
      <div className="flex items-start space-x-3">
        {getStepIcon()}
        <div className="flex-1 min-w-0">
          <div className={`font-medium ${getStepColor()}`}>
            {step.label}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            {step.description}
          </div>
        </div>
      </div>
    );
  };

  // Progress bar
  const ProgressBar = () => {
    const progress = status === 'error' ? 0 : 
                    status === 'success' ? 100 : 
                    (currentStep / (transactionSteps.length - 1)) * 100;

    return (
      <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
        <motion.div
          className={`h-2 rounded-full ${
            status === 'error' ? 'bg-red-500' :
            status === 'success' ? 'bg-green-500' : 'bg-blue-500'
          }`}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
    );
  };

  // Transaction details
  const TransactionDetails = () => {
    if (!txHash && !receipt) return null;

    return (
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <div className="text-sm font-medium text-gray-700 mb-2">Transaction Details</div>
        
        {txHash && (
          <div className="mb-2">
            <div className="text-xs text-gray-500">Transaction Hash:</div>
            <div className="text-xs font-mono text-gray-800 break-all">{txHash}</div>
          </div>
        )}
        
        {receipt && (
          <>
            <div className="mb-2">
              <div className="text-xs text-gray-500">Block Number:</div>
              <div className="text-xs text-gray-800">{receipt.blockNumber}</div>
            </div>
            
            <div className="mb-2">
              <div className="text-xs text-gray-500">Gas Used:</div>
              <div className="text-xs text-gray-800">{receipt.gasUsed?.toString()}</div>
            </div>
            
            <div className="mb-2">
              <div className="text-xs text-gray-500">Confirmations:</div>
              <div className="text-xs text-gray-800">{receipt.confirmations || 1}</div>
            </div>
          </>
        )}
        
        {status === 'success' && (
          <div className="mt-2 text-xs text-green-600 font-medium">
            ✅ Transaction confirmed successfully
          </div>
        )}
        
        {status === 'error' && error && (
          <div className="mt-2 text-xs text-red-600 font-medium">
            ❌ {error}
          </div>
        )}
      </div>
    );
  };

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="glass-card max-w-md mx-auto"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: -20 }}
        transition={{ duration: 0.3 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">
            {status === 'success' ? 'Transaction Complete' :
             status === 'error' ? 'Transaction Failed' : 'Processing Transaction'}
          </h3>
          
          <button
            onClick={() => setIsVisible(false)}
            className="text-white/60 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Progress Bar */}
        <ProgressBar />

        {/* Steps */}
        <div className="space-y-4 mb-4">
          {transactionSteps.map((step, index) => (
            <Step
              key={step.id}
              step={step}
              index={index}
              isActive={index === currentStep}
              isCompleted={index < currentStep || status === 'success'}
              isError={status === 'error'}
            />
          ))}
        </div>

        {/* Transaction Details */}
        <TransactionDetails />

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 mt-4">
          {status === 'error' && (
            <button
              onClick={() => {
                setStatus('pending');
                setCurrentStep(0);
                setError(null);
                if (txHash) monitorTransaction(txHash);
              }}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              Retry
            </button>
          )}
          
          {(status === 'success' || status === 'error') && (
            <button
              onClick={() => setIsVisible(false)}
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

// Transaction Status Hook
export const useTransactionStatus = () => {
  const [transactions, setTransactions] = useState([]);

  const addTransaction = (txHash, steps, options = {}) => {
    const newTransaction = {
      id: Date.now(),
      txHash,
      steps,
      status: 'pending',
      createdAt: new Date(),
      ...options
    };

    setTransactions(prev => [...prev, newTransaction]);
    return newTransaction.id;
  };

  const updateTransaction = (id, updates) => {
    setTransactions(prev => 
      prev.map(tx => tx.id === id ? { ...tx, ...updates } : tx)
    );
  };

  const removeTransaction = (id) => {
    setTransactions(prev => prev.filter(tx => tx.id !== id));
  };

  const clearCompleted = () => {
    setTransactions(prev => 
      prev.filter(tx => tx.status !== 'success' && tx.status !== 'error')
    );
  };

  return {
    transactions,
    addTransaction,
    updateTransaction,
    removeTransaction,
    clearCompleted
  };
};

// Transaction Status Manager Component
export const TransactionStatusManager = () => {
  const { transactions, removeTransaction } = useTransactionStatus();

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-4 max-w-sm">
      <AnimatePresence>
        {transactions.map(transaction => (
          <TransactionStatus
            key={transaction.id}
            txHash={transaction.txHash}
            steps={transaction.steps}
            onComplete={() => {
              setTimeout(() => removeTransaction(transaction.id), 5000);
            }}
            onError={() => {
              // Keep error transactions visible for manual dismissal
            }}
            autoClose={true}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

// Simple Transaction Toast
export const TransactionToast = ({ 
  type = 'info', 
  message, 
  txHash,
  onClose,
  duration = 5000 
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        if (onClose) onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return 'bg-green-500 text-white';
      case 'error':
        return 'bg-red-500 text-white';
      case 'warning':
        return 'bg-orange-500 text-white';
      default:
        return 'bg-blue-500 text-white';
    }
  };

  const getTypeIcon = () => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      default: return 'ℹ️';
    }
  };

  if (!isVisible) return null;

  return (
    <motion.div
      className={`${getTypeStyles()} px-4 py-3 rounded-lg shadow-lg flex items-start space-x-3 max-w-sm`}
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 50, scale: 0.9 }}
      transition={{ duration: 0.3 }}
    >
      <span className="text-lg flex-shrink-0">{getTypeIcon()}</span>
      
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium">{message}</div>
        
        {txHash && (
          <div className="mt-1">
            <div className="text-xs opacity-80">Transaction Hash:</div>
            <div className="text-xs font-mono opacity-90 truncate">
              {txHash}
            </div>
          </div>
        )}
      </div>
      
      {onClose && (
        <button
          onClick={() => {
            setIsVisible(false);
            onClose();
          }}
          className="text-white/80 hover:text-white transition-colors flex-shrink-0"
        >
          ✕
        </button>
      )}
    </motion.div>
  );
};

export default TransactionStatus;