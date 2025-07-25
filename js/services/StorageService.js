// ===================================
// Storage Service - LocalStorage Management
// ===================================

export class StorageService {
  constructor(options = {}) {
    this.options = {
      prefix: 'nigeriadaily_',
      encrypt: false,
      compress: false,
      ...options
    };
    
    this.isAvailable = this.checkAvailability();
  }
  
  checkAvailability() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, 'test');
      localStorage.removeItem(test);
      return true;
    } catch (error) {
      console.warn('LocalStorage is not available:', error);
      return false;
    }
  }
  
  getKey(key) {
    return this.options.prefix + key;
  }
  
  setItem(key, value, options = {}) {
    if (!this.isAvailable) {
      console.warn('Storage not available');
      return false;
    }
    
    try {
      const config = { ...this.options, ...options };
      const storageKey = this.getKey(key);
      
      // Prepare data for storage
      const data = {
        value,
        timestamp: Date.now(),
        expires: options.expires || null,
        version: '1.0'
      };
      
      let serializedData = JSON.stringify(data);
      
      // Apply compression if enabled
      if (config.compress) {
        serializedData = this.compress(serializedData);
      }
      
      // Apply encryption if enabled
      if (config.encrypt) {
        serializedData = this.encrypt(serializedData);
      }
      
      localStorage.setItem(storageKey, serializedData);
      return true;
      
    } catch (error) {
      console.error('Failed to set storage item:', error);
      
      // Handle quota exceeded error
      if (error.name === 'QuotaExceededError') {
        this.handleQuotaExceeded();
      }
      
      return false;
    }
  }
  
  getItem(key, defaultValue = null) {
    if (!this.isAvailable) {
      return defaultValue;
    }
    
    try {
      const storageKey = this.getKey(key);
      let rawData = localStorage.getItem(storageKey);
      
      if (rawData === null) {
        return defaultValue;
      }
      
      // Apply decryption if needed
      if (this.options.encrypt) {
        rawData = this.decrypt(rawData);
      }
      
      // Apply decompression if needed
      if (this.options.compress) {
        rawData = this.decompress(rawData);
      }
      
      const data = JSON.parse(rawData);
      
      // Check expiration
      if (data.expires && Date.now() > data.expires) {
        this.removeItem(key);
        return defaultValue;
      }
      
      return data.value;
      
    } catch (error) {
      console.error('Failed to get storage item:', error);
      
      // If parsing fails, remove the corrupted item
      this.removeItem(key);
      return defaultValue;
    }
  }
  
  removeItem(key) {
    if (!this.isAvailable) {
      return false;
    }
    
    try {
      const storageKey = this.getKey(key);
      localStorage.removeItem(storageKey);
      return true;
    } catch (error) {
      console.error('Failed to remove storage item:', error);
      return false;
    }
  }
  
  clear() {
    if (!this.isAvailable) {
      return false;
    }
    
    try {
      // Only remove items with our prefix
      const keys = Object.keys(localStorage).filter(key => 
        key.startsWith(this.options.prefix)
      );
      
      keys.forEach(key => {
        localStorage.removeItem(key);
      });
      
      return true;
    } catch (error) {
      console.error('Failed to clear storage:', error);
      return false;
    }
  }
  
  getAllItems() {
    if (!this.isAvailable) {
      return {};
    }
    
    const items = {};
    const prefixLength = this.options.prefix.length;
    
    try {
      Object.keys(localStorage).forEach(storageKey => {
        if (storageKey.startsWith(this.options.prefix)) {
          const key = storageKey.substring(prefixLength);
          items[key] = this.getItem(key);
        }
      });
      
      return items;
    } catch (error) {
      console.error('Failed to get all storage items:', error);
      return {};
    }
  }
  
  getSize() {
    if (!this.isAvailable) {
      return 0;
    }
    
    let totalSize = 0;
    
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith(this.options.prefix)) {
          totalSize += localStorage.getItem(key).length;
        }
      });
      
      return totalSize;
    } catch (error) {
      console.error('Failed to calculate storage size:', error);
      return 0;
    }
  }
  
  getUsage() {
    const size = this.getSize();
    const maxSize = 5 * 1024 * 1024; // 5MB typical limit
    
    return {
      used: size,
      total: maxSize,
      percentage: (size / maxSize) * 100,
      available: maxSize - size
    };
  }
  
  handleQuotaExceeded() {
    console.warn('Storage quota exceeded, attempting cleanup...');
    
    // Remove expired items first
    this.removeExpiredItems();
    
    // If still over limit, remove oldest items
    const usage = this.getUsage();
    if (usage.percentage > 90) {
      this.removeOldestItems(10); // Remove 10 oldest items
    }
  }
  
  removeExpiredItems() {
    if (!this.isAvailable) return;
    
    const prefixLength = this.options.prefix.length;
    const expiredKeys = [];
    
    Object.keys(localStorage).forEach(storageKey => {
      if (storageKey.startsWith(this.options.prefix)) {
        try {
          const rawData = localStorage.getItem(storageKey);
          const data = JSON.parse(rawData);
          
          if (data.expires && Date.now() > data.expires) {
            expiredKeys.push(storageKey);
          }
        } catch (error) {
          // If we can't parse, it's corrupted, so remove it
          expiredKeys.push(storageKey);
        }
      }
    });
    
    expiredKeys.forEach(key => {
      localStorage.removeItem(key);
    });
    
    console.log(`Removed ${expiredKeys.length} expired items`);
  }
  
  removeOldestItems(count) {
    if (!this.isAvailable) return;
    
    const items = [];
    const prefixLength = this.options.prefix.length;
    
    Object.keys(localStorage).forEach(storageKey => {
      if (storageKey.startsWith(this.options.prefix)) {
        try {
          const rawData = localStorage.getItem(storageKey);
          const data = JSON.parse(rawData);
          
          items.push({
            key: storageKey,
            timestamp: data.timestamp || 0
          });
        } catch (error) {
          // Corrupted items get removed
          items.push({
            key: storageKey,
            timestamp: 0
          });
        }
      }
    });
    
    // Sort by timestamp (oldest first)
    items.sort((a, b) => a.timestamp - b.timestamp);
    
    // Remove the oldest items
    const toRemove = items.slice(0, count);
    toRemove.forEach(item => {
      localStorage.removeItem(item.key);
    });
    
    console.log(`Removed ${toRemove.length} oldest items`);
  }
  
  // Simple compression using LZ-string-like approach
  compress(data) {
    // This is a placeholder for actual compression
    // In production, you might use a library like LZ-string
    return data;
  }
  
  decompress(data) {
    // This is a placeholder for actual decompression
    return data;
  }
  
  // Simple encryption using base64 (not secure, just obfuscation)
  encrypt(data) {
    if (typeof btoa !== 'undefined') {
      return btoa(data);
    }
    return data;
  }
  
  decrypt(data) {
    if (typeof atob !== 'undefined') {
      try {
        return atob(data);
      } catch (error) {
        return data;
      }
    }
    return data;
  }
  
  // Cache management for specific use cases
  setCache(key, value, ttl = 3600000) { // 1 hour default TTL
    return this.setItem(key, value, {
      expires: Date.now() + ttl
    });
  }
  
  getCache(key, defaultValue = null) {
    return this.getItem(key, defaultValue);
  }
  
  // User preferences management
  setPreference(key, value) {
    const preferences = this.getItem('preferences', {});
    preferences[key] = value;
    return this.setItem('preferences', preferences);
  }
  
  getPreference(key, defaultValue = null) {
    const preferences = this.getItem('preferences', {});
    return preferences[key] !== undefined ? preferences[key] : defaultValue;
  }
  
  // Batch operations
  setBatch(items) {
    const results = {};
    
    Object.entries(items).forEach(([key, value]) => {
      results[key] = this.setItem(key, value);
    });
    
    return results;
  }
  
  getBatch(keys) {
    const results = {};
    
    keys.forEach(key => {
      results[key] = this.getItem(key);
    });
    
    return results;
  }
  
  // Utility methods
  exists(key) {
    return this.getItem(key) !== null;
  }
  
  isEmpty() {
    return Object.keys(this.getAllItems()).length === 0;
  }
  
  // Static factory method
  static create(options = {}) {
    return new StorageService(options);
  }
}