// ===================================
// Scroll Reveal Utility
// ===================================

export class ScrollReveal {
  constructor(options = {}) {
    this.options = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px',
      animationClass: 'animate-fadeInUp',
      triggerClass: 'reveal',
      activeClass: 'active',
      once: true,
      delay: 0,
      duration: 600,
      ...options
    };
    
    this.observer = null;
    this.elements = [];
    
    this.init();
  }
  
  init() {
    if (!window.IntersectionObserver) {
      // Fallback for browsers without IntersectionObserver
      this.fallbackInit();
      return;
    }
    
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.reveal(entry.target);
          
          if (this.options.once) {
            this.observer.unobserve(entry.target);
          }
        } else if (!this.options.once) {
          this.hide(entry.target);
        }
      });
    }, {
      threshold: this.options.threshold,
      rootMargin: this.options.rootMargin
    });
    
    this.observeElements();
  }
  
  fallbackInit() {
    // Simple fallback that reveals all elements immediately
    this.getAllElements().forEach(element => {
      this.reveal(element);
    });
  }
  
  observeElements() {
    this.getAllElements().forEach(element => {
      this.observer.observe(element);
      this.elements.push(element);
    });
  }
  
  getAllElements() {
    return Array.from(document.querySelectorAll(`.${this.options.triggerClass}`));
  }
  
  reveal(element) {
    const delay = this.getElementDelay(element);
    
    setTimeout(() => {
      element.classList.add(this.options.activeClass);
      element.classList.add(this.options.animationClass);
      
      // Custom reveal event
      element.dispatchEvent(new CustomEvent('revealed', {
        detail: { element }
      }));
    }, delay);
  }
  
  hide(element) {
    element.classList.remove(this.options.activeClass);
    element.classList.remove(this.options.animationClass);
    
    // Custom hide event
    element.dispatchEvent(new CustomEvent('hidden', {
      detail: { element }
    }));
  }
  
  getElementDelay(element) {
    // Check for custom delay on element
    const customDelay = element.dataset.delay;
    if (customDelay !== undefined) {
      return parseInt(customDelay, 10);
    }
    
    return this.options.delay;
  }
  
  addElement(element) {
    if (!element.classList.contains(this.options.triggerClass)) {
      element.classList.add(this.options.triggerClass);
    }
    
    if (this.observer) {
      this.observer.observe(element);
    } else {
      this.reveal(element);
    }
    
    this.elements.push(element);
  }
  
  removeElement(element) {
    if (this.observer) {
      this.observer.unobserve(element);
    }
    
    const index = this.elements.indexOf(element);
    if (index > -1) {
      this.elements.splice(index, 1);
    }
  }
  
  refresh() {
    // Find new elements and observe them
    const newElements = this.getAllElements().filter(element => 
      !this.elements.includes(element)
    );
    
    newElements.forEach(element => {
      this.addElement(element);
    });
  }
  
  revealAll() {
    this.elements.forEach(element => {
      this.reveal(element);
    });
  }
  
  hideAll() {
    this.elements.forEach(element => {
      this.hide(element);
    });
  }
  
  destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    
    this.elements = [];
  }
  
  // Static methods for quick usage
  static init(options = {}) {
    return new ScrollReveal(options);
  }
  
  static reveal(selector) {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      element.classList.add('active', 'animate-fadeInUp');
    });
  }
  
  // Preset configurations
  static createStaggered(options = {}) {
    const staggerDelay = options.staggerDelay || 100;
    
    return new ScrollReveal({
      ...options,
      delay: 0 // We'll handle delay per element
    });
  }
  
  static createFromTop(options = {}) {
    return new ScrollReveal({
      animationClass: 'animate-fadeInDown',
      ...options
    });
  }
  
  static createFromLeft(options = {}) {
    return new ScrollReveal({
      animationClass: 'animate-fadeInLeft',
      ...options
    });
  }
  
  static createFromRight(options = {}) {
    return new ScrollReveal({
      animationClass: 'animate-fadeInRight',
      ...options
    });
  }
  
  static createScaleIn(options = {}) {
    return new ScrollReveal({
      animationClass: 'animate-scaleIn',
      ...options
    });
  }
}

// Global instance for easy access
let globalScrollReveal = null;

export function initScrollReveal(options = {}) {
  if (globalScrollReveal) {
    globalScrollReveal.destroy();
  }
  
  globalScrollReveal = ScrollReveal.init(options);
  return globalScrollReveal;
}

export function refreshScrollReveal() {
  if (globalScrollReveal) {
    globalScrollReveal.refresh();
  }
}

export function destroyScrollReveal() {
  if (globalScrollReveal) {
    globalScrollReveal.destroy();
    globalScrollReveal = null;
  }
}

// Auto-initialize on DOM content loaded
if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    initScrollReveal();
  });
}