// ===================================
// Loading Manager - Centralized Loading State Management
// ===================================

/**
 * LoadingManager - Manages loading states across the application
 */
class LoadingManager {
  constructor() {
    this.loadingStates = new Map();
    this.globalLoadingCount = 0;
    this.loadingScreen = null;
    this.loadingCallbacks = new Map();
    
    // Initialize loading screen reference
    this.loadingScreen = document.getElementById('loadingScreen');
  }

  /**
   * Start loading for a specific operation
   */
  startLoading(operationId, options = {}) {
    const loadingState = {
      id: operationId,
      startTime: Date.now(),
      message: options.message || 'Loading...',
      progress: options.progress || 0,
      total: options.total || 100,
      cancellable: options.cancellable || false,
      timeout: options.timeout || 30000, // 30 seconds default
      onCancel: options.onCancel,
      onTimeout: options.onTimeout
    };
    
    this.loadingStates.set(operationId, loadingState);
    this.globalLoadingCount++;
    
    // Show global loading if this is the first operation
    if (this.globalLoadingCount === 1) {
      this.showGlobalLoading();
    }
    
    // Setup timeout if specified
    if (loadingState.timeout > 0) {
      loadingState.timeoutId = setTimeout(() => {
        this.handleLoadingTimeout(operationId);
      }, loadingState.timeout);
    }
    
    // Trigger loading start callbacks
    this.triggerCallbacks('start', operationId, loadingState);
    
    console.log(`🔄 Loading started: ${operationId}`);
    return loadingState;
  }

  /**
   * Update loading progress
   */
  updateProgress(operationId, progress, message) {
    const loadingState = this.loadingStates.get(operationId);
    if (!loadingState) return false;
    
    loadingState.progress = Math.min(Math.max(progress, 0), loadingState.total);
    if (message) loadingState.message = message;
    
    // Update UI if needed
    this.updateLoadingUI(operationId, loadingState);
    
    // Trigger progress callbacks
    this.triggerCallbacks('progress', operationId, loadingState);
    
    return true;
  }

  /**
   * Finish loading for a specific operation
   */
  finishLoading(operationId, result = null) {
    const loadingState = this.loadingStates.get(operationId);
    if (!loadingState) return false;
    
    // Clear timeout
    if (loadingState.timeoutId) {
      clearTimeout(loadingState.timeoutId);
    }
    
    // Calculate duration
    const duration = Date.now() - loadingState.startTime;
    loadingState.duration = duration;
    loadingState.result = result;
    
    // Remove from active loading states
    this.loadingStates.delete(operationId);
    this.globalLoadingCount = Math.max(0, this.globalLoadingCount - 1);
    
    // Hide global loading if no more operations
    if (this.globalLoadingCount === 0) {
      this.hideGlobalLoading();
    }
    
    // Trigger completion callbacks
    this.triggerCallbacks('complete', operationId, loadingState);
    
    console.log(`✅ Loading completed: ${operationId} (${duration}ms)`);
    return true;
  }

  /**
   * Cancel loading operation
   */
  cancelLoading(operationId, reason = 'User cancelled') {
    const loadingState = this.loadingStates.get(operationId);
    if (!loadingState) return false;
    
    // Clear timeout
    if (loadingState.timeoutId) {
      clearTimeout(loadingState.timeoutId);
    }
    
    loadingState.cancelled = true;
    loadingState.cancelReason = reason;
    
    // Call cancel handler if provided
    if (loadingState.onCancel && typeof loadingState.onCancel === 'function') {
      try {
        loadingState.onCancel(reason);
      } catch (error) {
        console.error('Error in loading cancel handler:', error);
      }
    }
    
    // Remove from active states
    this.loadingStates.delete(operationId);
    this.globalLoadingCount = Math.max(0, this.globalLoadingCount - 1);
    
    // Hide global loading if no more operations
    if (this.globalLoadingCount === 0) {
      this.hideGlobalLoading();
    }
    
    // Trigger cancel callbacks
    this.triggerCallbacks('cancel', operationId, loadingState);
    
    console.log(`❌ Loading cancelled: ${operationId} - ${reason}`);
    return true;
  }

  /**
   * Handle loading timeout
   */
  handleLoadingTimeout(operationId) {
    const loadingState = this.loadingStates.get(operationId);
    if (!loadingState) return;
    
    loadingState.timedOut = true;
    
    // Call timeout handler if provided
    if (loadingState.onTimeout && typeof loadingState.onTimeout === 'function') {
      try {
        loadingState.onTimeout();
      } catch (error) {
        console.error('Error in loading timeout handler:', error);
      }
    } else {
      // Default timeout behavior - cancel the operation
      this.cancelLoading(operationId, 'Operation timed out');
    }
    
    console.warn(`⏰ Loading timeout: ${operationId}`);
  }

  /**
   * Show global loading screen
   */
  showGlobalLoading() {
    if (this.loadingScreen) {
      this.loadingScreen.classList.remove('hidden');
      this.loadingScreen.classList.add('show');
    }
    
    // Prevent body scroll
    document.body.classList.add('loading-active');
  }

  /**
   * Hide global loading screen
   */
  hideGlobalLoading() {
    if (this.loadingScreen) {
      this.loadingScreen.classList.add('hidden');
      this.loadingScreen.classList.remove('show');
    }
    
    // Restore body scroll
    document.body.classList.remove('loading-active');
  }

