// Comprehensive Error Handler
// Provides user-friendly error messages and recovery mechanisms

export class ErrorHandler {
    /**
     * Handle ML-related errors
     */
    static handleMLError(error, context = 'ML Operation') {
        console.error(`ML Error in ${context}:`, error);

        if (error.message.includes('tensor')) {
            return {
                userMessage: 'Model training failed due to data format issues. Please check your input data format and try again.',
                technicalMessage: error.message,
                recoveryActions: [
                    'Verify your data is in the correct format (arrays of numbers)',
                    'Check that input and output dimensions match your model',
                    'Ensure data is properly normalized'
                ]
            };
        }

        if (error.message.includes('memory') || error.message.includes('OOM')) {
            return {
                userMessage: 'Insufficient memory for model training. Try reducing the model size or batch size.',
                technicalMessage: error.message,
                recoveryActions: [
                    'Reduce batch size (try 16 or 8 instead of 32)',
                    'Use a smaller model architecture',
                    'Close other browser tabs to free memory',
                    'Try training with fewer epochs'
                ]
            };
        }

        if (error.message.includes('shape') || error.message.includes('dimension')) {
            return {
                userMessage: 'Model architecture mismatch. The data dimensions do not match the model requirements.',
                technicalMessage: error.message,
                recoveryActions: [
                    'Check that input data matches the expected input size',
                    'Verify output data format matches model output',
                    'Ensure all data samples have consistent dimensions'
                ]
            };
        }

        return {
            userMessage: `Model operation failed: ${error.message}`,
            technicalMessage: error.message,
            recoveryActions: [
                'Check the browser console for detailed error information',
                'Try refreshing the page and starting over',
                'Verify your data format and model configuration'
            ]
        };
    }

    /**
     * Handle blockchain-related errors
     */
    static handleBlockchainError(error, operation = 'Blockchain Operation') {
        console.error(`Blockchain Error in ${operation}:`, error);

        if (error.code === 'INSUFFICIENT_FUNDS' || error.message.includes('insufficient funds')) {
            return {
                userMessage: 'Insufficient funds for transaction. Please add ETH to your wallet.',
                technicalMessage: error.message,
                recoveryActions: [
                    'Add ETH to your MetaMask wallet',
                    'Get test ETH from Sepolia faucet if using testnet',
                    'Check your wallet balance',
                    'Try the transaction again after adding funds'
                ]
            };
        }

        if (error.code === 'USER_REJECTED' || error.message.includes('user rejected')) {
            return {
                userMessage: 'Transaction was rejected. Please approve the transaction to continue.',
                technicalMessage: error.message,
                recoveryActions: [
                    'Click "Confirm" when MetaMask prompts for transaction approval',
                    'Check that you have sufficient gas fees',
                    'Try the operation again'
                ]
            };
        }

        if (error.code === 'NETWORK_ERROR' || error.message.includes('network')) {
            return {
                userMessage: 'Network connection failed. Please check your internet connection and try again.',
                technicalMessage: error.message,
                recoveryActions: [
                    'Check your internet connection',
                    'Verify you are connected to the correct network (Sepolia)',
                    'Try refreshing the page',
                    'Check if MetaMask is connected'
                ]
            };
        }

        if (error.message.includes('execution reverted')) {
            const reason = error.reason || 'Unknown contract error';
            return {
                userMessage: `Smart contract execution failed: ${reason}`,
                technicalMessage: error.message,
                recoveryActions: [
                    'Check that you meet all requirements for this operation',
                    'Verify you are registered as an organization if required',
                    'Ensure the round is in the correct state',
                    'Try the operation again with different parameters'
                ]
            };
        }

        return {
            userMessage: `Blockchain operation failed: ${error.message}`,
            technicalMessage: error.message,
            recoveryActions: [
                'Check that MetaMask is connected and unlocked',
                'Verify you are on the correct network (Sepolia)',
                'Try refreshing the page and reconnecting',
                'Check the browser console for more details'
            ]
        };
    }

    /**
     * Handle aggregation-related errors
     */
    static handleAggregationError(error, roundId = null) {
        console.error(`Aggregation Error${roundId ? ` for round ${roundId}` : ''}:`, error);

        if (error.message.includes('insufficient participants')) {
            return {
                userMessage: 'Not enough participants for aggregation. Waiting for more submissions.',
                technicalMessage: error.message,
                recoveryActions: [
                    'Wait for more organizations to submit model updates',
                    'Check the minimum participant requirement',
                    'Verify the aggregation threshold settings'
                ]
            };
        }

        return {
            userMessage: `Aggregation failed: ${error.message}`,
            technicalMessage: error.message,
            recoveryActions: [
                'Check the browser console for detailed error information',
                'Try the operation again',
                'Verify all requirements are met'
            ]
        };
    }

