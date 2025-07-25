// ===================================
// Toast Notification Component
// ===================================

export class Toast {
  constructor(options = {}) {
    this.options = {
      duration: 4000,
      position: 'top-right',
      maxToasts: 5,
      ...options
    };
    
    this.toasts = [];
    this.container = this.getOrCreateContainer();
  }
  
  getOrCreateContainer() {
    let container = document.querySelector('.toast-container');
    
    if (!container) {
      container = document.createElement('div');
      container.className = `toast-container toast-${this.options.position}`;
      document.body.appendChild(container);
    }
    
    return container;
  }
  
  show(message, type = 'info', options = {}) {
    const config = {
      ...this.options,
      ...options
    };
    
    // Remove oldest toast if we've reached the limit
    if (this.toasts.length >= config.maxToasts) {
      this.remove(this.toasts[0]);
    }
    
    const toast = this.createToast(message, type, config);
    this.toasts.push(toast);
    this.container.appendChild(toast.element);
    
    // Trigger entrance animation
    setTimeout(() => {
      toast.element.classList.add('active');
    }, 10);
    
    // Auto-remove after duration
    if (config.duration > 0) {
      toast.timeout = setTimeout(() => {
        this.remove(toast);
      }, config.duration);
    }
    
    return toast;
  }
  
  createToast(message, type, config) {
    const id = this.generateId();
    const element = document.createElement('div');
    element.className = `toast toast-${type}`;
    element.dataset.toastId = id;
    
    const icon = this.getIcon(type);
    
    element.innerHTML = `
      <div class="toast-content">
        <div class="toast-icon">${icon}</div>
        <div class="toast-message">${message}</div>
        <button class="toast-close" aria-label="Close notification">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>
      ${config.progress ? '<div class="toast-progress"><div class="toast-progress-bar"></div></div>' : ''}
    `;
    
    const toast = {
      id,
      element,
      type,
      message,
      timeout: null
    };
    
    // Add event listeners
    const closeButton = element.querySelector('.toast-close');
    closeButton.addEventListener('click', () => {
      this.remove(toast);
    });
    
    // Progress bar animation
    if (config.progress && config.duration > 0) {
      const progressBar = element.querySelector('.toast-progress-bar');
      if (progressBar) {
        progressBar.style.animationDuration = `${config.duration}ms`;
      }
    }
    
    return toast;
  }
  
  getIcon(type) {
    const icons = {
      success: `
        <svg class="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
        </svg>
      `,
      error: `
        <svg class="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"></path>
        </svg>
      `,
      warning: `
        <svg class="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
        </svg>
      `,
      info: `
        <svg class="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
        </svg>
      `
    };
    
    return icons[type] || icons.info;
  }
  
  remove(toast) {
    if (toast.timeout) {
      clearTimeout(toast.timeout);
    }
    
    // Remove from array
    const index = this.toasts.indexOf(toast);
    if (index > -1) {
      this.toasts.splice(index, 1);
    }
    
    // Animate out
    toast.element.classList.remove('active');
    
    // Remove from DOM after animation
    setTimeout(() => {
      if (toast.element.parentNode) {
        toast.element.parentNode.removeChild(toast.element);
      }
    }, 300);
  }
  
  removeAll() {
    [...this.toasts].forEach(toast => {
      this.remove(toast);
    });
  }
  
  generateId() {
    return `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // Static methods for quick usage
  static success(message, options = {}) {
    const toast = new Toast();
    return toast.show(message, 'success', options);
  }
  
  static error(message, options = {}) {
    const toast = new Toast();
    return toast.show(message, 'error', options);
  }
  
  static warning(message, options = {}) {
    const toast = new Toast();
    return toast.show(message, 'warning', options);
  }
  
  static info(message, options = {}) {
    const toast = new Toast();
    return toast.show(message, 'info', options);
  }
}