// ===================================
// Article Page - Dynamic Content Loading
// ===================================

import mockNewsService from './services/MockNewsService.js';
import newsRenderer from './services/NewsRenderer.js';
import errorHandler from './utils/ErrorHandler.js';

class ArticlePage {
  constructor() {
    this.newsService = mockNewsService;
    this.renderer = newsRenderer;
    this.errorHandler = errorHandler;
    this.currentArticle = null;
    this.articleId = null;
  }

  async init() {
    try {
      console.log('🚀 Initializing Article Page...');
      
      // Get article ID from URL parameters
      this.articleId = this.getArticleIdFromUrl();
      
      if (!this.articleId) {
        throw new Error('No article ID provided');
      }

      // Start global loading
      this.showLoading();
      
      // Load article content
      await this.loadArticle();
      
      // Load sidebar content
      await this.loadSidebarContent();
      
      // Setup event listeners
      this.setupEventListeners();
      
      // Hide loading screen
      this.hideLoading();
      
      console.log('✅ Article page initialized successfully');
      
    } catch (error) {
      console.error('❌ Article page initialization failed:', error);
      this.showError(error);
    }
  }

  /**
   * Get article ID from URL parameters
   */
  getArticleIdFromUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const articleId = urlParams.get('id');
    
    // If no ID in search params, try to get from hash
    if (!articleId) {
      const hash = window.location.hash;
      const match = hash.match(/#article\/(.+)/);
      return match ? match[1] : null;
    }
    
    return articleId;
  }

