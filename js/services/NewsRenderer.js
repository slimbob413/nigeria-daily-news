// ===================================
// News Renderer - Dynamic Content Rendering Service
// ===================================

/**
 * NewsRenderer - Handles dynamic content rendering and DOM manipulation
 * Separates presentation logic from data fetching and business logic
 */
class NewsRenderer {
  constructor() {
    this.loadingStates = new Set();
    this.errorStates = new Map();
    this.renderingOptions = {
      lazyLoading: true,
      animations: true,
      accessibility: true
    };
  }

  /**
   * Show loading state for a container
   */
  showLoading(containerId, type = 'default') {
    const container = document.getElementById(containerId);
    if (!container) return;

    this.loadingStates.add(containerId);
    container.classList.add('loading');

    // Create loading content based on type
    let loadingHTML = '';
    
    switch (type) {
      case 'articles':
        loadingHTML = this._createArticleSkeletons(6);
        break;
      case 'featured':
        loadingHTML = this._createFeaturedSkeletons(3);
        break;
      case 'categories':
        loadingHTML = this._createCategorySkeletons(8);
        break;
      case 'search':
        loadingHTML = '<div class="search-loading"><div class="spinner"></div><p>Searching...</p></div>';
        break;
      default:
        loadingHTML = '<div class="loading-spinner"><div class="spinner"></div><p>Loading...</p></div>';
    }
    
    container.innerHTML = loadingHTML;
  }

  /**
   * Hide loading state
   */
  hideLoading(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    this.loadingStates.delete(containerId);
    container.classList.remove('loading');
  }

