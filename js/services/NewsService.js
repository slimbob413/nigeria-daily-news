// ===================================
// News Service - API and Data Management
// ===================================

import { nigeriaNewsData } from '../data/newsData.js';
import { delay } from '../utils/helpers.js';

export class NewsService {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    this.articles = [...nigeriaNewsData];
  }
  
  // Get articles with pagination and filtering
  async getArticles(options = {}) {
    const {
      category = 'all',
      page = 1,
      limit = 12,
      sortBy = 'latest',
      location = null
    } = options;
    
    // Create cache key
    const cacheKey = `articles-${category}-${page}-${limit}-${sortBy}-${location || 'all'}`;
    
    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }
    
    // Simulate API delay
    await delay(Math.random() * 500 + 200);
    
    let filteredArticles = [...this.articles];
    
    // Filter by category
    if (category !== 'all') {
      filteredArticles = filteredArticles.filter(
        article => article.category.toLowerCase() === category.toLowerCase()
      );
    }
    
    // Filter by location
    if (location) {
      filteredArticles = filteredArticles.filter(
        article => article.location?.toLowerCase().includes(location.toLowerCase())
      );
    }
    
    // Sort articles
    filteredArticles.sort((a, b) => {
      switch (sortBy) {
        case 'latest':
          return new Date(b.publishedAt) - new Date(a.publishedAt);
        case 'oldest':
          return new Date(a.publishedAt) - new Date(b.publishedAt);
        case 'popular':
          return (b.views || 0) - (a.views || 0);
        case 'trending':
          return (b.shares || 0) - (a.shares || 0);
        default:
          return new Date(b.publishedAt) - new Date(a.publishedAt);
      }
    });
    
    // Paginate
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedArticles = filteredArticles.slice(startIndex, endIndex);
    
    // Add calculated properties
    const enrichedArticles = paginatedArticles.map(article => ({
      ...article,
      readingTime: this.calculateReadingTime(article.content),
      timeAgo: this.getTimeAgo(article.publishedAt),
      excerpt: article.excerpt || this.generateExcerpt(article.content)
    }));
    
    // Cache the result
    this.cache.set(cacheKey, {
      data: enrichedArticles,
      timestamp: Date.now()
    });
    
    return enrichedArticles;
  }
  
  // Get a single article by ID
  async getArticle(id) {
    const cacheKey = `article-${id}`;
    
    // Check cache
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }
    
    // Simulate API delay
    await delay(Math.random() * 300 + 100);
    
    const article = this.articles.find(a => a.id === id);
    
    if (!article) {
      throw new Error('Article not found');
    }
    
    // Enrich article data
    const enrichedArticle = {
      ...article,
      readingTime: this.calculateReadingTime(article.content),
      timeAgo: this.getTimeAgo(article.publishedAt),
      relatedArticles: await this.getRelatedArticles(article),
      content: article.content || this.generateFullContent(article)
    };
    
    // Cache the result
    this.cache.set(cacheKey, {
      data: enrichedArticle,
      timestamp: Date.now()
    });
    
    return enrichedArticle;
  }
  
  // Search articles
  async searchArticles(query, options = {}) {
    const { limit = 20, sortBy = 'relevance' } = options;
    
    if (!query || query.trim().length < 2) {
      return [];
    }
    
    // Simulate API delay
    await delay(Math.random() * 400 + 200);
    
    const searchTerm = query.toLowerCase().trim();
    
    // Search in title, excerpt, content, tags, and author
    const matchedArticles = this.articles.filter(article => {
      const searchableText = [
        article.title,
        article.excerpt,
        article.content,
        ...(article.tags || []),
        article.author?.name,
        article.category,
        article.location
      ].join(' ').toLowerCase();
      
      return searchableText.includes(searchTerm);
    });
    
    // Calculate relevance scores
    const scoredArticles = matchedArticles.map(article => {
      let score = 0;
      const title = article.title.toLowerCase();
      const excerpt = (article.excerpt || '').toLowerCase();
      
      // Title matches get highest score
      if (title.includes(searchTerm)) {
        score += title.startsWith(searchTerm) ? 10 : 5;
      }
      
      // Excerpt matches
      if (excerpt.includes(searchTerm)) {
        score += 3;
      }
      
      // Tag matches
      if (article.tags?.some(tag => tag.toLowerCase().includes(searchTerm))) {
        score += 2;
      }
      
      // Category/location matches
      if (article.category.toLowerCase().includes(searchTerm) || 
          article.location?.toLowerCase().includes(searchTerm)) {
        score += 1;
      }
      
      return { ...article, relevanceScore: score };
    });
    
    // Sort by relevance or date
    scoredArticles.sort((a, b) => {
      if (sortBy === 'relevance') {
        return b.relevanceScore - a.relevanceScore;
      }
      return new Date(b.publishedAt) - new Date(a.publishedAt);
    });
    
    return scoredArticles.slice(0, limit);
  }
  
  // Get search suggestions
  async getSuggestions(query) {
    if (!query || query.length < 2) {
      return [];
    }
    
    await delay(100); // Quick response for suggestions
    
    const searchTerm = query.toLowerCase();
    const suggestions = [];
    
    // Popular searches based on query
    const popularSearches = [
      { text: 'Nigerian politics', category: 'Politics', count: 145 },
      { text: 'Lagos news', category: 'Local', count: 89 },
      { text: 'Abuja updates', category: 'Local', count: 76 },
      { text: 'Nigerian economy', category: 'Business', count: 67 },
      { text: 'Super Eagles football', category: 'Sports', count: 54 },
      { text: 'Nigerian entertainment', category: 'Entertainment', count: 43 },
      { text: 'Technology Nigeria', category: 'Technology', count: 38 }
    ];
    
    // Filter popular searches that match query
    const matchingPopular = popularSearches.filter(search =>
      search.text.toLowerCase().includes(searchTerm)
    );
    
    suggestions.push(...matchingPopular);
    
    // Add article titles that match
    const matchingTitles = this.articles
      .filter(article => article.title.toLowerCase().includes(searchTerm))
      .slice(0, 3)
      .map(article => ({
        text: article.title,
        category: article.category,
        type: 'article'
      }));
    
    suggestions.push(...matchingTitles);
    
    // Add categories that match
    const categories = ['Politics', 'Business', 'Sports', 'Entertainment', 'Technology', 'Health', 'Education'];
    const matchingCategories = categories
      .filter(cat => cat.toLowerCase().includes(searchTerm))
      .map(cat => ({
        text: cat,
        type: 'category'
      }));
    
    suggestions.push(...matchingCategories);
    
    return suggestions.slice(0, 5);
  }
  
  // Get related articles
  async getRelatedArticles(article) {
    const related = this.articles
      .filter(a => a.id !== article.id)
      .filter(a => {
        // Same category
        if (a.category === article.category) return true;
        
        // Shared tags
        if (article.tags && a.tags) {
          return article.tags.some(tag => a.tags.includes(tag));
        }
        
        // Same location
        if (a.location === article.location) return true;
        
        return false;
      })
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
      .slice(0, 4);
    
    return related;
  }
  
  // Get trending articles
  async getTrendingArticles(limit = 5) {
    await delay(200);
    
    return this.articles
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, limit);
  }
  
  // Get featured articles
  async getFeaturedArticles(limit = 3) {
    await delay(150);
    
    return this.articles
      .filter(article => article.featured)
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
      .slice(0, limit);
  }
  
  // Get breaking news
  async getBreakingNews() {
    await delay(100);
    
    const breakingNews = this.articles
      .filter(article => article.breaking)
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    
    return breakingNews.length > 0 ? breakingNews[0] : null;
  }
  
  // Track article reading
  trackReading(articleId) {
    const article = this.articles.find(a => a.id === articleId);
    if (article) {
      article.views = (article.views || 0) + 1;
    }
  }
  
  // Track article sharing
  trackSharing(articleId) {
    const article = this.articles.find(a => a.id === articleId);
    if (article) {
      article.shares = (article.shares || 0) + 1;
    }
  }
  
  // Get categories with article counts
  async getCategories() {
    await delay(100);
    
    const categoryMap = new Map();
    
    this.articles.forEach(article => {
      const category = article.category;
      categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
    });
    
    return Array.from(categoryMap.entries()).map(([name, count]) => ({
      name,
      count,
      slug: name.toLowerCase().replace(/\s+/g, '-')
    }));
  }
  
  // Get locations with article counts
  async getLocations() {
    await delay(100);
    
    const locationMap = new Map();
    
    this.articles
      .filter(article => article.location)
      .forEach(article => {
        const location = article.location;
        locationMap.set(location, (locationMap.get(location) || 0) + 1);
      });
    
    return Array.from(locationMap.entries()).map(([name, count]) => ({
      name,
      count,
      slug: name.toLowerCase().replace(/\s+/g, '-')
    }));
  }
  
  // Utility methods
  calculateReadingTime(content) {
    if (!content) return 1;
    
    const wordsPerMinute = 200;
    const words = content.split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    
    return Math.max(1, minutes);
  }
  
  getTimeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now - date) / 1000);
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);
    
    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else if (diffInDays < 7) {
      return `${diffInDays}d ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  }
  
  generateExcerpt(content, length = 150) {
    if (!content) return '';
    
    const text = content.replace(/<[^>]*>/g, ''); // Remove HTML tags
    return text.length > length ? text.substring(0, length) + '...' : text;
  }
  
  generateFullContent(article) {
    // Generate realistic article content based on title and category
    const paragraphs = [
      `${article.title} - This developing story continues to unfold across Nigeria as authorities and citizens closely monitor the situation.`,
      
      `According to sources familiar with the matter, the events began earlier this week in ${article.location || 'Lagos'} and have since drawn attention from various stakeholders across the country.`,
      
      `Local officials have been working around the clock to address the concerns raised by community members and ensure that proper protocols are followed throughout the process.`,
      
      `"This is a significant development that requires careful consideration and thorough investigation," said a spokesperson for the relevant authorities, speaking on condition of anonymity.`,
      
      `The impact of these events extends beyond the immediate area, with implications for policy and governance that could affect other regions across Nigeria.`,
      
      `Community leaders have called for transparency and accountability in handling the situation, emphasizing the importance of keeping the public informed throughout the process.`,
      
      `As the story continues to develop, Nigeria Daily will provide ongoing coverage and updates to ensure our readers have access to the most current and accurate information available.`,
      
      `This is a developing story. Check back for updates as more information becomes available.`
    ];
    
    return paragraphs.join('\n\n');
  }
  
  // Clear cache
  clearCache() {
    this.cache.clear();
  }
  
  // Get cache statistics
  getCacheStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}