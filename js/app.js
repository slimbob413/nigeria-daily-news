// ===================================
// Nigeria Daily News - Main App with Clean Service Layer Architecture
// ===================================

import mockNewsService from './services/MockNewsService.js';
import newsRenderer from './services/NewsRenderer.js';
import errorHandler from './utils/ErrorHandler.js';
import loadingManager from './utils/LoadingManager.js';
import ImageLoader from './services/ImageLoader.js';
import scrollAnimations from './utils/ScrollAnimations.js';

class App {
  constructor() {
    this.state = {
      currentCategory: 'all',
      currentPage: 1,
      isLoading: false,
      hasMoreContent: true,
      searchQuery: '',
      sortOrder: 'latest'
    };
    
    this.newsService = mockNewsService;
    this.renderer = newsRenderer;
    this.errorHandler = errorHandler;
    this.loadingManager = loadingManager;
  }

  async init() {
    try {
      console.log('🚀 Initializing Nigeria Daily News App...');
      
      // Start global loading
      this.loadingManager.startLoading('app_init', {
        message: 'Loading Nigeria Daily News...',
        timeout: 10000
      });
      
      // Setup error handling context
      this.setupErrorContext();
      
      // Load initial content in parallel
      await this.loadInitialContent();
      
      // Setup event listeners
      this.setupEventListeners();
      
      // Setup mobile menu
      this.setupMobileMenu();
      
      // Update current date
      this.renderer.updateCurrentDate();
      
      // Complete initialization
      this.loadingManager.finishLoading('app_init');
      
      // Hide loading screen
      this.hideGlobalLoading();
      
      // Initialize page load animations
      setTimeout(() => {
        scrollAnimations.addPageLoadAnimations();
      }, 300);
      
      console.log('✅ App initialized successfully');
      
    } catch (error) {
      console.error('❌ App initialization failed:', error);
      this.hideGlobalLoading();
      this.showInitializationError(error);
      
      // Don't recursively call errorHandler.handleError during init
      // Just log the error and show fallback UI
    }
  }

