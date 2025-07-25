// ===================================
// Navigation Component
// ===================================

export class Navigation {
  constructor(options = {}) {
    this.options = options;
    this.currentCategory = 'all';
    this.mobileMenuOpen = false;
    
    this.init();
  }
  
  init() {
    this.setupDesktopNav();
    this.setupMobileNav();
    this.setupEventListeners();
  }
  
  setupDesktopNav() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const category = link.dataset.category || 'all';
        this.setActiveCategory(category);
      });
    });
  }
  
  setupMobileNav() {
    this.mobileMenuButton = document.querySelector('.mobile-menu-toggle');
    this.mobileMenu = document.querySelector('.mobile-menu');
    this.mobileMenuOverlay = document.querySelector('.mobile-menu-overlay');
    this.mobileMenuClose = document.querySelector('.mobile-menu-close');
    
    if (this.mobileMenuButton) {
      this.mobileMenuButton.addEventListener('click', () => {
        this.toggleMobileMenu();
      });
    }
    
    if (this.mobileMenuClose) {
      this.mobileMenuClose.addEventListener('click', () => {
        this.closeMobileMenu();
      });
    }
    
    if (this.mobileMenuOverlay) {
      this.mobileMenuOverlay.addEventListener('click', () => {
        this.closeMobileMenu();
      });
    }
    
    // Handle mobile nav links
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
    mobileNavLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const category = link.dataset.category || 'all';
        this.setActiveCategory(category);
        this.closeMobileMenu();
      });
    });
  }
  
  setupEventListeners() {
    // Handle escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.mobileMenuOpen) {
        this.closeMobileMenu();
      }
    });
    
    // Handle window resize
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && this.mobileMenuOpen) {
        this.closeMobileMenu();
      }
    });
    
    // Handle sticky header on scroll
    this.handleStickyHeader();
  }
  
  handleStickyHeader() {
    const header = document.querySelector('.header');
    const topBar = document.querySelector('.top-bar');
    let lastScrollY = window.scrollY;
    let ticking = false;
    
    const updateHeader = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY > 100) {
        header.classList.add('header-scrolled');
        
        if (currentScrollY > lastScrollY && currentScrollY > 200) {
          // Scrolling down
          header.classList.add('header-hidden');
        } else {
          // Scrolling up
          header.classList.remove('header-hidden');
        }
      } else {
        header.classList.remove('header-scrolled', 'header-hidden');
      }
      
      lastScrollY = currentScrollY;
      ticking = false;
    };
    
    const requestTick = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    };
    
    window.addEventListener('scroll', requestTick);
  }
  
  setActiveCategory(category) {
    this.currentCategory = category;
    
    // Update desktop nav
    document.querySelectorAll('.nav-link').forEach(link => {
      const linkCategory = link.dataset.category || 'all';
      link.classList.toggle('active', linkCategory === category);
    });
    
    // Update mobile nav
    document.querySelectorAll('.mobile-nav-link').forEach(link => {
      const linkCategory = link.dataset.category || 'all';
      link.classList.toggle('active', linkCategory === category);
    });
    
    // Call callback if provided
    if (this.options.onCategoryChange) {
      this.options.onCategoryChange(category);
    }
  }
  
  toggleMobileMenu() {
    this.mobileMenuOpen = !this.mobileMenuOpen;
    
    if (this.mobileMenuOpen) {
      this.openMobileMenu();
    } else {
      this.closeMobileMenu();
    }
  }
  
  openMobileMenu() {
    this.mobileMenuOpen = true;
    document.body.style.overflow = 'hidden';
    
    if (this.mobileMenu) {
      this.mobileMenu.classList.add('active');
    }
    
    if (this.mobileMenuOverlay) {
      this.mobileMenuOverlay.classList.add('active');
    }
    
    // Animate menu icon
    if (this.mobileMenuButton) {
      this.mobileMenuButton.classList.add('active');
    }
  }
  
  closeMobileMenu() {
    this.mobileMenuOpen = false;
    document.body.style.overflow = '';
    
    if (this.mobileMenu) {
      this.mobileMenu.classList.remove('active');
    }
    
    if (this.mobileMenuOverlay) {
      this.mobileMenuOverlay.classList.remove('active');
    }
    
    // Animate menu icon
    if (this.mobileMenuButton) {
      this.mobileMenuButton.classList.remove('active');
    }
  }
  
  // Create dropdown menu
  createDropdown(items, parentElement) {
    const dropdown = document.createElement('div');
    dropdown.className = 'nav-dropdown';
    
    items.forEach(item => {
      const link = document.createElement('a');
      link.href = item.href || '#';
      link.className = 'nav-dropdown-link';
      link.textContent = item.label;
      
      if (item.onClick) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          item.onClick();
        });
      }
      
      dropdown.appendChild(link);
    });
    
    parentElement.appendChild(dropdown);
    
    // Handle hover
    let hoverTimeout;
    
    parentElement.addEventListener('mouseenter', () => {
      clearTimeout(hoverTimeout);
      dropdown.classList.add('active');
    });
    
    parentElement.addEventListener('mouseleave', () => {
      hoverTimeout = setTimeout(() => {
        dropdown.classList.remove('active');
      }, 200);
    });
    
    dropdown.addEventListener('mouseenter', () => {
      clearTimeout(hoverTimeout);
    });
    
    dropdown.addEventListener('mouseleave', () => {
      hoverTimeout = setTimeout(() => {
        dropdown.classList.remove('active');
      }, 200);
    });
  }
  
  // Update breaking news ticker
  updateBreakingNews(news) {
    const ticker = document.querySelector('.breaking-news-ticker');
    if (!ticker) return;
    
    ticker.textContent = news;
    
    // Add animation
    ticker.classList.remove('animate-slideInLeft');
    void ticker.offsetWidth; // Force reflow
    ticker.classList.add('animate-slideInLeft');
  }
  
  // Show/hide navigation based on scroll
  setVisibility(visible) {
    const header = document.querySelector('.header');
    if (!header) return;
    
    if (visible) {
      header.classList.remove('header-hidden');
    } else {
      header.classList.add('header-hidden');
    }
  }
}