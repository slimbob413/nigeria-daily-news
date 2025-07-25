// ===================================
// Theme Toggle Component
// ===================================

export class ThemeToggle {
  constructor(options = {}) {
    this.options = {
      initialTheme: 'light',
      storageKey: 'theme-preference',
      ...options
    };
    
    this.currentTheme = this.options.initialTheme;
    this.element = null;
    
    this.init();
  }
  
  init() {
    this.loadTheme();
    this.createElement();
    this.applyTheme(this.currentTheme);
    this.setupEventListeners();
  }
  
  loadTheme() {
    // Check localStorage first
    const savedTheme = localStorage.getItem(this.options.storageKey);
    if (savedTheme) {
      this.currentTheme = savedTheme;
      return;
    }
    
    // Check system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      this.currentTheme = 'dark';
    } else {
      this.currentTheme = 'light';
    }
  }
  
  createElement() {
    // Find existing theme toggle or create one
    this.element = document.querySelector('.theme-toggle') || this.createToggleElement();
    
    this.updateToggleUI();
  }
  
  createToggleElement() {
    const toggle = document.createElement('button');
    toggle.className = 'theme-toggle';
    toggle.setAttribute('aria-label', 'Toggle dark mode');
    toggle.setAttribute('title', 'Toggle dark mode');
    
    toggle.innerHTML = `
      <div class="theme-toggle-slider">
        <svg class="theme-icon sun-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path>
        </svg>
        <svg class="theme-icon moon-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path>
        </svg>
      </div>
    `;
    
    // Find a good place to insert it (header actions area)
    const headerActions = document.querySelector('.header-actions') || 
                         document.querySelector('.header .container > div:last-child');
    
    if (headerActions) {
      headerActions.appendChild(toggle);
    } else {
      // Fallback: create a header actions container
      const header = document.querySelector('.header .container');
      if (header) {
        const actionsContainer = document.createElement('div');
        actionsContainer.className = 'header-actions flex items-center space-x-4';
        actionsContainer.appendChild(toggle);
        header.appendChild(actionsContainer);
      }
    }
    
    return toggle;
  }
  
  setupEventListeners() {
    this.element.addEventListener('click', () => {
      this.toggle();
    });
    
    // Listen for system theme changes
    if (window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      mediaQuery.addEventListener('change', (e) => {
        // Only auto-switch if user hasn't manually set a preference
        const hasManualPreference = localStorage.getItem(this.options.storageKey);
        if (!hasManualPreference) {
          this.setTheme(e.matches ? 'dark' : 'light');
        }
      });
    }
    
    // Keyboard support
    this.element.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.toggle();
      }
    });
  }
  
  toggle() {
    const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.setTheme(newTheme);
  }
  
  setTheme(theme) {
    if (theme === this.currentTheme) return;
    
    this.currentTheme = theme;
    this.applyTheme(theme);
    this.updateToggleUI();
    this.saveTheme(theme);
    
    // Call onChange callback
    if (this.options.onChange) {
      this.options.onChange(theme);
    }
    
    // Dispatch custom event
    document.dispatchEvent(new CustomEvent('themeChange', {
      detail: { theme }
    }));
  }
  
  applyTheme(theme) {
    // Update document attribute
    document.documentElement.setAttribute('data-theme', theme);
    
    // Update meta theme-color for mobile browsers
    this.updateMetaThemeColor(theme);
    
    // Add transition class for smooth transitions
    document.body.classList.add('theme-transitioning');
    
    setTimeout(() => {
      document.body.classList.remove('theme-transitioning');
    }, 300);
  }
  
  updateMetaThemeColor(theme) {
    let metaThemeColor = document.querySelector('meta[name=\"theme-color\"]');
    
    if (!metaThemeColor) {
      metaThemeColor = document.createElement('meta');
      metaThemeColor.name = 'theme-color';
      document.head.appendChild(metaThemeColor);
    }
    
    const colors = {
      light: '#ffffff',
      dark: '#0f172a'
    };
    
    metaThemeColor.content = colors[theme] || colors.light;
  }
  
  updateToggleUI() {
    if (!this.element) return;
    
    const isDark = this.currentTheme === 'dark';
    
    // Update aria-label
    this.element.setAttribute('aria-label', 
      isDark ? 'Switch to light mode' : 'Switch to dark mode'
    );
    
    this.element.setAttribute('title', 
      isDark ? 'Switch to light mode' : 'Switch to dark mode'
    );
    
    // Update icons visibility
    const sunIcon = this.element.querySelector('.sun-icon');
    const moonIcon = this.element.querySelector('.moon-icon');
    
    if (sunIcon && moonIcon) {
      if (isDark) {
        sunIcon.style.opacity = '1';
        moonIcon.style.opacity = '0';
      } else {
        sunIcon.style.opacity = '0';
        moonIcon.style.opacity = '1';
      }
    }
    
    // Update toggle switch state
    this.element.classList.toggle('dark', isDark);
  }
  
  saveTheme(theme) {
    try {
      localStorage.setItem(this.options.storageKey, theme);
    } catch (error) {
      console.warn('Failed to save theme preference:', error);
    }
  }
  
  getTheme() {
    return this.currentTheme;
  }
  
  // Auto-detect system theme
  static getSystemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }
  
  // Create simple toggle for other components
  static createSimpleToggle(container, options = {}) {
    const toggle = new ThemeToggle(options);
    
    if (container && toggle.element.parentNode !== container) {
      container.appendChild(toggle.element);
    }
    
    return toggle;
  }
  
  // Batch theme updates for performance
  static batchThemeUpdate(callback) {
    document.body.classList.add('theme-updating');
    
    if (callback) {
      callback();
    }
    
    requestAnimationFrame(() => {
      document.body.classList.remove('theme-updating');
    });
  }
  
  // Theme-aware image loading
  static getThemedImageSrc(lightSrc, darkSrc) {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    return currentTheme === 'dark' ? darkSrc : lightSrc;
  }
  
  // Update all themed elements
  updateThemedElements() {
    const themedElements = document.querySelectorAll('[data-theme-light], [data-theme-dark]');
    
    themedElements.forEach(element => {
      const lightValue = element.dataset.themeLight;
      const darkValue = element.dataset.themeDark;
      
      if (lightValue && darkValue) {
        const value = this.currentTheme === 'dark' ? darkValue : lightValue;
        
        // Update based on element type
        if (element.tagName === 'IMG') {
          element.src = value;
        } else if (element.style.backgroundImage !== undefined) {
          element.style.backgroundImage = `url(${value})`;
        } else {
          element.textContent = value;
        }
      }
    });
  }
  
  // Preload theme assets
  preloadThemeAssets() {
    const images = document.querySelectorAll('img[data-theme-light], img[data-theme-dark]');
    
    images.forEach(img => {
      const lightSrc = img.dataset.themeLight;
      const darkSrc = img.dataset.themeDark;
      
      if (lightSrc && darkSrc) {
        // Preload both theme variants
        [lightSrc, darkSrc].forEach(src => {
          const link = document.createElement('link');
          link.rel = 'preload';
          link.href = src;
          link.as = 'image';
          document.head.appendChild(link);
        });
      }
    });
  }
}