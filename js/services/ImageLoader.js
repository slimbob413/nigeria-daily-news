/**
 * Enhanced Image Loading Service for API Integration
 * Handles loading states, fallbacks, and lazy loading for news images
 */

class ImageLoader {
  constructor() {
    this.loadedImages = new Set();
    this.loadingImages = new Map();
    this.observerOptions = {
      root: null,
      rootMargin: '50px',
      threshold: 0.1
    };
    this.setupLazyLoading();
  }

  /**
   * Setup Intersection Observer for lazy loading
   */
  setupLazyLoading() {
    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.loadImage(entry.target);
            this.observer.unobserve(entry.target);
          }
        });
      }, this.observerOptions);
    }
  }

  /**
   * Enhanced image loading with states and fallbacks
   * @param {HTMLImageElement} img - Image element to load
   * @param {Object} options - Loading options
   */
  async loadImage(img, options = {}) {
    const {
      showLoading = true,
      fallbackSrc = null,
      onLoad = null,
      onError = null,
      retryCount = 2
    } = options;

    // Skip if already loaded
    if (this.loadedImages.has(img.src)) {
      img.classList.add('loaded');
      return true;
    }

    // Skip if currently loading
    if (this.loadingImages.has(img)) {
      return this.loadingImages.get(img);
    }

    // Show loading state
    if (showLoading) {
      this.showLoadingState(img);
    }

    const loadPromise = this.performLoad(img, fallbackSrc, retryCount)
      .then(() => {
        this.handleLoadSuccess(img, onLoad);
        this.loadedImages.add(img.src);
        return true;
      })
      .catch((error) => {
        this.handleLoadError(img, error, onError);
        return false;
      })
      .finally(() => {
        this.hideLoadingState(img);
        this.loadingImages.delete(img);
      });

    this.loadingImages.set(img, loadPromise);
    return loadPromise;
  }

  /**
   * Perform the actual image loading with retry logic
   */
  async performLoad(img, fallbackSrc, retryCount) {
    let attempts = 0;
    let lastError;

    while (attempts <= retryCount) {
      try {
        await this.loadSingleImage(img);
        return;
      } catch (error) {
        lastError = error;
        attempts++;
        
        if (attempts <= retryCount) {
          // Add exponential backoff
          await this.delay(Math.pow(2, attempts) * 500);
        }
      }
    }

    // Try fallback if available
    if (fallbackSrc && img.src !== fallbackSrc) {
      img.src = fallbackSrc;
      try {
        await this.loadSingleImage(img);
        return;
      } catch (fallbackError) {
        throw new Error(`Both primary and fallback images failed: ${lastError.message}`);
      }
    }

    throw lastError;
  }

  /**
   * Load a single image and return a promise
   */
  loadSingleImage(img) {
    return new Promise((resolve, reject) => {
      const tempImg = new Image();
      
      tempImg.onload = () => {
        img.src = tempImg.src;
        resolve();
      };
      
      tempImg.onerror = () => {
        reject(new Error(`Failed to load image: ${tempImg.src}`));
      };
      
      // Start loading
      tempImg.src = img.dataset.src || img.src;
    });
  }

  /**
   * Show loading state for image container
   */
  showLoadingState(img) {
    const container = img.closest('.image-container, .news-card-image, .featured-article-image, .author-avatar');
    if (container) {
      container.classList.add('loading');
      container.classList.add('image-skeleton');
    }
  }

  /**
   * Hide loading state for image container
   */
  hideLoadingState(img) {
    const container = img.closest('.image-container, .news-card-image, .featured-article-image, .author-avatar');
    if (container) {
      container.classList.remove('loading');
      container.classList.remove('image-skeleton');
    }
  }

  /**
   * Handle successful image load
   */
  handleLoadSuccess(img, onLoad) {
    img.classList.add('loaded');
    img.classList.remove('error');
    
    // Add smooth fade-in effect
    img.style.transition = 'opacity 0.3s ease';
    img.style.opacity = '1';
    
    if (onLoad) {
      onLoad(img);
    }

    // Dispatch custom event
    img.dispatchEvent(new CustomEvent('imageLoaded', {
      detail: { src: img.src }
    }));
  }

  /**
   * Handle image load error
   */
  handleLoadError(img, error, onError) {
    img.classList.add('error');
    img.classList.remove('loaded');
    
    console.warn('Image loading failed:', error.message);
    
    if (onError) {
      onError(img, error);
    }

    // Dispatch custom event
    img.dispatchEvent(new CustomEvent('imageError', {
      detail: { src: img.src, error: error.message }
    }));
  }

  /**
   * Setup lazy loading for an image element
   */
  setupLazyImage(img, options = {}) {
    if (!img.dataset.src && !img.src) {
      console.warn('Image element missing src or data-src attribute');
      return;
    }

    // Set up data attributes for lazy loading
    if (!img.dataset.src && img.src) {
      img.dataset.src = img.src;
      img.src = '';
    }

    // Add to intersection observer
    if (this.observer) {
      this.observer.observe(img);
    } else {
      // Fallback for browsers without IntersectionObserver
      this.loadImage(img, options);
    }
  }

  /**
   * Load images immediately (for above-the-fold content)
   */
  loadImmediate(img, options = {}) {
    return this.loadImage(img, { ...options, lazy: false });
  }

  /**
   * Preload images for better UX
   */
  preloadImages(urls) {
    return Promise.allSettled(
      urls.map(url => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            this.loadedImages.add(url);
            resolve(url);
          };
          img.onerror = () => reject(new Error(`Failed to preload: ${url}`));
          img.src = url;
        });
      })
    );
  }

  /**
   * Utility: Create delay for retry logic
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get loading statistics
   */
  getStats() {
    return {
      loadedCount: this.loadedImages.size,
      loadingCount: this.loadingImages.size,
      loadedImages: Array.from(this.loadedImages)
    };
  }

  /**
   * Clear loaded images cache
   */
  clearCache() {
    this.loadedImages.clear();
    this.loadingImages.clear();
  }

  /**
   * Setup responsive image loading based on device pixel ratio
   */
  getOptimalImageSrc(baseSrc, sizes = {}) {
    const pixelRatio = window.devicePixelRatio || 1;
    const { small, medium, large } = sizes;
    
    if (pixelRatio >= 2 && large) {
      return large;
    } else if (pixelRatio >= 1.5 && medium) {
      return medium;
    } else if (small) {
      return small;
    }
    
    return baseSrc;
  }

  /**
   * Destroy the image loader and clean up resources
   */
  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    this.loadedImages.clear();
    this.loadingImages.clear();
  }
}

// Create global instance
window.ImageLoader = new ImageLoader();

export default ImageLoader;