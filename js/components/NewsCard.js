// ===================================
// NewsCard Component
// ===================================

export class NewsCard {
  static create(article, options = {}) {
    const card = document.createElement('article');
    card.className = 'news-card reveal';
    card.dataset.articleId = article.id;
    
    const imageHtml = article.image ? `
      <div class="news-card-image">
        <img src="${article.image}" 
             alt="${article.title}" 
             loading="lazy"
             onerror="this.src='https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400&h=250&fit=crop'">
        <div class="news-card-actions no-print">
          <button class="news-card-action-btn save-article-btn" 
                  title="${options.isSaved ? 'Remove from saved' : 'Save article'}"
                  data-saved="${options.isSaved}">
            <svg class="w-4 h-4" fill="${options.isSaved ? 'currentColor' : 'none'}" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path>
            </svg>
          </button>
          <button class="news-card-action-btn share-article-btn" title="Share article">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a3 3 0 10-5.432-2.684m5.432 2.684l-5.432-2.684m0-4.026a3 3 0 105.432-2.684m-5.432 2.684l5.432-2.684"></path>
            </svg>
          </button>
        </div>
      </div>
    ` : '';
    
    card.innerHTML = `
      ${imageHtml}
      <div class="news-card-content">
        <div class="news-card-meta">
          <span class="news-card-category badge badge-${NewsCard.getCategoryColor(article.category)}">
            ${article.category}
          </span>
          <span class="news-card-location">${article.location || 'Nigeria'}</span>
        </div>
        
        <h3 class="news-card-title">${article.title}</h3>
        
        <p class="news-card-excerpt line-clamp-3">${article.excerpt}</p>
        
        <div class="news-card-footer">
          <div class="news-card-author">
            <div class="news-card-author-avatar" style="background-image: url('${article.author?.avatar || ''}')"></div>
            <div>
              <div class="author-name">${article.author?.name || 'Nigeria Daily'}</div>
            </div>
          </div>
          <div class="news-card-time">
            <time datetime="${article.publishedAt}" title="${new Date(article.publishedAt).toLocaleString()}">
              ${NewsCard.getTimeAgo(article.publishedAt)}
            </time>
            <span class="reading-time">${NewsCard.calculateReadingTime(article.content)} min read</span>
          </div>
        </div>
      </div>
    `;
    
    // Add intersection observer for lazy loading
    NewsCard.observeCard(card);
    
    return card;
  }
  
  static getCategoryColor(category) {
    const colors = {
      'politics': 'danger',
      'business': 'primary',
      'sports': 'success',
      'entertainment': 'warning',
      'technology': 'info',
      'health': 'success',
      'education': 'primary',
      'agriculture': 'success',
      'default': 'primary'
    };
    
    return colors[category.toLowerCase()] || colors.default;
  }
  
  static getTimeAgo(dateString) {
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
        day: 'numeric'
      });
    }
  }
  
  static calculateReadingTime(content) {
    if (!content) return 1;
    
    const wordsPerMinute = 200;
    const words = content.split(/\s+/).length;
    const readingTime = Math.ceil(words / wordsPerMinute);
    
    return Math.max(1, readingTime);
  }
  
  static observeCard(card) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-fadeInUp');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
      });
      
      observer.observe(card);
    }
  }
  
  // Create featured card for hero section
  static createFeatured(article, options = {}) {
    const card = document.createElement('article');
    card.className = 'featured-article';
    card.dataset.articleId = article.id;
    
    card.innerHTML = `
      <div class="featured-article-image">
        <img src="${article.image}" 
             alt="${article.title}"
             loading="eager">
      </div>
      <div class="featured-article-overlay"></div>
      <div class="featured-article-content">
        <span class="featured-article-category">${article.category.toUpperCase()}</span>
        <h2 class="featured-article-title">${article.title}</h2>
        <p class="featured-article-excerpt line-clamp-2">${article.excerpt}</p>
        <div class="featured-article-meta">
          <span class="author">By ${article.author?.name || 'Nigeria Daily'}</span>
          <span class="separator">•</span>
          <time datetime="${article.publishedAt}">
            ${NewsCard.getTimeAgo(article.publishedAt)}
          </time>
        </div>
      </div>
    `;
    
    return card;
  }
  
  // Create skeleton card for loading states
  static createSkeleton() {
    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton-card';
    
    skeleton.innerHTML = `
      <div class="skeleton skeleton-image"></div>
      <div class="skeleton-content">
        <div class="skeleton skeleton-line short"></div>
        <div class="skeleton skeleton-line title"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line short"></div>
      </div>
    `;
    
    return skeleton;
  }
  
  // Create compact card for sidebar/related articles
  static createCompact(article, options = {}) {
    const card = document.createElement('article');
    card.className = 'news-card compact';
    card.dataset.articleId = article.id;
    
    card.innerHTML = `
      <div class="news-card-compact-content">
        <div class="news-card-meta">
          <span class="news-card-category badge badge-${NewsCard.getCategoryColor(article.category)}">
            ${article.category}
          </span>
          <time datetime="${article.publishedAt}">
            ${NewsCard.getTimeAgo(article.publishedAt)}
          </time>
        </div>
        <h4 class="news-card-title line-clamp-2">${article.title}</h4>
        <div class="news-card-footer">
          <span class="author">${article.author?.name || 'Nigeria Daily'}</span>
          <span class="reading-time">${NewsCard.calculateReadingTime(article.content)} min</span>
        </div>
      </div>
      ${article.image ? `
        <div class="news-card-compact-image">
          <img src="${article.image}" alt="${article.title}" loading="lazy">
        </div>
      ` : ''}
    `;
    
    return card;
  }
  
  // Update card save state
  static updateSaveState(cardElement, isSaved) {
    const saveBtn = cardElement.querySelector('.save-article-btn');
    if (!saveBtn) return;
    
    const icon = saveBtn.querySelector('svg');
    if (icon) {
      icon.setAttribute('fill', isSaved ? 'currentColor' : 'none');
    }
    
    saveBtn.dataset.saved = isSaved;
    saveBtn.title = isSaved ? 'Remove from saved' : 'Save article';
  }
  
  // Add visual feedback for interactions
  static addRippleEffect(element, event) {
    const ripple = document.createElement('span');
    const rect = element.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;
    
    ripple.style.cssText = `
      position: absolute;
      width: ${size}px;
      height: ${size}px;
      left: ${x}px;
      top: ${y}px;
      background: rgba(255, 255, 255, 0.3);
      border-radius: 50%;
      transform: scale(0);
      animation: ripple 0.6s ease-out;
      pointer-events: none;
    `;
    
    element.style.position = 'relative';
    element.style.overflow = 'hidden';
    element.appendChild(ripple);
    
    setTimeout(() => {
      ripple.remove();
    }, 600);
  }
}