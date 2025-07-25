// ===================================
// Mock News Service - API Simulation
// ===================================

import { 
  articles, 
  categories, 
  authors, 
  breakingNews, 
  navigationItems, 
  footerLinks,
  trendingTopics 
} from '../data/nigeriaNews.js';

/**
 * MockNewsService - Simulates real API calls with realistic timing and error handling
 * This service can be easily swapped with a real API implementation
 */
class MockNewsService {
  constructor() {
    this.apiDelay = 300; // Simulate network delay
    this.errorRate = 0.02; // 2% error rate for testing
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes cache
  }

  /**
   * Simulate network delay and potential errors
   */
  async _simulateApiCall(data, customDelay = null) {
    const delay = customDelay || this.apiDelay + Math.random() * 200;
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, delay));
    
    // Simulate occasional errors for testing error handling
    if (Math.random() < this.errorRate) {
      throw new Error('Network error: Unable to fetch data');
    }
    
    return data;
  }

  /**
   * Check cache for existing data
   */
  _getCached(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  /**
   * Store data in cache
   */
  _setCached(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Get all articles with optional filtering and pagination
   */
  async getArticles(options = {}) {
    const cacheKey = `articles_${JSON.stringify(options)}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      let filteredArticles = [...articles];
      
      // Filter by category
      if (options.category && options.category !== 'all') {
        filteredArticles = filteredArticles.filter(article => 
          article.category === options.category
        );
      }
      
      // Filter by search query
      if (options.search) {
        const searchTerm = options.search.toLowerCase();
        filteredArticles = filteredArticles.filter(article => 
          article.title.toLowerCase().includes(searchTerm) ||
          article.excerpt.toLowerCase().includes(searchTerm) ||
          article.tags.some(tag => tag.toLowerCase().includes(searchTerm))
        );
      }
      
      // Sort articles
      if (options.sort) {
        switch (options.sort) {
          case 'latest':
            filteredArticles.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
            break;
          case 'popular':
            filteredArticles.sort((a, b) => b.views - a.views);
            break;
          case 'trending':
            filteredArticles.sort((a, b) => b.shares - a.shares);
            break;
        }
      }
      
      // Pagination
      const page = options.page || 1;
      const limit = options.limit || 10;
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      
      const paginatedArticles = filteredArticles.slice(startIndex, endIndex);
      
      // Add author details to articles
      const articlesWithAuthors = paginatedArticles.map(article => ({
        ...article,
        authorDetails: authors.find(author => author.id === article.author)
      }));
      
      const result = {
        articles: articlesWithAuthors,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(filteredArticles.length / limit),
          totalArticles: filteredArticles.length,
          hasNextPage: endIndex < filteredArticles.length,
          hasPrevPage: page > 1
        },
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch articles: ${error.message}`);
    }
  }

  /**
   * Get featured articles for homepage
   */
  async getFeaturedArticles(limit = 3) {
    const cacheKey = `featured_${limit}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const featuredArticles = articles
        .filter(article => article.featured)
        .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
        .slice(0, limit)
        .map(article => ({
          ...article,
          authorDetails: authors.find(author => author.id === article.author)
        }));
      
      const result = {
        articles: featuredArticles,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch featured articles: ${error.message}`);
    }
  }

  /**
   * Get single article by ID
   */
  async getArticle(id) {
    const cacheKey = `article_${id}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const article = articles.find(a => a.id === id);
      
      if (!article) {
        throw new Error('Article not found');
      }
      
      const articleWithAuthor = {
        ...article,
        authorDetails: authors.find(author => author.id === article.author)
      };
      
      // Simulate view increment
      articleWithAuthor.views += 1;
      
      const result = {
        article: articleWithAuthor,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch article: ${error.message}`);
    }
  }

  /**
   * Get articles by category
   */
  async getArticlesByCategory(categoryId, options = {}) {
    return this.getArticles({ ...options, category: categoryId });
  }

  /**
   * Search articles
   */
  async searchArticles(query, options = {}) {
    return this.getArticles({ ...options, search: query });
  }

  /**
   * Get breaking news
   */
  async getBreakingNews() {
    const cacheKey = 'breaking_news';
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const result = {
        breakingNews,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result, 100); // Faster for breaking news
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch breaking news: ${error.message}`);
    }
  }

  /**
   * Get all categories
   */
  async getCategories() {
    const cacheKey = 'categories';
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const result = {
        categories,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result, 150);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }
  }

  /**
   * Get navigation items
   */
  async getNavigation() {
    const cacheKey = 'navigation';
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const result = {
        navigationItems,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result, 100);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch navigation: ${error.message}`);
    }
  }

  /**
   * Get most viewed articles
   */
  async getMostViewedArticles(limit = 5) {
    const cacheKey = `most_viewed_${limit}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      // Sort articles by views (simulate view counts)
      const articlesWithViews = articles.map(article => ({
        ...article,
        views: article.views || Math.floor(Math.random() * 10000 + 1000)
      })).sort((a, b) => b.views - a.views);

      const result = {
        articles: articlesWithViews.slice(0, limit),
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService',
          total: articlesWithViews.length
        }
      };
      
      const response = await this._simulateApiCall(result);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch most viewed articles: ${error.message}`);
    }
  }

  /**
   * Get trending topics
   */
  async getTrendingTopics() {
    const cacheKey = 'trending_topics';
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const result = {
        topics: trendingTopics,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch trending topics: ${error.message}`);
    }
  }

  /**
   * Get footer links
   */
  async getFooterLinks() {
    const cacheKey = 'footer_links';
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const result = {
        footerLinks,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      const response = await this._simulateApiCall(result, 100);
      this._setCached(cacheKey, response);
      return response;
      
    } catch (error) {
      throw new Error(`Failed to fetch footer links: ${error.message}`);
    }
  }

  /**
   * Get search suggestions
   */
  async getSearchSuggestions(query) {
    if (!query || query.length < 2) return { suggestions: [] };

    try {
      const searchTerm = query.toLowerCase();
      
      // Get suggestions from article titles and tags
      const titleSuggestions = articles
        .map(article => article.title)
        .filter(title => title.toLowerCase().includes(searchTerm))
        .slice(0, 3);
      
      const tagSuggestions = [...new Set(
        articles
          .flatMap(article => article.tags)
          .filter(tag => tag.toLowerCase().includes(searchTerm))
      )].slice(0, 3);
      
      const categorySuggestions = categories
        .filter(cat => cat.name.toLowerCase().includes(searchTerm))
        .map(cat => cat.name)
        .slice(0, 2);
      
      const suggestions = [
        ...titleSuggestions,
        ...tagSuggestions,
        ...categorySuggestions
      ].slice(0, 6);
      
      const result = {
        suggestions,
        query,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      return await this._simulateApiCall(result, 150);
      
    } catch (error) {
      throw new Error(`Failed to get search suggestions: ${error.message}`);
    }
  }

  /**
   * Newsletter subscription simulation
   */
  async subscribeNewsletter(email) {
    if (!email || !email.includes('@')) {
      throw new Error('Valid email address is required');
    }

    try {
      const result = {
        success: true,
        message: 'Successfully subscribed to Nigeria Daily News',
        email,
        meta: {
          timestamp: new Date().toISOString(),
          source: 'MockNewsService'
        }
      };
      
      return await this._simulateApiCall(result, 500); // Slower for form submission
      
    } catch (error) {
      throw new Error(`Newsletter subscription failed: ${error.message}`);
    }
  }

  /**
   * Clear cache (useful for development and testing)
   */
  clearCache() {
    this.cache.clear();
    console.log('MockNewsService cache cleared');
  }

  /**
   * Get cache statistics (useful for monitoring)
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      timeout: this.cacheTimeout
    };
  }

  /**
   * Health check endpoint
   */
  async healthCheck() {
    return {
      status: 'healthy',
      service: 'MockNewsService',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      cache: this.getCacheStats()
    };
  }
}

// Create and export singleton instance
const mockNewsService = new MockNewsService();
export default mockNewsService;

// Also export the class for testing purposes
export { MockNewsService };