// ===================================
// Search Component with Autocomplete
// ===================================

import { debounce } from '../utils/helpers.js';

export class Search {
  constructor(options = {}) {
    this.options = {
      minLength: 2,
      maxSuggestions: 5,
      debounceDelay: 300,
      ...options
    };
    
    this.isOpen = false;
    this.currentQuery = '';
    this.suggestions = [];
    this.selectedIndex = -1;
    
    this.init();
  }
  
  init() {
    this.createSearchElements();
    this.setupEventListeners();
  }
  
  createSearchElements() {
    // Find existing search input or create one
    this.searchInput = document.querySelector('.search-input') || this.createSearchInput();
    this.searchContainer = this.searchInput.closest('.search-container') || this.createSearchContainer();
    
    // Create autocomplete dropdown
    this.autocompleteContainer = this.createAutocompleteContainer();
    this.searchContainer.appendChild(this.autocompleteContainer);
    
    // Create search icon if not exists
    if (!this.searchContainer.querySelector('.search-icon')) {
      const icon = this.createSearchIcon();
      this.searchContainer.insertBefore(icon, this.searchInput);
    }
  }
  
  createSearchInput() {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'search-input form-input';
    input.placeholder = 'Search Nigerian news...';
    input.setAttribute('aria-label', 'Search articles');
    input.setAttribute('autocomplete', 'off');
    
    return input;
  }
  
  createSearchContainer() {
    const container = document.createElement('div');
    container.className = 'search-container';
    
    // Find a good place to insert it
    const header = document.querySelector('.header');
    if (header) {
      header.appendChild(container);
    }
    
    return container;
  }
  
  createSearchIcon() {
    const icon = document.createElement('div');
    icon.className = 'search-icon';
    icon.innerHTML = `
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
      </svg>
    `;
    
    return icon;
  }
  
  createAutocompleteContainer() {
    const container = document.createElement('div');
    container.className = 'search-autocomplete';
    container.setAttribute('role', 'listbox');
    container.setAttribute('aria-label', 'Search suggestions');
    
    return container;
  }
  