  /**
   * Hide global loading screen
   */
  hideGlobalLoading() {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
      loadingScreen.classList.add('hidden');
    }
  }

  /**
   * Show initialization error
   */
  showInitializationError(error) {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
      loadingScreen.innerHTML = `
        <div class="error-state">
          <svg class="error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <h2>Failed to Load</h2>
          <p>Nigeria Daily News failed to initialize properly.</p>
          <p class="error-details">${error.message}</p>
          <button onclick="location.reload()" class="btn btn-primary">Refresh Page</button>
        </div>
      `;
      loadingScreen.classList.remove('hidden');
    }
  }

  /**
   * Setup error handling context
   */
  setupErrorContext() {
    this.errorHandler.errorCategories = {
      ...this.errorHandler.errorCategories,
      DATA_LOADING: 'data_loading',
      RENDERING: 'rendering'
    };
  }

  /**
   * Load all initial content in parallel
   */
  async loadInitialContent() {
    try {
      console.log('🔄 Loading initial content...');
      
      // Load content in parallel for better performance
      const [
        breakingNewsResult,
        navigationResult, 
        categoriesResult,
        featuredArticlesResult
      ] = await Promise.allSettled([
        this.loadBreakingNews(),
        this.loadNavigation(),
        this.loadCategories(), 
        this.loadFeaturedArticles()
      ]);
      
      // Check results and log any failures
      const initialResults = {
        breakingNews: breakingNewsResult.status,
        navigation: navigationResult.status,
        categories: categoriesResult.status,
        featuredArticles: featuredArticlesResult.status
      };
      console.log('📊 Initial loading results:', initialResults);
      
      // Load main articles and sidebar content in parallel
      const [
        articlesResult,
        sidebarResult,
        footerResult
      ] = await Promise.allSettled([
        this.loadArticles(),
        this.loadSidebarContent(),
        this.loadFooter()
      ]);
      
      // Check secondary results
      const secondaryResults = {
        articles: articlesResult.status,
        sidebar: sidebarResult.status,
        footer: footerResult.status
      };
      console.log('📊 Secondary loading results:', secondaryResults);
      
      // Log any specific errors
      [breakingNewsResult, navigationResult, categoriesResult, featuredArticlesResult, 
       articlesResult, sidebarResult, footerResult].forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`❌ Loading failed for operation ${index}:`, result.reason);
        }
      });
      
      console.log('📄 Initial content loading completed');
      
    } catch (error) {
      console.error('❌ Critical error in loadInitialContent:', error);
      throw new Error(`Failed to load initial content: ${error.message}`);
    }
  }

  /**
   * Load breaking news
   */
  async loadBreakingNews() {
    try {
      const response = await this.newsService.getBreakingNews();
      this.renderer.renderBreakingNews(response.breakingNews);
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'load_breaking_news',
        silent: true
      });
    }
  }

  /**
   * Load navigation
   */
  async loadNavigation() {
    try {
      const response = await this.newsService.getNavigation();
      this.renderer.renderNavigation(response.navigationItems);
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'load_navigation',
        recovery: () => this.loadNavigation()
      });
    }
  }

  /**
   * Load categories for filters
   */
  async loadCategories() {
    try {
      const response = await this.newsService.getCategories();
      this.renderer.renderCategoryFilters(response.categories);
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'load_categories',
        silent: true
      });
    }
  }

  /**
   * Load featured articles
   */
  async loadFeaturedArticles() {
    try {
      this.renderer.showLoading('featuredArticles', 'featured');
      const response = await this.newsService.getFeaturedArticles(3);
      this.renderer.renderFeaturedArticles(response.articles);
    } catch (error) {
      this.renderer.showError('featuredArticles', error, () => this.loadFeaturedArticles());
      this.errorHandler.handleError(error, {
        operation: 'load_featured_articles',
        recovery: () => this.loadFeaturedArticles()
      });
    } finally {
      this.renderer.hideLoading('featuredArticles');
    }
  }

  /**
   * Load main articles
   */
  async loadArticles(append = false) {
    try {
      if (!append) {
        this.renderer.showLoading('articlesGrid', 'articles');
      }
      
      const response = await this.newsService.getArticles({
        category: this.state.currentCategory,
        search: this.state.searchQuery,
        sort: this.state.sortOrder,
        page: this.state.currentPage,
        limit: 12
      });
      
      this.renderer.renderArticles(response.articles, append);
      this.state.hasMoreContent = response.pagination.hasNextPage;
      
      // Initialize enhanced image loading for new articles
      this.initializeImageLoading();
      
      // Initialize scroll animations for new content
      if (!append) {
        scrollAnimations.animateNewContent(document.getElementById('articlesGrid'));
      }
      
      if (!append) {
        this.renderer.hideLoading('articlesGrid');
        
        // Show empty state if no articles
        if (response.articles.length === 0) {
          const emptyContainer = document.getElementById('articlesGrid');
          this.renderer._showEmptyState(emptyContainer);
        }
      }
      
    } catch (error) {
      if (!append) {
        this.renderer.showError('articlesGrid', error, () => this.loadArticles());
      }
      this.errorHandler.handleError(error, {
        operation: 'load_articles',
        recovery: () => this.loadArticles(append)
      });
    }
  }

  /**
   * Load footer content
   */
  async loadFooter() {
    try {
      const response = await this.newsService.getFooterLinks();
      this.renderer.renderFooterLinks(response.footerLinks);
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'load_footer',
        silent: true
      });
    }
  }

  /**
   * Load sidebar content (most viewed articles and trending topics)
   */
  async loadSidebarContent() {
    try {
      const [mostViewedResponse, trendingResponse] = await Promise.allSettled([
        this.newsService.getMostViewedArticles(5),
        this.newsService.getTrendingTopics()
      ]);

      if (mostViewedResponse.status === 'fulfilled') {
        this.renderer.renderMostViewed(mostViewedResponse.value.articles);
      }

      if (trendingResponse.status === 'fulfilled') {
        this.renderer.renderTrendingTopics(trendingResponse.value.topics);
      }
      
      console.log('📊 Sidebar content loaded successfully');
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'load_sidebar',
        silent: true
      });
    }
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Article interactions
    document.addEventListener('click', this.handleDocumentClick.bind(this));
    
    // Search functionality
    this.setupSearchEvents();
    
    // Category filters
    this.setupCategoryFilters();
    
    // Sort dropdown
    this.setupSortEvents();
    
    // Newsletter form
    this.setupNewsletterForm();
    
    // Load more functionality
    this.setupLoadMoreEvents();
    
    // Window events
    window.addEventListener('resize', this.debounce(() => {
      this.renderer.updateCurrentDate();
    }, 250));
    
    // Keyboard shortcuts
    document.addEventListener('keydown', this.handleKeyboardShortcuts.bind(this));
    
    console.log('📡 Event listeners setup complete');
  }

  /**
   * Handle document click events
   */
  handleDocumentClick(e) {
    // Article card clicks
    const newsCard = e.target.closest('.news-card, .featured-card');
    if (newsCard && !e.target.closest('.card-actions')) {
      const articleId = newsCard.dataset.articleId;
      if (articleId) {
        this.openArticle(articleId);
      }
    }
    
    // Bookmark clicks
    if (e.target.closest('.bookmark-btn')) {
      e.stopPropagation();
      const articleId = e.target.closest('.news-card, .featured-card').dataset.articleId;
      this.toggleBookmark(articleId);
    }
    
    // Share clicks
    if (e.target.closest('.share-btn')) {
      e.stopPropagation();
      const articleId = e.target.closest('.news-card, .featured-card').dataset.articleId;
      this.shareArticle(articleId);
    }
    
    // Navigation clicks
    if (e.target.closest('.nav-link')) {
      e.preventDefault();
      const categoryId = e.target.closest('.nav-link').dataset.category;
      if (categoryId) {
        this.handleCategoryChange(categoryId);
      }
    }
  }

  /**
   * Setup search events
   */
  setupSearchEvents() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    
    let searchTimeout;
    let suggestionsContainer;
    
    // Create suggestions container
    const searchContainer = searchInput.closest('.search-container');
    if (searchContainer) {
      suggestionsContainer = document.createElement('div');
      suggestionsContainer.className = 'search-suggestions-container hidden';
      searchContainer.appendChild(suggestionsContainer);
    }
    
    // Search input events
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      
      // Clear previous timeout
      clearTimeout(searchTimeout);
      
      if (query.length >= 2) {
        // Show suggestions after delay
        searchTimeout = setTimeout(async () => {
          try {
            const response = await this.newsService.getSearchSuggestions(query);
            if (suggestionsContainer) {
              this.renderer.renderSearchSuggestions(response.suggestions, suggestionsContainer);
              suggestionsContainer.classList.remove('hidden');
            }
          } catch (error) {
            console.warn('Failed to load search suggestions:', error);
          }
        }, 300);
      } else {
        if (suggestionsContainer) {
          suggestionsContainer.classList.add('hidden');
        }
      }
    });
    
    // Search form submit
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleSearch(searchInput.value.trim());
        if (suggestionsContainer) {
          suggestionsContainer.classList.add('hidden');
        }
      }
    });
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-container') && suggestionsContainer) {
        suggestionsContainer.classList.add('hidden');
      }
    });
    
    // Handle suggestion clicks
    if (suggestionsContainer) {
      suggestionsContainer.addEventListener('click', (e) => {
        const suggestion = e.target.closest('.search-suggestion');
        if (suggestion) {
          const query = suggestion.dataset.suggestion;
          searchInput.value = query;
          this.handleSearch(query);
          suggestionsContainer.classList.add('hidden');
        }
      });
    }
    
    // Search button click handler
    const searchButton = document.querySelector('.search-button');
    if (searchButton) {
      searchButton.addEventListener('click', (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        if (query.length >= 2) {
          this.handleSearch(query);
          if (suggestionsContainer) {
            suggestionsContainer.classList.add('hidden');
          }
        }
      });
    }
  }

  /**
   * Setup category filter events
   */
  setupCategoryFilters() {
    document.addEventListener('click', (e) => {
      // Handle main category buttons
      if (e.target.closest('.category-btn')) {
        const filterBtn = e.target.closest('.category-btn');
        const category = filterBtn.dataset.category;
        if (category) {
          this.handleCategoryChange(category);
        }
      }
      
      // Handle header navigation links
      if (e.target.closest('.nav-link[data-category]')) {
        e.preventDefault();
        const navLink = e.target.closest('.nav-link[data-category]');
        const category = navLink.dataset.category;
        if (category) {
          this.handleCategoryChange(category);
          // Update nav link active state
          this.updateNavActiveState(category);
        }
      }
      
      // Handle footer category links
      if (e.target.closest('.footer-link[data-category]')) {
        e.preventDefault();
        const footerLink = e.target.closest('.footer-link[data-category]');
        const category = footerLink.dataset.category;
        if (category) {
          // Scroll to top and change category
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(() => {
            this.handleCategoryChange(category);
            this.updateNavActiveState(category);
          }, 500);
        }
      }
    });
  }

  /**
   * Update navigation active state
   */
  updateNavActiveState(category) {
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.category === category);
    });
  }

  /**
   * Setup sort events
   */
  setupSortEvents() {
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.handleSortChange(e.target.value);
      });
    }
  }

  /**
   * Setup newsletter form
   */
  setupNewsletterForm() {
    const newsletterForm = document.getElementById('newsletterForm');
    if (newsletterForm) {
      newsletterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = new FormData(e.target).get('email');
        if (email) {
          await this.handleNewsletterSubmit(email);
        }
      });
    }
  }

  /**
   * Setup load more events
   */
  setupLoadMoreEvents() {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', () => {
        this.loadMoreArticles();
      });
    }
    
    // Infinite scroll
    window.addEventListener('scroll', this.debounce(() => {
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
      const scrollPercentage = scrollTop / (scrollHeight - clientHeight);
      
      if (scrollPercentage > 0.8 && this.state.hasMoreContent && !this.state.isLoading) {
        this.loadMoreArticles();
      }
    }, 100));
  }

  /**
   * Load more articles (pagination)
   */
  async loadMoreArticles() {
    if (this.state.isLoading || !this.state.hasMoreContent) return;
    
    try {
      this.state.isLoading = true;
      this.state.currentPage++;
      
      // Update load more button state
      const loadMoreBtn = document.getElementById('loadMoreBtn');
      if (loadMoreBtn) {
        loadMoreBtn.classList.add('loading');
        const spinner = loadMoreBtn.querySelector('.spinner');
        if (spinner) spinner.classList.remove('hidden');
      }
      
      await this.loadArticles(true); // append = true
      
    } catch (error) {
      this.state.currentPage--; // Revert page increment on error
      this.errorHandler.handleError(error, {
        operation: 'load_more_articles',
        recovery: () => this.loadMoreArticles()
      });
    } finally {
      this.state.isLoading = false;
      
      // Reset load more button state
      const loadMoreBtn = document.getElementById('loadMoreBtn');
      if (loadMoreBtn) {
        loadMoreBtn.classList.remove('loading');
        const spinner = loadMoreBtn.querySelector('.spinner');
        if (spinner) spinner.classList.add('hidden');
        
        // Hide button if no more content
        if (!this.state.hasMoreContent) {
          loadMoreBtn.style.display = 'none';
        }
      }
    }
  }

  /**
   * Open article in modal
   */
  async openArticle(articleId) {
    try {
      // Show loading state
      const modalContainer = document.getElementById('articleModal');
      if (modalContainer) {
        modalContainer.classList.remove('hidden');
        const modalBody = document.getElementById('modalBody');
        if (modalBody) {
          modalBody.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
        }
      }
      
      const response = await this.newsService.getArticle(articleId);
      const article = response.article;
      
      // Update modal content
      const modalTitle = document.getElementById('modalTitle');
      const modalBody = document.getElementById('modalBody');
      
      if (modalTitle) modalTitle.textContent = article.title;
      if (modalBody) {
        modalBody.innerHTML = this.createArticleModalContent(article);
      }
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'open_article',
        context: `Opening article ${articleId}`,
        recovery: () => this.openArticle(articleId)
      });
      
      // Hide modal on error
      const modalContainer = document.getElementById('articleModal');
      if (modalContainer) {
        modalContainer.classList.add('hidden');
      }
    }
  }

  /**
   * Create article modal content
   */
  createArticleModalContent(article) {
    const timeAgo = this.renderer._getTimeAgo(article.publishedAt);
    const authorDetails = article.authorDetails || {};
    
    return `
      <div class="article-modal-content">
        <div class="article-meta">
          <span class="category-badge category-${article.category}">${article.category}</span>
          <span class="article-location">${article.location}</span>
          <span class="article-date">${timeAgo}</span>
          <span class="read-time">${article.readTime} min read</span>
        </div>
        
        <div class="article-author">
          <img src="${authorDetails.avatar || '/images/default-avatar.png'}" 
               alt="${authorDetails.name || 'Author'}" 
               class="author-avatar">
          <div class="author-info">
            <div class="author-name">${authorDetails.name || 'Unknown Author'}</div>
            <div class="author-bio">${authorDetails.bio || ''}</div>
          </div>
        </div>
        
        <img src="${article.image}" alt="${article.title}" class="article-image">
        
        <div class="article-content">
          ${article.content}
        </div>
        
        <div class="article-tags">
          ${article.tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
        </div>
        
        <div class="article-actions">
          <button class="btn btn-primary share-btn" data-article-id="${article.id}">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"></path>
            </svg>
            Share Article
          </button>
          <button class="btn btn-secondary bookmark-btn" data-article-id="${article.id}">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path>
            </svg>
            Bookmark
          </button>
        </div>
      </div>
    `;
  }

  /**
   * Toggle bookmark for article
   */
  toggleBookmark(articleId) {
    try {
      const savedArticles = JSON.parse(localStorage.getItem('savedArticles') || '[]');
      const index = savedArticles.indexOf(articleId);
      
      if (index > -1) {
        savedArticles.splice(index, 1);
        this.showToast('Article removed from bookmarks', 'info');
      } else {
        savedArticles.push(articleId);
        this.showToast('Article bookmarked successfully', 'success');
      }
      
      localStorage.setItem('savedArticles', JSON.stringify(savedArticles));
      this.updateBookmarkButtons(articleId);
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'toggle_bookmark',
        context: `Toggling bookmark for article ${articleId}`
      });
    }
  }

  /**
   * Update bookmark button states
   */
  updateBookmarkButtons(articleId) {
    const buttons = document.querySelectorAll(`[data-article-id="${articleId}"] .bookmark-btn`);
    const isBookmarked = this.isArticleBookmarked(articleId);
    
    buttons.forEach(button => {
      const icon = button.querySelector('svg');
      if (icon) {
        icon.setAttribute('fill', isBookmarked ? 'currentColor' : 'none');
      }
      button.setAttribute('aria-pressed', isBookmarked.toString());
    });
  }

  /**
   * Check if article is bookmarked
   */
  isArticleBookmarked(articleId) {
    try {
      const savedArticles = JSON.parse(localStorage.getItem('savedArticles') || '[]');
      return savedArticles.includes(articleId);
    } catch (error) {
      return false;
    }
  }

  /**
   * Share article
   */
  async shareArticle(articleId) {
    try {
      const response = await this.newsService.getArticle(articleId);
      const article = response.article;
      
      const shareData = {
        title: article.title,
        text: article.excerpt,
        url: `${window.location.origin}/#article/${article.slug}`
      };
      
      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        this.showToast('Article shared successfully', 'success');
      } else {
        // Fallback: Copy to clipboard
        await navigator.clipboard.writeText(shareData.url);
        this.showToast('Article link copied to clipboard', 'success');
      }
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'share_article',
        context: `Sharing article ${articleId}`
      });
    }
  }

  /**
   * Handle category change
   */
  async handleCategoryChange(category) {
    if (this.state.currentCategory === category) return;
    
    try {
      this.state.currentCategory = category;
      this.state.currentPage = 1;
      this.state.searchQuery = '';
      this.state.hasMoreContent = true;
      
      // Update active category button
      document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.category === category);
        btn.setAttribute('aria-pressed', (btn.dataset.category === category).toString());
      });
      
      // Clear search input
      const searchInput = document.getElementById('searchInput');
      if (searchInput) searchInput.value = '';
      
      // Reload articles
      await this.loadArticles();
      
      console.log(`📂 Category changed to: ${category}`);
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'category_change',
        context: `Changing to category ${category}`,
        recovery: () => this.handleCategoryChange(category)
      });
    }
  }

  /**
   * Handle search
   */
  async handleSearch(query) {
    if (!query || query.trim().length < 2) {
      console.warn('Search query too short:', query);
      return;
    }
    
    try {
      this.state.searchQuery = query.trim();
      this.state.currentPage = 1;
      this.state.hasMoreContent = true;
      
      // Clear category filters
      document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.remove('active');
        btn.setAttribute('aria-pressed', 'false');
      });
      
      // Reload articles with search
      await this.loadArticles();
      
      console.log(`🔍 Search performed: "${query}"`);
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'search',
        context: `Searching for "${query}"`,
        recovery: () => this.handleSearch(query)
      });
    }
  }

  /**
   * Handle sort change
   */
  async handleSortChange(sortOrder) {
    if (this.state.sortOrder === sortOrder) return;
    
    try {
      this.state.sortOrder = sortOrder;
      this.state.currentPage = 1;
      this.state.hasMoreContent = true;
      
      await this.loadArticles();
      
      console.log(`📊 Sort order changed to: ${sortOrder}`);
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'sort_change',
        context: `Changing sort to ${sortOrder}`,
        recovery: () => this.handleSortChange(sortOrder)
      });
    }
  }

  /**
   * Handle newsletter submission
   */
  async handleNewsletterSubmit(email) {
    try {
      const submitBtn = document.querySelector('#newsletterForm button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('loading');
      }
      
      const response = await this.newsService.subscribeNewsletter(email);
      
      if (response.success) {
        this.showToast(response.message, 'success');
        
        // Reset form
        const form = document.getElementById('newsletterForm');
        if (form) form.reset();
      }
      
    } catch (error) {
      this.errorHandler.handleError(error, {
        operation: 'newsletter_submit',
        context: `Newsletter subscription for ${email}`
      });
    } finally {
      const submitBtn = document.querySelector('#newsletterForm button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('loading');
      }
    }
  }

  /**
   * Handle keyboard shortcuts
   */
  handleKeyboardShortcuts(e) {
    // Escape: Close modal
    if (e.key === 'Escape') {
      const modal = document.getElementById('articleModal');
      if (modal && !modal.classList.contains('hidden')) {
        modal.classList.add('hidden');
      }
    }
    
    // Ctrl/Cmd + K: Focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      const searchInput = document.getElementById('searchInput');
      if (searchInput) {
        searchInput.focus();
      }
    }
  }

  /**
   * Setup modal close functionality
   */
  setupModalEvents() {
    const modal = document.getElementById('articleModal');
    const modalClose = document.getElementById('modalClose');
    const modalOverlay = modal?.querySelector('.modal-overlay');
    
    if (modalClose) {
      modalClose.addEventListener('click', () => {
        modal.classList.add('hidden');
      });
    }
    
    if (modalOverlay) {
      modalOverlay.addEventListener('click', () => {
        modal.classList.add('hidden');
      });
    }
  }

  /**
   * Setup mobile menu functionality
   */
  setupMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuClose = document.getElementById('mobileMenuClose');
    const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');

    if (mobileMenuToggle && mobileMenu) {
      mobileMenuToggle.addEventListener('click', () => {
        mobileMenu.classList.toggle('active');
        if (mobileMenuOverlay) {
          mobileMenuOverlay.classList.toggle('hidden');
        }
      });
    }

    if (mobileMenuClose) {
      mobileMenuClose.addEventListener('click', () => {
        mobileMenu.classList.remove('active');
        if (mobileMenuOverlay) {
          mobileMenuOverlay.classList.add('hidden');
        }
      });
    }

    if (mobileMenuOverlay) {
      mobileMenuOverlay.addEventListener('click', () => {
        mobileMenu.classList.remove('active');
        mobileMenuOverlay.classList.add('hidden');
      });
    }
  }

  /**
   * Show toast notification
   */
  showToast(message, type = 'info') {
    // Simple toast implementation
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-slide-in`;
    toast.innerHTML = `
      <div class="toast-content">
        <span class="toast-message">${message}</span>
        <button class="toast-close" aria-label="Close notification">×</button>
      </div>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      toast.classList.add('animate-slide-out');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 5000);
    
    // Manual close
    const closeBtn = toast.querySelector('.toast-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        toast.classList.add('animate-slide-out');
        setTimeout(() => {
          if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
          }
        }, 300);
      });
    }
  }

  /**
   * Debounce utility function
   */
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Initialize enhanced image loading for all lazy load images
   */
  initializeImageLoading() {
    const imageLoader = new ImageLoader();
    
    // Setup lazy loading for article images
    const articleImages = document.querySelectorAll('.news-card-image img.lazy-load');
    articleImages.forEach(img => {
      imageLoader.setupLazyImage(img, {
        fallbackSrc: 'images/placeholder.svg',
        onLoad: (img) => {
          // Add fade-in animation
          img.style.opacity = '0';
          img.style.transition = 'opacity 0.3s ease';
          setTimeout(() => img.style.opacity = '1', 50);
        },
        onError: (img, error) => {
          console.warn('Failed to load article image:', error);
          img.src = 'images/placeholder.svg';
        }
      });
    });
    
    // Setup lazy loading for author avatars
    const avatarImages = document.querySelectorAll('.author-avatar img.lazy-load');
    avatarImages.forEach(img => {
      imageLoader.setupLazyImage(img, {
        fallbackSrc: 'images/avatar-placeholder.svg',
        onError: (img, error) => {
          console.warn('Failed to load avatar image:', error);
          img.src = 'images/avatar-placeholder.svg';
        }
      });
    });
    
    // Preload critical images for better UX
    const featuredImages = document.querySelectorAll('.featured-article-image img');
    featuredImages.forEach(img => {
      if (img.dataset.src || img.src) {
        imageLoader.loadImmediate(img, {
          fallbackSrc: 'images/placeholder.svg'
        });
      }
    });
  }

  /**
   * Get app health status
   */
  getHealthStatus() {
    return {
      status: 'healthy',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      state: this.state,
      loadingManager: this.loadingManager.getLoadingStats(),
      errorHandler: this.errorHandler.getErrorStats(),
      newsService: this.newsService.getCacheStats()
    };
  }
}

// Initialize modal close events when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // Initialize global app instance
  window.app = new App();
  
  // Setup modal close functionality early
  const modal = document.getElementById('articleModal');
  const modalClose = document.getElementById('modalClose');
  const modalOverlay = modal?.querySelector('.modal-overlay');
  
  if (modalClose) {
    modalClose.addEventListener('click', () => {
      modal.classList.add('hidden');
    });
  }
  
  if (modalOverlay) {
    modalOverlay.addEventListener('click', () => {
      modal.classList.add('hidden');
    });
  }
  
  // Initialize the app
  window.app.init();
  
  console.log('🇳🇬 Nigeria Daily News - Starting...');
});