  /**
   * Update loading UI for specific container
   */
  updateLoadingUI(operationId, loadingState) {
    const container = document.querySelector(`[data-loading-id="${operationId}"]`);
    if (!container) return;
    
    // Update progress bar if present
    const progressBar = container.querySelector('.loading-progress-bar');
    if (progressBar) {
      const percentage = (loadingState.progress / loadingState.total) * 100;
      progressBar.style.width = `${percentage}%`;
    }
    
    // Update progress text if present
    const progressText = container.querySelector('.loading-progress-text');
    if (progressText) {
      progressText.textContent = `${Math.round((loadingState.progress / loadingState.total) * 100)}%`;
    }
    
    // Update loading message if present
    const messageElement = container.querySelector('.loading-message');
    if (messageElement) {
      messageElement.textContent = loadingState.message;
    }
  }

  /**
   * Create loading element for container
   */
  createLoadingElement(operationId, options = {}) {
    const loadingElement = document.createElement('div');
    loadingElement.className = 'loading-container';
    loadingElement.setAttribute('data-loading-id', operationId);
    
    const showProgress = options.showProgress !== false;
    const showCancel = options.cancellable || false;
    
    loadingElement.innerHTML = `
      <div class="loading-content">
        <div class="loading-spinner">
          <div class="spinner"></div>
        </div>
        <div class="loading-message">${options.message || 'Loading...'}</div>
        ${showProgress ? `
          <div class="loading-progress">
            <div class="loading-progress-bar-container">
              <div class="loading-progress-bar" style="width: 0%"></div>
            </div>
            <div class="loading-progress-text">0%</div>
          </div>
        ` : ''}
        ${showCancel ? `
          <button class="btn btn-secondary loading-cancel-btn" data-operation-id="${operationId}">
            Cancel
          </button>
        ` : ''}
      </div>
    `;
    
    // Add cancel functionality
    if (showCancel) {
      const cancelBtn = loadingElement.querySelector('.loading-cancel-btn');
      cancelBtn.addEventListener('click', () => {
        this.cancelLoading(operationId, 'User cancelled');
      });
    }
    
    return loadingElement;
  }

  /**
   * Show loading for specific container
   */
  showContainerLoading(containerId, operationId, options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return false;
    
    // Store original content
    if (!container.hasAttribute('data-original-content')) {
      container.setAttribute('data-original-content', container.innerHTML);
    }
    
    // Create and show loading element
    const loadingElement = this.createLoadingElement(operationId, options);
    container.innerHTML = '';
    container.appendChild(loadingElement);
    container.classList.add('loading-state');
    
    return true;
  }

  /**
   * Hide loading for specific container
   */
  hideContainerLoading(containerId, restoreContent = true) {
    const container = document.getElementById(containerId);
    if (!container) return false;
    
    container.classList.remove('loading-state');
    
    if (restoreContent) {
      const originalContent = container.getAttribute('data-original-content');
      if (originalContent) {
        container.innerHTML = originalContent;
        container.removeAttribute('data-original-content');
      }
    }
    
    return true;
  }

  /**
   * Register callback for loading events
   */
  onLoadingEvent(event, callback) {
    if (!this.loadingCallbacks.has(event)) {
      this.loadingCallbacks.set(event, []);
    }
    this.loadingCallbacks.get(event).push(callback);
  }

  /**
   * Trigger registered callbacks
   */
  triggerCallbacks(event, operationId, loadingState) {
    const callbacks = this.loadingCallbacks.get(event) || [];
    callbacks.forEach(callback => {
      try {
        callback(operationId, loadingState);
      } catch (error) {
        console.error(`Error in loading ${event} callback:`, error);
      }
    });
  }

  /**
   * Wrap async operation with loading management
   */
  async withLoading(operationId, asyncOperation, options = {}) {
    this.startLoading(operationId, options);
    
    try {
      const result = await asyncOperation((progress, message) => {
        this.updateProgress(operationId, progress, message);
      });
      
      this.finishLoading(operationId, result);
      return result;
      
    } catch (error) {
      this.cancelLoading(operationId, `Error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get loading state information
   */
  getLoadingState(operationId) {
    return this.loadingStates.get(operationId);
  }

  /**
   * Get all active loading operations
   */
  getActiveOperations() {
    return Array.from(this.loadingStates.entries()).map(([id, state]) => ({
      id,
      ...state
    }));
  }

  /**
   * Check if any operations are loading
   */
  isLoading(operationId = null) {
    if (operationId) {
      return this.loadingStates.has(operationId);
    }
    return this.globalLoadingCount > 0;
  }

  /**
   * Get loading statistics
   */
  getLoadingStats() {
    const activeOperations = this.getActiveOperations();
    
    return {
      activeCount: this.globalLoadingCount,
      operations: activeOperations,
      averageDuration: this.calculateAverageDuration(),
      longestRunning: this.getLongestRunningOperation()
    };
  }

  /**
   * Calculate average duration of completed operations
   */
  calculateAverageDuration() {
    // This would need to track completed operations
    // For now, return 0 as we don't store completed operations
    return 0;
  }

  /**
   * Get longest running active operation
   */
  getLongestRunningOperation() {
    let longest = null;
    let maxDuration = 0;
    
    this.loadingStates.forEach((state, id) => {
      const duration = Date.now() - state.startTime;
      if (duration > maxDuration) {
        maxDuration = duration;
        longest = { id, ...state, currentDuration: duration };
      }
    });
    
    return longest;
  }

  /**
   * Clear all loading states (emergency reset)
   */
  clearAll() {
    // Cancel all active operations
    this.loadingStates.forEach((state, id) => {
      this.cancelLoading(id, 'System reset');
    });
    
    // Force hide global loading
    this.hideGlobalLoading();
    
    console.log('All loading states cleared');
  }
}

// Create and export singleton instance
const loadingManager = new LoadingManager();
export default loadingManager;

// Also export the class for testing purposes
export { LoadingManager };