  /**
   * Show error state
   */
  showError(containerId, error, retryCallback = null) {
    const container = document.getElementById(containerId);
    if (!container) return;

    this.errorStates.set(containerId, { error, retryCallback });
    container.classList.add('error');

    const errorHTML = `
      <div class="error-state">
        <div class="error-content">
          <svg class="error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <h3>Something went wrong</h3>
          <p class="error-message">${error.message || 'An unexpected error occurred'}</p>
          ${retryCallback ? '<button class="btn btn-secondary error-retry-btn">Try Again</button>' : ''}
        </div>
      </div>
    `;
    
    container.innerHTML = errorHTML;

    // Add retry functionality
    if (retryCallback) {
      const retryBtn = container.querySelector('.error-retry-btn');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          this.hideError(containerId);
          retryCallback();
        });
      }
    }
  }

  /**
   * Hide error state
   */
  hideError(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    this.errorStates.delete(containerId);
    container.classList.remove('error');
  }

  /**
   * Render breaking news
   */
  renderBreakingNews(breakingNews) {
    const container = document.getElementById('breakingNews');
    if (!container || !breakingNews) return;

    const breakingHTML = `
      <div class="breaking-badge">BREAKING</div>
      <div class="breaking-content">
        <a href="${breakingNews.url}" class="breaking-link">
          ${breakingNews.title}
        </a>
      </div>
    `;
    
    container.innerHTML = breakingHTML;
    
    if (this.renderingOptions.animations) {
      container.classList.add('animate-fade-in');
    }
  }

  /**
   * Render navigation menu
   */
  renderNavigation(navigationItems) {
    const mainNav = document.getElementById('mainNavigation');
    const mobileNav = document.getElementById('mobileNavigation');
    
    if (!navigationItems?.length) return;

    const navHTML = navigationItems.map(item => `
      <a href="${item.href}" 
         class="nav-link ${item.active ? 'active' : ''}" 
         data-category="${item.id}"
         role="menuitem"
         aria-current="${item.active ? 'page' : 'false'}">
        ${item.name}
      </a>
    `).join('');

    if (mainNav) {
      mainNav.innerHTML = navHTML;
    }
    
    if (mobileNav) {
      mobileNav.innerHTML = navHTML;
    }
  }

  /**
   * Render category filters
   */
  renderCategoryFilters(categories) {
    const container = document.getElementById('categoryFilters');
    if (!container || !categories?.length) return;

    const filtersHTML = categories.map(category => `
      <button class="category-filter ${category.id === 'all' ? 'active' : ''}" 
              data-category="${category.id}"
              aria-pressed="${category.id === 'all' ? 'true' : 'false'}">
        ${category.name}
      </button>
    `).join('');
    
    container.innerHTML = filtersHTML;
  }

  /**
   * Render featured articles
   */
  renderFeaturedArticles(articles) {
    const container = document.getElementById('featuredArticles');
    if (!container || !articles?.length) return;

    const featuredHTML = articles.map((article, index) => {
      const isMainFeatured = index === 0;
      return this._createFeaturedArticleCard(article, isMainFeatured);
    }).join('');
    
    container.innerHTML = featuredHTML;
    
    if (this.renderingOptions.lazyLoading) {
      this._setupLazyLoading(container);
    }
  }

  /**
   * Render articles grid
   */
  renderArticles(articles, append = false) {
    const container = document.getElementById('articlesGrid');
    if (!container) return;

    if (articles?.length === 0) {
      this._showEmptyState(container);
      return;
    }

    const articlesHTML = articles.map(article => 
      this._createArticleCard(article)
    ).join('');
    
    if (append && container.innerHTML.trim()) {
      container.insertAdjacentHTML('beforeend', articlesHTML);
    } else {
      container.innerHTML = articlesHTML;
    }
    
    if (this.renderingOptions.lazyLoading) {
      this._setupLazyLoading(container);
    }
    
    if (this.renderingOptions.animations) {
      this._setupScrollAnimations(container);
    }
  }

  /**
   * Render footer links
   */
  renderFooterLinks(footerLinks) {
    const container = document.getElementById('footerLinks');
    if (!container || !footerLinks) return;

    const footerHTML = `
      <div class="footer-section">
        <h4>Categories</h4>
        <ul class="footer-links-list">
          ${footerLinks.categories?.map(link => `
            <li><a href="${link.href}" class="footer-link">${link.name}</a></li>
          `).join('') || ''}
        </ul>
      </div>
      <div class="footer-section">
        <h4>Company</h4>
        <ul class="footer-links-list">
          ${footerLinks.about?.map(link => `
            <li><a href="${link.href}" class="footer-link">${link.name}</a></li>
          `).join('') || ''}
        </ul>
      </div>
      <div class="footer-section">
        <h4>Contact</h4>
        <div class="footer-contact">
          <p><strong>Email:</strong> ${footerLinks.contact?.email || ''}</p>
          <p><strong>Phone:</strong> ${footerLinks.contact?.phone || ''}</p>
          <p><strong>Address:</strong> ${footerLinks.contact?.address || ''}</p>
        </div>
      </div>
    `;
    
    container.innerHTML = footerHTML;
  }

  /**
   * Update current date in top bar
   */
  updateCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    if (!dateElement) return;

    const now = new Date();
    const options = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    
    dateElement.textContent = now.toLocaleDateString('en-NG', options);
  }

  /**
   * Render search suggestions
   */
  renderSearchSuggestions(suggestions, container) {
    if (!container || !suggestions?.length) {
      if (container) container.innerHTML = '';
      return;
    }

    const suggestionsHTML = `
      <div class="search-suggestions">
        ${suggestions.map(suggestion => `
          <button class="search-suggestion" data-suggestion="${suggestion}">
            <svg class="suggestion-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            ${suggestion}
          </button>
        `).join('')}
      </div>
    `;
    
    container.innerHTML = suggestionsHTML;
  }

  /**
   * Create article card HTML
   */
  _createArticleCard(article) {
    const timeAgo = this._getTimeAgo(article.publishedAt);
    const authorDetails = article.authorDetails || {};
    
    return `
      <article class="news-card" data-article-id="${article.id}">
        ${article.breaking ? '<div class="breaking-badge">BREAKING</div>' : ''}
        <div class="card-image">
          <img src="${article.image}" 
               alt="${article.title}"
               class="article-image ${this.renderingOptions.lazyLoading ? 'lazy-load' : ''}"
               loading="lazy"
               onerror="this.src='images/placeholder.svg'">
          <div class="card-category">
            <span class="category-badge category-${article.category}">${article.category}</span>
          </div>
        </div>
        <div class="card-content">
          <h3 class="card-title">
            <a href="#article/${article.slug}" class="article-link">${article.title}</a>
          </h3>
          <p class="card-excerpt">${article.excerpt}</p>
          <div class="card-meta">
            <div class="author-info">
              <img src="${authorDetails.avatar || 'images/avatar-placeholder.svg'}" 
                   alt="${authorDetails.name || 'Author'}"
                   class="author-avatar"
                   onerror="this.src='images/avatar-placeholder.svg'">
              <div class="author-details">
                <span class="author-name">${authorDetails.name || 'Unknown Author'}</span>
                <div class="article-meta">
                  <span class="article-date">${timeAgo}</span>
                  <span class="separator">•</span>
                  <span class="read-time">${article.readTime} min read</span>
                  <span class="separator">•</span>
                  <span class="article-location">${article.location}</span>
                </div>
              </div>
            </div>
            <div class="card-actions">
              <button class="btn btn-icon bookmark-btn" 
                      data-article-id="${article.id}" 
                      aria-label="Bookmark article">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path>
                </svg>
              </button>
              <button class="btn btn-icon share-btn" 
                      data-article-id="${article.id}" 
                      aria-label="Share article">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  /**
   * Create featured article card HTML
   */
  _createFeaturedArticleCard(article, isMainFeatured = false) {
    const timeAgo = this._getTimeAgo(article.publishedAt);
    const authorDetails = article.authorDetails || {};
    const cardClass = isMainFeatured ? 'featured-main' : 'featured-secondary';
    
    return `
      <article class="featured-card ${cardClass}" data-article-id="${article.id}">
        ${article.breaking ? '<div class="breaking-badge">BREAKING</div>' : ''}
        <div class="featured-image">
          <img src="${article.image}" 
               alt="${article.title}"
               class="article-image ${this.renderingOptions.lazyLoading ? 'lazy-load' : ''}"
               loading="lazy"
               onerror="this.src='images/placeholder.svg'">
          <div class="featured-overlay">
            <div class="featured-content">
              <span class="category-badge category-${article.category}">${article.category}</span>
              <h2 class="featured-title">
                <a href="#article/${article.slug}" class="article-link">${article.title}</a>
              </h2>
              ${isMainFeatured ? `<p class="featured-excerpt">${article.excerpt}</p>` : ''}
              <div class="featured-meta">
                <div class="author-info">
                  <img src="${authorDetails.avatar || 'images/avatar-placeholder.svg'}" 
                       alt="${authorDetails.name || 'Author'}"
                       class="author-avatar"
                       onerror="this.src='images/avatar-placeholder.svg'">
                  <span class="author-name">${authorDetails.name || 'Unknown Author'}</span>
                </div>
                <div class="article-meta">
                  <span class="article-date">${timeAgo}</span>
                  <span class="separator">•</span>
                  <span class="read-time">${article.readTime} min read</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  /**
   * Create skeleton loading elements
   */
  _createArticleSkeletons(count = 6) {
    return Array(count).fill(0).map(() => `
      <div class="news-card skeleton">
        <div class="skeleton-image"></div>
        <div class="skeleton-content">
          <div class="skeleton-title"></div>
          <div class="skeleton-excerpt"></div>
          <div class="skeleton-meta"></div>
        </div>
      </div>
    `).join('');
  }

  _createFeaturedSkeletons(count = 3) {
    return Array(count).fill(0).map((_, index) => `
      <div class="featured-card ${index === 0 ? 'featured-main' : 'featured-secondary'} skeleton">
        <div class="skeleton-image featured-skeleton"></div>
      </div>
    `).join('');
  }

  _createCategorySkeletons(count = 8) {
    return Array(count).fill(0).map(() => `
      <div class="category-filter skeleton">
        <div class="skeleton-category"></div>
      </div>
    `).join('');
  }

  /**
   * Show empty state
   */
  _showEmptyState(container) {
    const emptyHTML = `
      <div class="empty-state">
        <div class="empty-state-content">
          <svg class="empty-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <h3>No articles found</h3>
          <p>Try adjusting your search or filter criteria</p>
        </div>
      </div>
    `;
    
    container.innerHTML = emptyHTML;
  }

  /**
   * Setup lazy loading for images
   */
  _setupLazyLoading(container) {
    if (!('IntersectionObserver' in window)) return;
    
    const images = container.querySelectorAll('.lazy-load');
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.classList.remove('lazy-load');
          imageObserver.unobserve(img);
        }
      });
    });
    
    images.forEach(img => imageObserver.observe(img));
  }

  /**
   * Setup scroll animations
   */
  _setupScrollAnimations(container) {
    if (!('IntersectionObserver' in window)) return;
    
    const cards = container.querySelectorAll('.news-card, .featured-card');
    const animationObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-slide-up');
        }
      });
    }, { rootMargin: '50px' });
    
    cards.forEach(card => animationObserver.observe(card));
  }

  /**
   * Get human-readable time ago string
   */
  _getTimeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    
    return date.toLocaleDateString('en-NG', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }

  /**
   * Update rendering options
   */
  setRenderingOptions(options) {
    this.renderingOptions = { ...this.renderingOptions, ...options };
  }

  /**
   * Clear all content and states
   */
  clear() {
    this.loadingStates.clear();
    this.errorStates.clear();
  }
}

// Create and export singleton instance
const newsRenderer = new NewsRenderer();
export default newsRenderer;

// Also export the class for testing purposes
export { NewsRenderer };