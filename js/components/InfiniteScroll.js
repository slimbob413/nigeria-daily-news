// ===================================
// Infinite Scroll Component
// ===================================

export class InfiniteScroll {
  constructor(options = {}) {
    this.options = {
      threshold: 200, // pixels from bottom
      debounceDelay: 100,
      loadingSelector: '.loading-indicator',
      containerSelector: '#newsGrid',
      triggerSelector: '#loadMoreBtn',
      ...options
    };
    
    this.currentPage = 1;
    this.isLoading = false;
    this.isEnabled = true;
    this.hasMore = true;
    
    this.init();
  }
  
  init() {
    this.container = document.querySelector(this.options.containerSelector);
    this.trigger = document.querySelector(this.options.triggerSelector);
    this.loadingIndicator = document.querySelector(this.options.loadingSelector);
    
    this.setupEventListeners();
    this.setupIntersectionObserver();
  }
  
  setupEventListeners() {
    // Scroll-based infinite scroll
    let ticking = false;
    
    const checkScroll = () => {
      if (!this.isEnabled || this.isLoading || !this.hasMore) {
        ticking = false;
        return;
      }
      
      const scrollTop = window.pageYOffset;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      
      // Check if we're near the bottom
      if (scrollTop + windowHeight >= documentHeight - this.options.threshold) {
        this.loadMore();
      }
      
      ticking = false;
    };
    
    const requestTick = () => {
      if (!ticking) {
        requestAnimationFrame(checkScroll);
        ticking = true;
      }
    };
    
    window.addEventListener('scroll', requestTick);
    
    // Load more button fallback
    if (this.trigger) {
      this.trigger.addEventListener('click', (e) => {
        e.preventDefault();
        this.loadMore();
      });
    }
  }
  
  setupIntersectionObserver() {
    if (!window.IntersectionObserver) {
      return; // Fallback to scroll-based detection
    }
    
    // Create a sentinel element
    this.sentinel = document.createElement('div');
    this.sentinel.className = 'infinite-scroll-sentinel';
    this.sentinel.style.cssText = 'height: 1px; margin: 0; padding: 0; visibility: hidden;';
    
    // Insert sentinel before the load more button or at the end of container
    if (this.trigger && this.trigger.parentNode) {
      this.trigger.parentNode.insertBefore(this.sentinel, this.trigger);
    } else if (this.container) {
      this.container.parentNode.appendChild(this.sentinel);
    }
    
    // Set up intersection observer
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && this.isEnabled && !this.isLoading && this.hasMore) {
          this.loadMore();
        }
      });
    }, {
      rootMargin: `${this.options.threshold}px`
    });
    
    this.observer.observe(this.sentinel);
  }
  
  async loadMore() {
    if (this.isLoading || !this.hasMore || !this.isEnabled) {
      return;
    }
    
    this.isLoading = true;
    this.currentPage++;
    
    this.showLoading();
    
    try {
      // Call the onLoadMore callback
      if (this.options.onLoadMore) {
        await this.options.onLoadMore();
      }
      
      // Check if we should continue (this might be set by the callback)
      if (!this.hasMore) {
        this.disable();
      }
      
    } catch (error) {
      console.error('Error loading more content:', error);
      this.currentPage--; // Revert page increment on error
      
      // Show error message
      if (this.options.onError) {
        this.options.onError(error);
      }
    } finally {
      this.isLoading = false;
      this.hideLoading();
    }
  }
  
  showLoading() {
    // Update load more button
    if (this.trigger) {
      const buttonText = this.trigger.querySelector('.btn-text');
      const spinner = this.trigger.querySelector('.spinner');
      
      if (buttonText) buttonText.style.display = 'none';
      if (spinner) spinner.classList.remove('hidden');
      
      this.trigger.disabled = true;
    }
    
    // Show loading indicator
    if (this.loadingIndicator) {
      this.loadingIndicator.classList.remove('hidden');
    }
  }
  
  hideLoading() {
    // Update load more button
    if (this.trigger) {
      const buttonText = this.trigger.querySelector('.btn-text');
      const spinner = this.trigger.querySelector('.spinner');
      
      if (buttonText) buttonText.style.display = '';
      if (spinner) spinner.classList.add('hidden');
      
      this.trigger.disabled = false;
    }
    
    // Hide loading indicator
    if (this.loadingIndicator) {
      this.loadingIndicator.classList.add('hidden');
    }
  }
  
  enable() {
    this.isEnabled = true;
    
    if (this.trigger) {
      this.trigger.style.display = '';
    }
  }
  
  disable() {
    this.isEnabled = false;
    this.hasMore = false;
    
    if (this.trigger) {
      this.trigger.style.display = 'none';
    }
    
    // Show "no more content" message
    this.showEndMessage();
  }
  
  showEndMessage() {
    const existingMessage = document.querySelector('.infinite-scroll-end');
    if (existingMessage) return;
    
    const message = document.createElement('div');
    message.className = 'infinite-scroll-end text-center py-8 text-gray-500';
    message.innerHTML = `
      <svg class="w-8 h-8 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
      </svg>
      <p>You've reached the end of the articles</p>
    `;
    
    if (this.trigger && this.trigger.parentNode) {
      this.trigger.parentNode.insertBefore(message, this.trigger);
    } else if (this.container && this.container.parentNode) {
      this.container.parentNode.appendChild(message);
    }
  }
  
  reset() {
    this.currentPage = 1;
    this.isLoading = false;
    this.hasMore = true;
    this.enable();
    
    // Remove end message
    const endMessage = document.querySelector('.infinite-scroll-end');
    if (endMessage) {
      endMessage.remove();
    }
  }
  
  setHasMore(hasMore) {
    this.hasMore = hasMore;
    
    if (!hasMore) {
      this.disable();
    }
  }
  
  getCurrentPage() {
    return this.currentPage;
  }
  
  isLoadingState() {
    return this.isLoading;
  }
  
  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    
    if (this.sentinel) {
      this.sentinel.remove();
    }
    
    // Remove event listeners (scroll is handled by window, so we can't easily remove it)
    // In a production app, you'd want to keep track of the scroll handler reference
  }
  
  // Static factory method
  static create(options) {
    return new InfiniteScroll(options);
  }
  
  // Utility method to preload images for smooth scrolling
  preloadImages(urls) {
    urls.forEach(url => {
      const img = new Image();
      img.src = url;
    });
  }
}