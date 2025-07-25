/**
 * Scroll-based Animation System
 * Handles smooth reveal animations as elements enter the viewport
 */

class ScrollAnimations {
  constructor() {
    this.observers = new Map();
    this.animatedElements = new Set();
    this.isInitialized = false;
    
    // Animation options
    this.defaultOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px',
      animationDelay: 100,
      staggerDelay: 150
    };
    
    this.init();
  }

  /**
   * Initialize the scroll animation system
   */
  init() {
    if (this.isInitialized) return;
    
    // Check for Intersection Observer support
    if (!('IntersectionObserver' in window)) {
      console.warn('IntersectionObserver not supported, scroll animations disabled');
      this.fallbackToImmediateReveal();
      return;
    }
    
    this.setupMainObserver();
    this.setupStaggeredObserver();
    this.isInitialized = true;
    
    // Auto-detect and setup elements on DOM ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.autoSetupElements());
    } else {
      this.autoSetupElements();
    }
  }

  /**
   * Setup main intersection observer for basic scroll reveals
   */
  setupMainObserver() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !this.animatedElements.has(entry.target)) {
          this.revealElement(entry.target);
          this.animatedElements.add(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, this.defaultOptions);
    
    this.observers.set('main', observer);
  }

  /**
   * Setup observer for staggered animations
   */
  setupStaggeredObserver() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.handleStaggeredReveal(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, {
      ...this.defaultOptions,
      threshold: 0.05
    });
    
    this.observers.set('staggered', observer);
  }

  /**
   * Auto-detect elements that need scroll animations
   */
  autoSetupElements() {
    // Basic scroll reveal elements
    const basicElements = document.querySelectorAll([
      '.news-card',
      '.featured-article',
      '.hero-section',
      '.category-filters',
      '.section-title'
    ].join(', '));
    
    basicElements.forEach(el => this.addScrollReveal(el));
    
    // Staggered reveal containers
    const staggerContainers = document.querySelectorAll([
      '.news-grid',
      '.articles-grid',
      '.featured-articles-grid'
    ].join(', '));
    
    staggerContainers.forEach(container => this.addStaggeredReveal(container));
  }

  /**
   * Add scroll reveal animation to an element
   */
  addScrollReveal(element, animationType = 'fade-up') {
    if (!element || this.animatedElements.has(element)) return;
    
    // Add initial hidden state
    element.classList.add('scroll-reveal', `scroll-${animationType}`);
    element.style.opacity = '0';
    element.style.transform = this.getInitialTransform(animationType);
    
    // Observe the element
    const observer = this.observers.get('main');
    if (observer) {
      observer.observe(element);
    }
  }

  /**
   * Add staggered reveal animation to container children
   */
  addStaggeredReveal(container, animationType = 'fade-up') {
    if (!container) return;
    
    const children = Array.from(container.children);
    if (children.length === 0) return;
    
    // Mark container for staggered animation
    container.dataset.staggerAnimation = animationType;
    
    // Add initial state to children
    children.forEach((child, index) => {
      child.classList.add('scroll-reveal', `scroll-${animationType}`);
      child.style.opacity = '0';
      child.style.transform = this.getInitialTransform(animationType);
      child.dataset.staggerIndex = index.toString();
    });
    
    // Observe the container
    const observer = this.observers.get('staggered');
    if (observer) {
      observer.observe(container);
    }
  }

  /**
   * Get initial transform for animation type
   */
  getInitialTransform(animationType) {
    const transforms = {
      'fade-up': 'translateY(50px)',
      'fade-down': 'translateY(-50px)',
      'fade-left': 'translateX(50px)',
      'fade-right': 'translateX(-50px)',
      'fade-scale': 'scale(0.8)',
      'fade-rotate': 'rotate(10deg) scale(0.9)'
    };
    
    return transforms[animationType] || transforms['fade-up'];
  }

  /**
   * Reveal a single element with smooth animation
   */
  revealElement(element, delay = 0) {
    setTimeout(() => {
      element.classList.add('revealed');
      element.style.opacity = '1';
      element.style.transform = 'translateY(0) translateX(0) scale(1) rotate(0)';
      element.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
      
      // Add floating animation for special elements
      if (element.classList.contains('floating-reveal')) {
        setTimeout(() => {
          element.classList.add('floating');
        }, 600);
      }
      
      // Remove will-change after animation
      setTimeout(() => {
        element.style.willChange = 'auto';
        element.classList.add('animation-complete');
      }, 700);
    }, delay);
  }

  /**
   * Handle staggered reveal animations
   */
  handleStaggeredReveal(container) {
    const animationType = container.dataset.staggerAnimation || 'fade-up';
    const children = Array.from(container.children).filter(child => 
      child.classList.contains('scroll-reveal')
    );
    
    children.forEach((child, index) => {
      const delay = index * this.defaultOptions.staggerDelay;
      this.revealElement(child, delay);
      this.animatedElements.add(child);
    });
  }

  /**
   * Add page load animations for immediate content
   */
  addPageLoadAnimations() {
    // Animate header elements
    const headerElements = document.querySelectorAll('.nav-logo, .nav-menu, .search-container');
    headerElements.forEach((el, index) => {
      el.classList.add('animate-slide-in-left', `animate-delay-${index + 1}`);
    });
    
    // Animate hero content
    const heroElements = document.querySelectorAll('.hero-title, .hero-subtitle, .hero-cta');
    heroElements.forEach((el, index) => {
      el.classList.add('animate-fade-in-up', `animate-delay-${index + 2}`);
    });
    
    // Animate category filters
    const categoryFilters = document.querySelectorAll('.category-filter');
    categoryFilters.forEach((filter, index) => {
      setTimeout(() => {
        filter.classList.add('animate-fade-in-scale');
      }, index * 100);
    });
  }

  /**
   * Add scroll-triggered animations for dynamic content
   */
  animateNewContent(container) {
    if (!container) return;
    
    const newElements = container.querySelectorAll('.news-card, .featured-article');
    newElements.forEach((el, index) => {
      // Reset any existing animations
      el.classList.remove('revealed', 'scroll-reveal');
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      
      // Add scroll reveal
      setTimeout(() => {
        this.addScrollReveal(el);
      }, index * 50);
    });
  }

  /**
   * Trigger animations for elements in viewport (useful for dynamic content)
   */
  triggerInViewportAnimations() {
    const unrevealed = document.querySelectorAll('.scroll-reveal:not(.revealed)');
    
    unrevealed.forEach(element => {
      const rect = element.getBoundingClientRect();
      const isInViewport = rect.top < window.innerHeight && rect.bottom > 0;
      
      if (isInViewport && !this.animatedElements.has(element)) {
        this.revealElement(element);
        this.animatedElements.add(element);
      }
    });
  }

  /**
   * Fallback for browsers without Intersection Observer
   */
  fallbackToImmediateReveal() {
    const elements = document.querySelectorAll('.scroll-reveal');
    elements.forEach(element => {
      element.style.opacity = '1';
      element.style.transform = 'none';
      element.classList.add('revealed');
    });
  }

  /**
   * Create custom scroll-triggered animations
   */
  createCustomAnimation(element, animation) {
    const {
      trigger = 0.1,
      duration = 600,
      easing = 'cubic-bezier(0.4, 0, 0.2, 1)',
      from = {},
      to = {},
      onComplete = null
    } = animation;
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          // Apply from styles
          Object.assign(element.style, from);
          
          // Set transition
          element.style.transition = `all ${duration}ms ${easing}`;
          
          // Apply to styles after a frame
          requestAnimationFrame(() => {
            Object.assign(element.style, to);
            
            // Call completion callback
            if (onComplete) {
              setTimeout(onComplete, duration);
            }
          });
          
          observer.unobserve(element);
        }
      });
    }, { threshold: trigger });
    
    observer.observe(element);
  }

  /**
   * Pause all animations (useful for performance)
   */
  pauseAnimations() {
    const style = document.createElement('style');
    style.id = 'scroll-animations-paused';
    style.textContent = '* { transition: none !important; animation: none !important; }';
    document.head.appendChild(style);
  }

  /**
   * Resume animations
   */
  resumeAnimations() {
    const pausedStyle = document.getElementById('scroll-animations-paused');
    if (pausedStyle) {
      pausedStyle.remove();
    }
  }

  /**
   * Clean up observers and memory
   */
  destroy() {
    this.observers.forEach(observer => observer.disconnect());
    this.observers.clear();
    this.animatedElements.clear();
    this.isInitialized = false;
  }

  /**
   * Get animation statistics
   */
  getStats() {
    return {
      observersCount: this.observers.size,
      animatedElementsCount: this.animatedElements.size,
      isInitialized: this.isInitialized,
      supportsIntersectionObserver: 'IntersectionObserver' in window
    };
  }
}

// Create global instance
const scrollAnimations = new ScrollAnimations();

// Export for module usage
export default scrollAnimations;