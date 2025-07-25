// ===================================
// Error Handler - Comprehensive Error Management
// ===================================

/**
 * ErrorHandler - Centralized error management with logging, user feedback, and recovery
 */
class ErrorHandler {
  constructor() {
    this.errorLog = [];
    this.maxLogSize = 100;
    this.retryAttempts = new Map();
    this.maxRetries = 3;
    this.retryDelay = 1000; // Base delay in ms
    
    // Error categories for different handling strategies
    this.errorCategories = {
      NETWORK: 'network',
      VALIDATION: 'validation',
      PERMISSION: 'permission',
      NOT_FOUND: 'not_found',
      SERVER: 'server',
      CLIENT: 'client',
      UNKNOWN: 'unknown'
    };
    
    // User-friendly error messages
    this.userMessages = {
      [this.errorCategories.NETWORK]: 'Please check your internet connection and try again.',
      [this.errorCategories.VALIDATION]: 'Please check your input and try again.',
      [this.errorCategories.PERMISSION]: 'You don\'t have permission to perform this action.',
      [this.errorCategories.NOT_FOUND]: 'The requested content could not be found.',
      [this.errorCategories.SERVER]: 'Our servers are experiencing issues. Please try again later.',
      [this.errorCategories.CLIENT]: 'Something went wrong. Please refresh the page and try again.',
      [this.errorCategories.UNKNOWN]: 'An unexpected error occurred. Please try again.'
    };
    
    this.setupGlobalErrorHandlers();
  }

  /**
   * Main error handling method
   */
  handleError(error, context = {}) {
    const processedError = this.processError(error, context);
    this.logError(processedError);
    
    // Don't show user feedback for silent errors
    if (!context.silent) {
      this.showUserFeedback(processedError);
    }
    
    // Trigger recovery if possible
    if (context.recovery) {
      this.attemptRecovery(processedError, context.recovery);
    }
    
    // Report to monitoring service (if available)
    this.reportError(processedError);
    
    return processedError;
  }

  /**
   * Process and categorize error
   */
  processError(error, context) {
    const processedError = {
      id: this.generateErrorId(),
      timestamp: new Date().toISOString(),
      message: error.message || 'Unknown error',
      stack: error.stack,
      category: this.categorizeError(error),
      context: context,
      userAgent: navigator.userAgent,
      url: window.location.href,
      userId: context.userId || 'anonymous'
    };
    
    // Add additional context based on error type
    if (error.name) processedError.name = error.name;
    if (error.code) processedError.code = error.code;
    if (error.status) processedError.status = error.status;
    
    return processedError;
  }

  /**
   * Categorize error based on type and message
   */
  categorizeError(error) {
    const message = error.message?.toLowerCase() || '';
    const name = error.name?.toLowerCase() || '';
    
    // Network errors
    if (message.includes('network') || 
        message.includes('fetch') || 
        message.includes('connection') ||
        name === 'networkerror') {
      return this.errorCategories.NETWORK;
    }
    
    // Validation errors
    if (message.includes('validation') || 
        message.includes('invalid') || 
        message.includes('required') ||
        error.status === 400) {
      return this.errorCategories.VALIDATION;
    }
    
    // Permission errors
    if (error.status === 401 || 
        error.status === 403 || 
        message.includes('unauthorized') ||
        message.includes('forbidden')) {
      return this.errorCategories.PERMISSION;
    }
    
    // Not found errors
    if (error.status === 404 || 
        message.includes('not found')) {
      return this.errorCategories.NOT_FOUND;
    }
    
    // Server errors
    if (error.status >= 500 || 
        message.includes('server error') ||
        message.includes('internal error')) {
      return this.errorCategories.SERVER;
    }
    
    // Client errors
    if (error.status >= 400 && error.status < 500) {
      return this.errorCategories.CLIENT;
    }
    
    return this.errorCategories.UNKNOWN;
  }

  /**
   * Log error to internal log and console
   */
  logError(processedError) {
    // Add to internal log
    this.errorLog.unshift(processedError);
    
    // Trim log if it gets too large
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(0, this.maxLogSize);
    }
    
    // Console logging
    console.group(`🚨 Error [${processedError.category}]`);
    console.error(`Message: ${processedError.message}`);
    console.error(`Context:`, processedError.context);
    console.error(`Stack:`, processedError.stack);
    console.error(`Full Error:`, processedError);
    console.groupEnd();
    