    /**
     * Display error to user with recovery options
     */
    static displayError(error, context, onRetry = null) {
        let errorInfo;

        if (context.includes('ML') || context.includes('model')) {
            errorInfo = this.handleMLError(error, context);
        } else if (context.includes('blockchain') || context.includes('contract')) {
            errorInfo = this.handleBlockchainError(error, context);
        } else if (context.includes('aggregation')) {
            errorInfo = this.handleAggregationError(error);
        } else {
            errorInfo = {
                userMessage: error.message,
                technicalMessage: error.message,
                recoveryActions: ['Try the operation again', 'Check the browser console for more details']
            };
        }

        // Create error display element
        const errorDiv = document.createElement('div');
        errorDiv.className = 'fixed top-4 right-4 max-w-md bg-red-50 border border-red-200 rounded-lg p-4 shadow-lg z-50';
        errorDiv.innerHTML = `
      <div class="flex items-start">
        <div class="flex-shrink-0">
          <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
          </svg>
        </div>
        <div class="ml-3 flex-1">
          <h3 class="text-sm font-medium text-red-800">Error in ${context}</h3>
          <p class="mt-1 text-sm text-red-700">${errorInfo.userMessage}</p>
          <div class="mt-2">
            <details class="text-xs text-red-600">
              <summary class="cursor-pointer">Recovery Actions</summary>
              <ul class="mt-1 list-disc list-inside">
                ${errorInfo.recoveryActions.map(action => `<li>${action}</li>`).join('')}
              </ul>
            </details>
          </div>
          <div class="mt-3 flex space-x-2">
            <button onclick="this.parentElement.parentElement.parentElement.parentElement.remove()" 
                    class="text-xs bg-red-100 hover:bg-red-200 text-red-800 px-2 py-1 rounded">
              Dismiss
            </button>
            ${onRetry ? `<button onclick="(${onRetry.toString()})()" 
                                class="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded">
              Retry
            </button>` : ''}
          </div>
        </div>
      </div>
    `;

        document.body.appendChild(errorDiv);

        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 10000);

        return errorInfo;
    }

    /**
     * Log error for debugging
     */
    static logError(error, context, additionalInfo = {}) {
        const errorLog = {
            timestamp: new Date().toISOString(),
            context,
            error: {
                message: error.message,
                stack: error.stack,
                name: error.name
            },
            additionalInfo,
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        console.error('Error Log:', errorLog);

        // In production, you might want to send this to a logging service
        // this.sendToLoggingService(errorLog);
    }

    /**
     * Create user-friendly error message component
     */
    static createErrorComponent(error, context, onRetry = null) {
        const errorInfo = context.includes('ML') ? this.handleMLError(error, context) :
            context.includes('blockchain') ? this.handleBlockchainError(error, context) :
            this.handleAggregationError(error);

        return {
            type: 'error',
            title: `Error in ${context}`,
            message: errorInfo.userMessage,
            technicalMessage: errorInfo.technicalMessage,
            recoveryActions: errorInfo.recoveryActions,
            onRetry
        };
    }
}

// Utility functions for common error scenarios
const errorUtils = {
    /**
     * Check if error is recoverable
     */
    isRecoverable(error) {
        const recoverableErrors = [
            'USER_REJECTED',
            'NETWORK_ERROR',
            'insufficient participants',
            'gas',
            'nonce'
        ];

        return recoverableErrors.some(recoverable =>
            error.code === recoverable || error.message.includes(recoverable)
        );
    },

    /**
     * Get error severity level
     */
    getSeverity(error) {
        if (error.code === 'USER_REJECTED') return 'info';
        if (error.message.includes('insufficient participants')) return 'warning';
        if (error.message.includes('memory') || error.message.includes('OOM')) return 'critical';
        return 'error';
    },

    /**
     * Format error for display
     */
    formatError(error) {
        if (typeof error === 'string') {
            return {
                message: error,
                code: 'UNKNOWN'
            };
        }

        return {
            message: error.message || 'Unknown error occurred',
            code: error.code || 'UNKNOWN',
            stack: error.stack
        };
    }
};

export default ErrorHandler;