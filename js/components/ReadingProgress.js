// ===================================
// Reading Progress Component
// ===================================

export class ReadingProgress {
  constructor(options = {}) {
    this.options = {
      target: document.body,
      showOnScroll: true,
      hideOnTop: true,
      ...options
    };
    
    this.progressBar = null;
    this.isVisible = false;
    
    this.init();
  }
  
  init() {
    this.createProgressBar();
    this.setupEventListeners();
  }
  
  createProgressBar() {
    this.progressBar = document.querySelector('.reading-progress-bar');
    
    if (!this.progressBar) {
      const container = document.createElement('div');
      container.className = 'reading-progress';
      
      this.progressBar = document.createElement('div');
      this.progressBar.className = 'reading-progress-bar';
      
      container.appendChild(this.progressBar);
      document.body.appendChild(container);
    }
  }
  
  setupEventListeners() {
    let ticking = false;
    
    const updateProgress = () => {
      const scrollTop = window.pageYOffset;
      const documentHeight = this.options.target.scrollHeight - window.innerHeight;
      const scrollPercent = (scrollTop / documentHeight) * 100;
      
      // Update progress bar width
      this.progressBar.style.width = `${Math.min(100, Math.max(0, scrollPercent))}%`;
      
      // Show/hide based on scroll position
      if (this.options.hideOnTop && scrollTop < 100) {
        this.hide();
      } else {
        this.show();
      }
      
      ticking = false;
    };
    
    const requestTick = () => {
      if (!ticking) {
        requestAnimationFrame(updateProgress);
        ticking = true;
      }
    };
    
    window.addEventListener('scroll', requestTick);
    window.addEventListener('resize', requestTick);
    
    // Initial update
    updateProgress();
  }
  
  show() {
    if (!this.isVisible) {
      this.isVisible = true;
      this.progressBar.parentElement.style.opacity = '1';
    }
  }
  
  hide() {
    if (this.isVisible) {
      this.isVisible = false;
      this.progressBar.parentElement.style.opacity = '0';
    }
  }
  
  setProgress(percent) {
    this.progressBar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  }
  
  reset() {
    this.progressBar.style.width = '0%';
  }
  
  update() {
    // Force update - useful after content changes
    window.dispatchEvent(new Event('scroll'));
  }
}