  /**
   * Load main article content
   */
  async loadArticle() {
    try {
      console.log(`📰 Loading article: ${this.articleId}`);
      
      const response = await this.newsService.getArticle(this.articleId);
      this.currentArticle = response.article;
      
      // Update page title
      document.title = `${this.currentArticle.title} - Nigeria Daily News`;
      
      // Update meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.content = this.currentArticle.excerpt;
      }
      
      // Render article content
      this.renderArticle();
      
      // Load related content
      await this.loadRelatedArticles();
      
    } catch (error) {
      throw new Error(`Failed to load article: ${error.message}`);
    }
  }

  /**
   * Render article content to page
   */
  renderArticle() {
    const article = this.currentArticle;
    
    // Update breadcrumb
    document.getElementById('articleCategory').textContent = article.category;
    
    // Update article header
    document.getElementById('articleCategoryBadge').textContent = article.category;
    document.getElementById('articleTitle').textContent = article.title;
    document.getElementById('articleExcerpt').textContent = article.excerpt;
    
    // Update article meta
    const authorDetails = article.authorDetails || {};
    document.getElementById('authorAvatar').src = authorDetails.avatar || 'images/avatar-placeholder.svg';
    document.getElementById('authorName').textContent = authorDetails.name || 'Unknown Author';
    document.getElementById('authorBio').textContent = authorDetails.bio || 'Staff Writer';
    
    // Update publish info
    document.getElementById('publishDate').textContent = this.formatDate(article.publishedAt);
    document.getElementById('readTime').textContent = `${article.readTime || 5} min read`;
    document.getElementById('articleViews').textContent = `${this.formatViews(article.views || 1234)} views`;
    
    // Update featured image
    document.getElementById('articleImage').src = article.image;
    document.getElementById('articleImage').alt = article.title;
    document.getElementById('imageCaption').textContent = article.imageCaption || article.title;
    
    // Render article body
    this.renderArticleBody(article.content);
    
    // Render tags
    this.renderTags(article.tags || []);
  }

  /**
   * Render article body content
   */
  renderArticleBody(content) {
    const bodyContainer = document.getElementById('articleBody');
    
    // If content is provided, use it; otherwise generate sample content
    if (content) {
      bodyContainer.innerHTML = content;
    } else {
      // Generate sample article content
      const sampleContent = this.generateSampleContent();
      bodyContainer.innerHTML = sampleContent;
    }
  }

  /**
   * Generate sample article content
   */
  generateSampleContent() {
    return `
      <p>In a significant development for Nigeria's economy, new policy measures are being implemented to address current challenges and promote sustainable growth. These initiatives represent a comprehensive approach to economic reform.</p>
      
      <h2>Key Policy Changes</h2>
      
      <p>The new policies focus on several critical areas including infrastructure development, digital transformation, and support for small and medium enterprises. Government officials emphasize that these measures are designed to create lasting positive impact.</p>
      
      <blockquote>
        "These reforms represent our commitment to building a stronger, more resilient economy that benefits all Nigerians," said a senior government official.
      </blockquote>
      
      <h3>Economic Impact</h3>
      
      <p>Analysts predict that the implementation of these policies could lead to significant improvements in various economic indicators. The focus on technology and innovation is particularly noteworthy as it aligns with global trends.</p>
      
      <ul>
        <li>Enhanced infrastructure development programs</li>
        <li>Increased support for technological innovation</li>
        <li>Strengthened regulatory frameworks</li>
        <li>Improved access to financial services</li>
      </ul>
      
      <h3>Looking Forward</h3>
      
      <p>The success of these initiatives will depend on effective implementation and continued stakeholder engagement. Regular monitoring and evaluation mechanisms have been established to ensure progress toward stated objectives.</p>
      
      <p>Citizens and businesses are encouraged to stay informed about these developments and participate in relevant programs. Additional information will be made available through official channels as implementation progresses.</p>
    `;
  }

  /**
   * Render article tags
   */
  renderTags(tags) {
    const tagsContainer = document.getElementById('articleTags');
    
    if (tags.length === 0) {
      // Generate sample tags based on article category
      tags = this.generateSampleTags();
    }
    
    const tagsHTML = tags.map(tag => `
      <a href="#topic/${tag.slug || tag.toLowerCase().replace(/\s+/g, '-')}" class="article-tag">${tag.name || tag}</a>
    `).join('');
    
    tagsContainer.innerHTML = tagsHTML;
  }

  /**
   * Generate sample tags
   */
  generateSampleTags() {
    const category = this.currentArticle.category.toLowerCase();
    const tagsByCategory = {
      politics: ['Government', 'Policy', 'Elections', 'Democracy'],
      business: ['Economy', 'Finance', 'Investment', 'Trade'],
      sports: ['Football', 'Athletics', 'Competition', 'Nigeria'],
      technology: ['Innovation', 'Digital', 'Tech', 'Development'],
      entertainment: ['Nollywood', 'Music', 'Culture', 'Events'],
      health: ['Healthcare', 'Medical', 'Wellness', 'Public Health']
    };
    
    return tagsByCategory[category] || ['News', 'Nigeria', 'Current Events'];
  }

  /**
   * Load related articles
   */
  async loadRelatedArticles() {
    try {
      const response = await this.newsService.getArticlesByCategory(this.currentArticle.category, { limit: 3 });
      const relatedArticles = response.articles.filter(article => article.id !== this.currentArticle.id).slice(0, 3);
      
      this.renderRelatedArticles(relatedArticles);
      
    } catch (error) {
      console.warn('Failed to load related articles:', error);
    }
  }

  /**
   * Render related articles in sidebar
   */
  renderRelatedArticles(articles) {
    const container = document.getElementById('relatedArticles');
    
    const articlesHTML = articles.map(article => `
      <div class="related-article-item" data-article-id="${article.id}">
        <img src="${article.image}" alt="${article.title}" class="related-article-image">
        <div class="related-article-content">
          <h4 class="related-article-title">
            <a href="article.html?id=${article.id}">${article.title}</a>
          </h4>
          <time class="related-article-date">${this.formatDate(article.publishedAt)}</time>
        </div>
      </div>
    `).join('');
    
    container.innerHTML = articlesHTML;
  }

  /**
   * Load sidebar content
   */
  async loadSidebarContent() {
    try {
      const [mostViewedResponse, moreArticlesResponse] = await Promise.allSettled([
        this.newsService.getMostViewedArticles(5),
        this.newsService.getArticles({ limit: 6 })
      ]);

      if (mostViewedResponse.status === 'fulfilled') {
        this.renderer.renderMostViewed(mostViewedResponse.value.articles);
      }

      if (moreArticlesResponse.status === 'fulfilled') {
        this.renderMoreArticles(moreArticlesResponse.value.articles);
      }
      
    } catch (error) {
      console.warn('Failed to load sidebar content:', error);
    }
  }

  /**
   * Render more articles section
   */
  renderMoreArticles(articles) {
    const container = document.getElementById('moreArticlesGrid');
    
    const articlesHTML = articles.slice(0, 6).map(article => `
      <article class="figma-news-card" data-article-id="${article.id}">
        <div class="figma-card-image image-container">
          <img src="${article.image}" alt="${article.title}" class="article-image">
          <div class="figma-card-category">${article.category}</div>
        </div>
        <div class="figma-card-content">
          <h3 class="figma-card-title">
            <a href="article.html?id=${article.id}" class="article-link">${article.title}</a>
          </h3>
          <p class="figma-card-excerpt">${article.excerpt}</p>
          <div class="figma-card-meta">
            <span class="card-date">${this.formatDate(article.publishedAt)}</span>
            <a href="article.html?id=${article.id}" class="figma-read-more">Read More</a>
          </div>
        </div>
      </article>
    `).join('');
    
    container.innerHTML = articlesHTML;
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Social share buttons
    document.querySelectorAll('.share-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.handleShareClick(e.target.closest('.share-btn'));
      });
    });

    // Related article clicks
    document.addEventListener('click', (e) => {
      const relatedItem = e.target.closest('.related-article-item');
      if (relatedItem) {
        const articleId = relatedItem.dataset.articleId;
        window.location.href = `article.html?id=${articleId}`;
      }
    });

    // Mobile menu
    this.setupMobileMenu();
  }

  /**
   * Handle social share clicks
   */
  handleShareClick(button) {
    const shareType = button.classList.contains('share-facebook') ? 'facebook' :
                     button.classList.contains('share-twitter') ? 'twitter' :
                     button.classList.contains('share-whatsapp') ? 'whatsapp' :
                     button.classList.contains('share-copy') ? 'copy' : '';

    const articleUrl = window.location.href;
    const articleTitle = this.currentArticle.title;

    switch (shareType) {
      case 'facebook':
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`, '_blank');
        break;
      case 'twitter':
        window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(articleUrl)}&text=${encodeURIComponent(articleTitle)}`, '_blank');
        break;
      case 'whatsapp':
        window.open(`https://wa.me/?text=${encodeURIComponent(articleTitle + ' ' + articleUrl)}`, '_blank');
        break;
      case 'copy':
        navigator.clipboard.writeText(articleUrl).then(() => {
          this.showToast('Link copied to clipboard!');
        });
        break;
    }
  }

  /**
   * Setup mobile menu
   */
  setupMobileMenu() {
    const mobileToggle = document.getElementById('mobileMenuToggle');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileOverlay = document.getElementById('mobileMenuOverlay');
    const mobileClose = document.getElementById('mobileMenuClose');

    mobileToggle?.addEventListener('click', () => {
      mobileMenu.classList.add('active');
      mobileOverlay.classList.remove('hidden');
    });

    const closeMobileMenu = () => {
      mobileMenu.classList.remove('active');
      mobileOverlay.classList.add('hidden');
    };

    mobileClose?.addEventListener('click', closeMobileMenu);
    mobileOverlay?.addEventListener('click', closeMobileMenu);
  }

  /**
   * Utility methods
   */
  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-NG', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  formatViews(views) {
    if (views >= 1000000) {
      return Math.floor(views / 1000000) + 'M';
    } else if (views >= 1000) {
      return Math.floor(views / 1000) + 'K';
    }
    return views.toString();
  }

  showLoading() {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
      loadingScreen.classList.remove('hidden');
    }
  }

  hideLoading() {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
      loadingScreen.classList.add('hidden');
    }
  }

  showError(error) {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
      loadingScreen.innerHTML = `
        <div class="error-state">
          <svg class="error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <h2>Article Not Found</h2>
          <p>${error.message}</p>
          <a href="index.html" class="btn btn-primary">Back to Home</a>
        </div>
      `;
      loadingScreen.classList.remove('hidden');
    }
  }

  showToast(message) {
    // Simple toast notification
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: var(--brand-primary);
      color: white;
      padding: 12px 24px;
      border-radius: 8px;
      z-index: 10000;
      animation: slideInUp 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }
}

// Initialize article page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  const articlePage = new ArticlePage();
  articlePage.init();
});

// Export for testing
export default ArticlePage;