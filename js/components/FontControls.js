// ===================================
// Font Controls Component
// ===================================

export class FontControls {
  constructor(options = {}) {
    this.options = {
      initialSize: 'medium',
      sizes: {
        small: { value: '14px', label: 'Small' },
        medium: { value: '16px', label: 'Medium' },
        large: { value: '18px', label: 'Large' },
        xlarge: { value: '20px', label: 'Extra Large' }
      },
      storageKey: 'font-size-preference',
      ...options
    };
    
    this.currentSize = this.options.initialSize;
    this.controls = [];
    
    this.init();
  }
  
  init() {
    this.loadSavedSize();
    this.findControls();
    this.setupEventListeners();
    this.updateUI();
    this.applyFontSize();
  }
  
  loadSavedSize() {
    try {
      const saved = localStorage.getItem(this.options.storageKey);
      if (saved && this.options.sizes[saved]) {
        this.currentSize = saved;
      }
    } catch (error) {
      console.warn('Failed to load font size preference:', error);
    }
  }
  
  findControls() {
    this.controls = Array.from(document.querySelectorAll('.font-control-btn'));
    
    if (this.controls.length === 0) {
      this.createControls();
    }
  }
  
  createControls() {
    const container = document.querySelector('.font-controls') || this.createContainer();
    
    Object.keys(this.options.sizes).forEach(size => {
      const button = document.createElement('button');
      button.className = 'font-control-btn';
      button.dataset.size = size;
      button.title = `${this.options.sizes[size].label} font`;
      button.textContent = 'A';
      
      // Visual size indication
      if (size === 'small') {
        button.style.fontSize = '12px';
      } else if (size === 'large') {
        button.style.fontSize = '16px';
      } else if (size === 'xlarge') {
        button.style.fontSize = '18px';
      }
      
      container.appendChild(button);
      this.controls.push(button);
    });
  }
  
  createContainer() {
    const container = document.createElement('div');
    container.className = 'font-controls no-print';
    
    // Find a good place to insert it
    const headerActions = document.querySelector('.header-actions');
    if (headerActions) {
      headerActions.appendChild(container);
    } else {
      document.body.appendChild(container);
    }
    
    return container;
  }
  
  setupEventListeners() {
    this.controls.forEach(button => {
      button.addEventListener('click', (e) => {
        e.preventDefault();
        const size = button.dataset.size;
        this.setSize(size);
      });
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case '-':
          case '_':
            e.preventDefault();
            this.decreaseSize();
            break;
          case '+':
          case '=':
            e.preventDefault();
            this.increaseSize();
            break;
          case '0':
            e.preventDefault();
            this.resetSize();
            break;
        }
      }
    });
  }
  
  setSize(size) {
    if (!this.options.sizes[size]) {
      console.warn(`Invalid font size: ${size}`);
      return;
    }
    
    this.currentSize = size;
    this.applyFontSize();
    this.updateUI();
    this.saveSize();
    
    // Call onChange callback
    if (this.options.onChange) {
      this.options.onChange(size);
    }
    
    // Dispatch custom event
    document.dispatchEvent(new CustomEvent('fontSizeChange', {
      detail: { size, value: this.options.sizes[size].value }
    }));
  }
  
  applyFontSize() {
    const fontSize = this.options.sizes[this.currentSize].value;
    document.documentElement.style.fontSize = fontSize;
    
    // Update CSS custom property for components that need it
    document.documentElement.style.setProperty('--font-size-base', fontSize);
  }
  
  updateUI() {
    this.controls.forEach(button => {
      const isActive = button.dataset.size === this.currentSize;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', isActive);
    });
  }
  
  saveSize() {
    try {
      localStorage.setItem(this.options.storageKey, this.currentSize);
    } catch (error) {
      console.warn('Failed to save font size preference:', error);
    }
  }
  
  getSize() {
    return this.currentSize;
  }
  
  getSizeValue() {
    return this.options.sizes[this.currentSize].value;
  }
  
  increaseSize() {
    const sizes = Object.keys(this.options.sizes);
    const currentIndex = sizes.indexOf(this.currentSize);
    
    if (currentIndex < sizes.length - 1) {
      this.setSize(sizes[currentIndex + 1]);
    }
  }
  
  decreaseSize() {
    const sizes = Object.keys(this.options.sizes);
    const currentIndex = sizes.indexOf(this.currentSize);
    
    if (currentIndex > 0) {
      this.setSize(sizes[currentIndex - 1]);
    }
  }
  
  resetSize() {
    this.setSize('medium');
  }
  
  // Static method for quick setup
  static init(options = {}) {
    return new FontControls(options);
  }
}