    // Store in localStorage for debugging (limited storage)
    try {
      const storedErrors = JSON.parse(localStorage.getItem('nigeriaDaily_errors') || '[]');
      storedErrors.unshift({
        id: processedError.id,
        timestamp: processedError.timestamp,
        message: processedError.message,
        category: processedError.category,
        url: processedError.url
      });
      
      // Keep only last 10 errors in localStorage
      localStorage.setItem('nigeriaDaily_errors', JSON.stringify(storedErrors.slice(0, 10)));
    } catch (e) {
      console.warn('Could not store error in localStorage:', e);
    }
  }

  /**
   * Show user-friendly error feedback
   */
  showUserFeedback(processedError) {
    const message = this.userMessages[processedError.category] || processedError.message;
    
    // Use toast notification if available
    if (window.showToast) {
      window.showToast(message, 'error', {
        duration: 5000,
        actions: processedError.category === this.errorCategories.NETWORK ? [
          { text: 'Retry', action: () => this.triggerRetry(processedError) }
        ] : undefined
      });
    } else {
      // Fallback to alert
      console.warn('Toast system not available, showing alert instead');
      alert(`Error: ${message}`);
    }
  }

  /**
   * Attempt automatic recovery
   */
  async attemptRecovery(processedError, recoveryFunction) {
    const errorKey = `${processedError.context.operation || 'unknown'}_${processedError.category}`;
    const attempts = this.retryAttempts.get(errorKey) || 0;
    
    if (attempts >= this.maxRetries) {
      console.warn(`Max retry attempts reached for ${errorKey}`);
      return false;
    }
    
    try {
      console.log(`Attempting recovery for ${errorKey} (attempt ${attempts + 1}/${this.maxRetries})`);
      
      // Exponential backoff delay
      const delay = this.retryDelay * Math.pow(2, attempts);
      await new Promise(resolve => setTimeout(resolve, delay));
      
      this.retryAttempts.set(errorKey, attempts + 1);
      
      const result = await recoveryFunction();
      
      // Reset retry count on success
      this.retryAttempts.delete(errorKey);
      
      console.log(`Recovery successful for ${errorKey}`);
      return result;
      
    } catch (recoveryError) {
      console.error(`Recovery failed for ${errorKey}:`, recoveryError);
      return false;
    }
  }

  /**
   * Setup global error handlers
   */
  setupGlobalErrorHandlers() {
    // Unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      console.warn('Unhandled promise rejection:', event.reason);
      this.handleError(new Error(`Unhandled Promise Rejection: ${event.reason}`), {
        type: 'unhandledrejection',
        silent: true
      });
      event.preventDefault(); // Prevent console error
    });
    
    // JavaScript errors
    window.addEventListener('error', (event) => {
      this.handleError(new Error(`JavaScript Error: ${event.message}`), {
        type: 'javascript',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        silent: true
      });
    });
    
    // Resource loading errors
    window.addEventListener('error', (event) => {
      if (event.target !== window) {
        this.handleError(new Error(`Resource Loading Error: ${event.target.src || event.target.href}`), {
          type: 'resource',
          element: event.target.tagName,
          silent: true
        });
      }
    }, true);
  }

  /**
   * Generate unique error ID
   */
  generateErrorId() {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Trigger retry for recoverable errors
   */
  triggerRetry(processedError) {
    const context = processedError.context;
    if (context.retryCallback && typeof context.retryCallback === 'function') {
      context.retryCallback();
    }
  }

  /**
   * Report error to monitoring service
   */
  reportError(processedError) {
    // This would integrate with services like Sentry, LogRocket, etc.
    // For now, just log that we would report it
    console.log(`Would report error to monitoring service:`, {
      id: processedError.id,
      category: processedError.category,
      message: processedError.message,
      url: processedError.url
    });
  }

  /**
   * Create error boundary for async operations
   */
  async withErrorBoundary(operation, context = {}) {
    try {
      return await operation();
    } catch (error) {
      throw this.handleError(error, context);
    }
  }

  /**
   * Create safe version of async function with error handling
   */
  makeSafe(asyncFunction, defaultValue = null, context = {}) {
    return async (...args) => {
      try {
        return await asyncFunction(...args);
      } catch (error) {
        this.handleError(error, { ...context, silent: true });
        return defaultValue;
      }
    };
  }

  /**
   * Get error statistics
   */
  getErrorStats() {
    const stats = {
      total: this.errorLog.length,
      byCategory: {},
      recent: this.errorLog.slice(0, 5),
      retryAttempts: Object.fromEntries(this.retryAttempts)
    };
    
    // Count by category
    this.errorLog.forEach(error => {
      stats.byCategory[error.category] = (stats.byCategory[error.category] || 0) + 1;
    });
    
    return stats;
  }

  /**
   * Clear error log
   */
  clearErrorLog() {
    this.errorLog = [];
    this.retryAttempts.clear();
    localStorage.removeItem('nigeriaDaily_errors');
    console.log('Error log cleared');
  }

  /**
   * Export error log for debugging
   */
  exportErrorLog() {
    return {
      errors: this.errorLog,
      stats: this.getErrorStats(),
      timestamp: new Date().toISOString()
    };
  }
}

// Create and export singleton instance
const errorHandler = new ErrorHandler();
export default errorHandler;

// Also export the class for testing purposes
export { ErrorHandler };