  setupEventListeners() {
    // Debounced search input
    const debouncedSearch = debounce((query) => {
      this.handleSearch(query);
    }, this.options.debounceDelay);
    
    this.searchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      this.currentQuery = query;
      
      if (query.length >= this.options.minLength) {
        debouncedSearch(query);
      } else {
        this.hide();
      }
    });
    
    // Keyboard navigation
    this.searchInput.addEventListener('keydown', (e) => {
      this.handleKeydown(e);
    });
    
    // Focus/blur events
    this.searchInput.addEventListener('focus', () => {
      if (this.suggestions.length > 0) {
        this.show();
      }
    });
    
    this.searchInput.addEventListener('blur', (e) => {
      // Delay hiding to allow clicking on suggestions
      setTimeout(() => {
        if (!this.autocompleteContainer.contains(document.activeElement)) {
          this.hide();
        }
      }, 150);
    });
    
    // Click outside to close
    document.addEventListener('click', (e) => {
      if (!this.searchContainer.contains(e.target)) {
        this.hide();
      }
    });
    
    // Search form submission
    const searchForm = this.searchInput.closest('form');
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.performSearch(this.currentQuery);
      });
    }
  }
  
  async handleSearch(query) {
    if (!query || query.length < this.options.minLength) {
      this.hide();
      return;
    }
    
    try {
      // Get suggestions from service
      if (this.options.getSuggestions) {
        const suggestions = await this.options.getSuggestions(query);
        this.updateSuggestions(suggestions);
      }
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      this.hide();
    }
  }
  
  updateSuggestions(suggestions) {
    this.suggestions = suggestions.slice(0, this.options.maxSuggestions);
    this.selectedIndex = -1;
    
    if (this.suggestions.length === 0) {
      this.hide();
      return;
    }
    
    this.renderSuggestions();
    this.show();
  }
  
  renderSuggestions() {
    this.autocompleteContainer.innerHTML = '';
    
    this.suggestions.forEach((suggestion, index) => {
      const item = this.createSuggestionItem(suggestion, index);
      this.autocompleteContainer.appendChild(item);
    });
    
    // Add "View all results" option
    if (this.suggestions.length > 0) {
      const viewAllItem = this.createViewAllItem();
      this.autocompleteContainer.appendChild(viewAllItem);
    }
  }
  
  createSuggestionItem(suggestion, index) {
    const item = document.createElement('div');
    item.className = 'search-suggestion';
    item.setAttribute('role', 'option');
    item.setAttribute('data-index', index);
    
    // Highlight matching text
    const highlightedText = this.highlightMatch(suggestion.text, this.currentQuery);
    
    item.innerHTML = `
      <div class="suggestion-content">
        <div class="suggestion-text">${highlightedText}</div>
        <div class="suggestion-meta">
          ${suggestion.category ? `<span class="suggestion-category">${suggestion.category}</span>` : ''}
          ${suggestion.count ? `<span class="suggestion-count">${suggestion.count} articles</span>` : ''}
        </div>
      </div>
      <div class="suggestion-icon">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
        </svg>
      </div>
    `;
    
    // Add click handler
    item.addEventListener('click', () => {
      this.selectSuggestion(suggestion);
    });
    
    // Add hover handler
    item.addEventListener('mouseenter', () => {
      this.setSelectedIndex(index);
    });
    
    return item;
  }
  
  createViewAllItem() {
    const item = document.createElement('div');
    item.className = 'search-suggestion view-all';
    
    item.innerHTML = `
      <div class="suggestion-content">
        <div class="suggestion-text">View all results for "<strong>${this.currentQuery}</strong>"</div>
      </div>
      <div class="suggestion-icon">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>
        </svg>
      </div>
    `;
    
    item.addEventListener('click', () => {
      this.performSearch(this.currentQuery);
    });
    
    return item;
  }
  
  highlightMatch(text, query) {
    if (!query) return text;
    
    const regex = new RegExp(`(${query})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }
  
  handleKeydown(e) {
    if (!this.isOpen) return;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.moveSelection(1);
        break;
        
      case 'ArrowUp':
        e.preventDefault();
        this.moveSelection(-1);
        break;
        
      case 'Enter':
        e.preventDefault();
        if (this.selectedIndex >= 0) {
          this.selectSuggestion(this.suggestions[this.selectedIndex]);
        } else {
          this.performSearch(this.currentQuery);
        }
        break;
        
      case 'Escape':
        this.hide();
        this.searchInput.blur();
        break;
        
      case 'Tab':
        if (this.selectedIndex >= 0) {
          e.preventDefault();
          this.selectSuggestion(this.suggestions[this.selectedIndex]);
        }
        break;
    }
  }
  
  moveSelection(direction) {
    const maxIndex = this.suggestions.length - 1;
    
    if (direction > 0) {
      this.selectedIndex = this.selectedIndex < maxIndex ? this.selectedIndex + 1 : -1;
    } else {
      this.selectedIndex = this.selectedIndex > -1 ? this.selectedIndex - 1 : maxIndex;
    }
    
    this.updateSelectionUI();
  }
  
  setSelectedIndex(index) {
    this.selectedIndex = index;
    this.updateSelectionUI();
  }
  
  updateSelectionUI() {
    // Remove previous selection
    this.autocompleteContainer.querySelectorAll('.search-suggestion').forEach((item, index) => {
      item.classList.toggle('selected', index === this.selectedIndex);
    });
    
    // Update input value if suggestion is selected
    if (this.selectedIndex >= 0) {
      const suggestion = this.suggestions[this.selectedIndex];
      // Don't update input value to maintain user's typing experience
    }
  }
  
  selectSuggestion(suggestion) {
    this.searchInput.value = suggestion.text;
    this.currentQuery = suggestion.text;
    this.hide();
    this.performSearch(suggestion.text);
  }
  
  performSearch(query) {
    if (!query.trim()) return;
    
    this.hide();
    
    // Call search callback
    if (this.options.onSearch) {
      this.options.onSearch(query);
    }
    
    // Save to search history
    this.saveToHistory(query);
    
    // Clear input focus
    this.searchInput.blur();
  }
  
  saveToHistory(query) {
    const history = this.getSearchHistory();
    
    // Remove if already exists
    const index = history.indexOf(query);
    if (index > -1) {
      history.splice(index, 1);
    }
    
    // Add to beginning
    history.unshift(query);
    
    // Keep only last 10 searches
    const trimmedHistory = history.slice(0, 10);
    
    // Save to localStorage
    try {
      localStorage.setItem('searchHistory', JSON.stringify(trimmedHistory));
    } catch (error) {
      console.warn('Failed to save search history:', error);
    }
  }
  
  getSearchHistory() {
    try {
      const history = localStorage.getItem('searchHistory');
      return history ? JSON.parse(history) : [];
    } catch (error) {
      console.warn('Failed to load search history:', error);
      return [];
    }
  }
  
  show() {
    this.isOpen = true;
    this.autocompleteContainer.classList.add('active');
    this.autocompleteContainer.setAttribute('aria-expanded', 'true');
  }
  
  hide() {
    this.isOpen = false;
    this.selectedIndex = -1;
    this.autocompleteContainer.classList.remove('active');
    this.autocompleteContainer.setAttribute('aria-expanded', 'false');
  }
  
  focus() {
    this.searchInput.focus();
  }
  
  clear() {
    this.searchInput.value = '';
    this.currentQuery = '';
    this.hide();
  }
  
  // Show search history when input is focused without query
  showHistory() {
    const history = this.getSearchHistory();
    if (history.length === 0) return;
    
    const historySuggestions = history.map(query => ({
      text: query,
      type: 'history'
    }));
    
    this.updateSuggestions(historySuggestions);
  }
  
  // Add popular searches
  showPopularSearches() {
    const popularSearches = [
      { text: 'Nigerian politics', category: 'Politics', count: 145 },
      { text: 'Lagos news', category: 'Local', count: 89 },
      { text: 'Buhari', category: 'Politics', count: 76 },
      { text: 'Dangote', category: 'Business', count: 54 },
      { text: 'Super Eagles', category: 'Sports', count: 43 }
    ];
    
    this.updateSuggestions(popularSearches);
  }
}