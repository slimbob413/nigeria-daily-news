// ===================================
// Modal Component
// ===================================

export class Modal {
  constructor(options = {}) {
    this.options = {
      closeOnOverlayClick: true,
      closeOnEscape: true,
      showCloseButton: true,
      ...options
    };
    
    this.isOpen = false;
    this.element = null;
    this.previousFocus = null;
    
    this.init();
  }
  
  init() {
    this.createElement();
    this.setupEventListeners();
  }
  
  createElement() {
    this.element = document.createElement('div');
    this.element.className = 'modal';
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-hidden', 'true');
    
    this.element.innerHTML = `
      <div class="modal-overlay"></div>
      <div class="modal-content">
        <div class="modal-header">
          <h2 class="modal-title"></h2>
          ${this.options.showCloseButton ? `
            <button class="modal-close" aria-label="Close modal">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          ` : ''}
        </div>
        <div class="modal-body"></div>
      </div>
    `;
    
    document.body.appendChild(this.element);
  }
  
  setupEventListeners() {
    // Close button
    const closeButton = this.element.querySelector('.modal-close');
    if (closeButton) {
      closeButton.addEventListener('click', () => this.hide());
    }
    
    // Overlay click
    if (this.options.closeOnOverlayClick) {
      const overlay = this.element.querySelector('.modal-overlay');
      overlay.addEventListener('click', () => this.hide());
    }
    
    // Escape key
    if (this.options.closeOnEscape) {
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isOpen) {
          this.hide();
        }
      });
    }
    
    // Trap focus within modal
    this.element.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && this.isOpen) {
        this.trapFocus(e);
      }
    });
  }
  
  show(options = {}) {
    const {
      title = 'Modal',
      content = '',
      size = 'medium',
      onShow,
      onHide
    } = options;
    
    // Store previous focus
    this.previousFocus = document.activeElement;
    
    // Update content
    this.setTitle(title);
    this.setContent(content);
    this.setSize(size);
    
    // Store callbacks
    this.onShow = onShow;
    this.onHide = onHide;
    
    // Show modal
    this.isOpen = true;
    document.body.classList.add('modal-open');
    this.element.classList.add('active');
    this.element.setAttribute('aria-hidden', 'false');
    
    // Focus management
    setTimeout(() => {
      this.focusFirstElement();
    }, 100);
    
    // Call onShow callback
    if (this.onShow) {
      this.onShow(this);
    }
  }
  
  hide() {
    if (!this.isOpen) return;
    
    this.isOpen = false;
    document.body.classList.remove('modal-open');
    this.element.classList.remove('active');
    this.element.setAttribute('aria-hidden', 'true');
    
    // Restore focus
    if (this.previousFocus) {
      this.previousFocus.focus();
    }
    
    // Call onHide callback
    if (this.onHide) {
      this.onHide(this);
    }
  }
  
  setTitle(title) {
    const titleElement = this.element.querySelector('.modal-title');
    if (titleElement) {
      titleElement.textContent = title;
    }
  }
  
  setContent(content) {
    const bodyElement = this.element.querySelector('.modal-body');
    if (bodyElement) {
      if (typeof content === 'string') {
        bodyElement.innerHTML = content;
      } else if (content instanceof HTMLElement) {
        bodyElement.innerHTML = '';
        bodyElement.appendChild(content);
      }
    }
  }
  
  setSize(size) {
    const contentElement = this.element.querySelector('.modal-content');
    if (contentElement) {
      // Remove existing size classes
      contentElement.classList.remove('modal-small', 'modal-medium', 'modal-large', 'modal-xlarge');
      
      // Add new size class
      if (size !== 'medium') {
        contentElement.classList.add(`modal-${size}`);
      }
    }
  }
  
  focusFirstElement() {
    const focusableElements = this.element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }
  }
  
  trapFocus(e) {
    const focusableElements = this.element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  }
  
  // Create confirmation modal
  static confirm(options = {}) {
    const {
      title = 'Confirm Action',
      message = 'Are you sure?',
      confirmText = 'Confirm',
      cancelText = 'Cancel',
      confirmClass = 'btn-primary',
      cancelClass = 'btn-secondary'
    } = options;
    
    return new Promise((resolve) => {
      const modal = new Modal({
        closeOnOverlayClick: false,
        closeOnEscape: true
      });
      
      const content = `
        <div class="confirmation-modal">
          <p class="confirmation-message">${message}</p>
          <div class="confirmation-actions">
            <button class="btn ${cancelClass} cancel-btn">${cancelText}</button>
            <button class="btn ${confirmClass} confirm-btn">${confirmText}</button>
          </div>
        </div>
      `;
      
      modal.show({
        title,
        content,
        onShow: (modal) => {
          const confirmBtn = modal.element.querySelector('.confirm-btn');
          const cancelBtn = modal.element.querySelector('.cancel-btn');
          
          confirmBtn.addEventListener('click', () => {
            modal.hide();
            resolve(true);
          });
          
          cancelBtn.addEventListener('click', () => {
            modal.hide();
            resolve(false);
          });
          
          // Focus confirm button
          confirmBtn.focus();
        }
      });
    });
  }
  
  // Create alert modal
  static alert(options = {}) {
    const {
      title = 'Alert',
      message = '',
      buttonText = 'OK',
      buttonClass = 'btn-primary'
    } = options;
    
    return new Promise((resolve) => {
      const modal = new Modal();
      
      const content = `
        <div class="alert-modal">
          <p class="alert-message">${message}</p>
          <div class="alert-actions">
            <button class="btn ${buttonClass} ok-btn">${buttonText}</button>
          </div>
        </div>
      `;
      
      modal.show({
        title,
        content,
        onShow: (modal) => {
          const okBtn = modal.element.querySelector('.ok-btn');
          
          okBtn.addEventListener('click', () => {
            modal.hide();
            resolve();
          });
          
          okBtn.focus();
        }
      });
    });
  }
  
  // Create loading modal
  static loading(message = 'Loading...') {
    const modal = new Modal({
      closeOnOverlayClick: false,
      closeOnEscape: false,
      showCloseButton: false
    });
    
    const content = `
      <div class="loading-modal">
        <div class="spinner">
          <div class="spinner-circle"></div>
        </div>
        <p class="loading-message">${message}</p>
      </div>
    `;
    
    modal.show({
      title: '',
      content,
      size: 'small'
    });
    
    return modal;
  }
  
  // Update loading message
  updateLoadingMessage(message) {
    const messageElement = this.element.querySelector('.loading-message');
    if (messageElement) {
      messageElement.textContent = message;
    }
  }
  
  // Article preview modal
  static createArticleModal(article) {
    const modal = new Modal({
      closeOnOverlayClick: true,
      closeOnEscape: true
    });
    
    const content = `
      <article class="article-modal">
        <div class="article-modal-header">
          <div class="article-meta">
            <span class="badge badge-primary">${article.category}</span>
            <span class="article-location">${article.location}</span>
            <time datetime="${article.publishedAt}">${new Date(article.publishedAt).toLocaleDateString()}</time>
          </div>
          <h1 class="article-modal-title">${article.title}</h1>
          <p class="article-modal-excerpt">${article.excerpt}</p>
          <div class="article-author">
            <img src="${article.author?.avatar || ''}" alt="${article.author?.name}" class="author-avatar">
            <div>
              <div class="author-name">${article.author?.name || 'Nigeria Daily'}</div>
              <div class="author-title">${article.author?.title || 'Staff Writer'}</div>
            </div>
          </div>
        </div>
        
        ${article.image ? `
          <div class="article-modal-image">
            <img src="${article.image}" alt="${article.title}">
          </div>
        ` : ''}
        
        <div class="article-modal-content">
          ${article.content || '<p>Article content would be loaded here...</p>'}
        </div>
        
        <div class="article-modal-footer">
          <div class="article-tags">
            ${(article.tags || []).map(tag => `<span class="tag">#${tag}</span>`).join('')}
          </div>
          <div class="article-actions">
            <button class="btn btn-secondary share-btn" data-article-id="${article.id}">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a3 3 0 10-5.432-2.684m5.432 2.684l-5.432-2.684m0-4.026a3 3 0 105.432-2.684m-5.432 2.684l5.432-2.684"></path>
              </svg>
              Share
            </button>
            <button class="btn btn-primary save-btn" data-article-id="${article.id}">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path>
              </svg>
              Save
            </button>
          </div>
        </div>
      </article>
    `;
    
    modal.show({
      title: '',
      content,
      size: 'large'
    });
    
    return modal;
  }
  
  destroy() {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}