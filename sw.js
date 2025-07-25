// ===================================
// Service Worker for Nigeria Daily News
// ===================================

const CACHE_NAME = 'nigeria-daily-v1.0.0';
const STATIC_CACHE = 'nigeria-daily-static-v1';
const DYNAMIC_CACHE = 'nigeria-daily-dynamic-v1';
const IMAGE_CACHE = 'nigeria-daily-images-v1';

// Files to cache immediately
const STATIC_FILES = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/css/components.css',
  '/css/animations.css',
  '/js/app.js',
  '/js/components/Navigation.js',
  '/js/components/NewsCard.js',
  '/js/components/Search.js',
  '/js/components/Modal.js',
  '/js/components/ThemeToggle.js',
  '/js/components/ReadingProgress.js',
  '/js/components/FontControls.js',
  '/js/components/Toast.js',
  '/js/components/InfiniteScroll.js',
  '/js/services/NewsService.js',
  '/js/services/StorageService.js',
  '/js/data/newsData.js',
  '/js/utils/helpers.js',
  '/js/utils/ScrollReveal.js',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap'
];

// Network-first resources (always try network first)
const NETWORK_FIRST = [
  '/api/',
  '/news/',
  '/search?'
];

// Cache-first resources (use cache first, fallback to network)
const CACHE_FIRST = [
  '/css/',
  '/js/',
  '/images/icons/',
  '.woff2',
  '.woff',
  '.ttf'
];

// Install event - cache static files
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('[SW] Caching static files');
        return cache.addAll(STATIC_FILES);
      })
      .then(() => {
        console.log('[SW] Static files cached successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[SW] Failed to cache static files:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => {
              return cacheName !== STATIC_CACHE && 
                     cacheName !== DYNAMIC_CACHE && 
                     cacheName !== IMAGE_CACHE;
            })
            .map((cacheName) => {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => {
        console.log('[SW] Service worker activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - handle requests
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }
  
  // Skip chrome-extension and other protocols
  if (!url.protocol.startsWith('http')) {
    return;
  }
  
  // Handle different types of requests
  if (isStaticFile(request.url)) {
    event.respondWith(handleStaticFile(request));
  } else if (isImageRequest(request.url)) {
    event.respondWith(handleImageRequest(request));
  } else if (isNetworkFirst(request.url)) {
    event.respondWith(handleNetworkFirst(request));
  } else if (isCacheFirst(request.url)) {
    event.respondWith(handleCacheFirst(request));
  } else {
    event.respondWith(handleDefault(request));
  }
});

// Check if request is for static files
function isStaticFile(url) {
  return STATIC_FILES.some(file => url.includes(file));
}

// Check if request is for images
function isImageRequest(url) {
  return /\.(jpg|jpeg|png|gif|svg|webp|ico)$/i.test(url);
}

// Check if request should use network-first strategy
function isNetworkFirst(url) {
  return NETWORK_FIRST.some(pattern => url.includes(pattern));
}

// Check if request should use cache-first strategy
function isCacheFirst(url) {
  return CACHE_FIRST.some(pattern => url.includes(pattern));
}

// Handle static files (cache-first with fallback)
async function handleStaticFile(request) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, networkResponse.clone());
    
    return networkResponse;
  } catch (error) {
    console.error('[SW] Static file fetch failed:', error);
    
    // Return offline page for navigation requests
    if (request.mode === 'navigate') {
      return caches.match('/offline.html') || new Response('Offline');
    }
    
    return new Response('Resource not available offline');
  }
}

// Handle image requests with caching
async function handleImageRequest(request) {
  try {
    const cachedImage = await caches.match(request);
    if (cachedImage) {
      return cachedImage;
    }
    
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(IMAGE_CACHE);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[SW] Image fetch failed:', error);
    
    // Return placeholder image
    return caches.match('/images/placeholder.png') || 
           new Response('Image not available offline');
  }
}

// Network-first strategy
async function handleNetworkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW] Network request failed, checking cache:', request.url);
    
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return offline response for API calls
    if (request.url.includes('/api/')) {
      return new Response(JSON.stringify({
        error: 'Network unavailable',
        offline: true,
        message: 'This request requires an internet connection'
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    throw error;
  }
}

// Cache-first strategy
async function handleCacheFirst(request) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[SW] Cache-first fetch failed:', error);
    return new Response('Resource not available');
  }
}

// Default handling (stale-while-revalidate)
async function handleDefault(request) {
  const cache = await caches.open(DYNAMIC_CACHE);
  const cachedResponse = await cache.match(request);
  
  const fetchPromise = fetch(request).then((networkResponse) => {
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  }).catch(() => {
    // Return cached version if network fails
    return cachedResponse;
  });
  
  // Return cached version immediately if available, otherwise wait for network
  return cachedResponse || fetchPromise;
}

// Background sync for failed requests
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(handleBackgroundSync());
  }
});

async function handleBackgroundSync() {
  // Handle any queued requests here
  console.log('[SW] Performing background sync operations');
  
  // Example: retry failed article reads, sync bookmarks, etc.
  try {
    // Get stored requests from IndexedDB or localStorage
    // Retry network requests
    // Update local cache
  } catch (error) {
    console.error('[SW] Background sync failed:', error);
  }
}

// Push notifications
self.addEventListener('push', (event) => {
  console.log('[SW] Push notification received');
  
  let notificationData = {};
  
  if (event.data) {
    notificationData = event.data.json();
  }
  
  const options = {
    title: notificationData.title || 'Nigeria Daily News',
    body: notificationData.body || 'New articles available',
    icon: '/images/icons/icon-192x192.png',
    badge: '/images/icons/badge-72x72.png',
    tag: notificationData.tag || 'news-update',
    data: {
      url: notificationData.url || '/',
      timestamp: Date.now()
    },
    actions: [
      {
        action: 'read',
        title: 'Read Now',
        icon: '/images/icons/action-read.png'
      },
      {
        action: 'dismiss',
        title: 'Dismiss',
        icon: '/images/icons/action-dismiss.png'
      }
    ],
    requireInteraction: false,
    silent: false
  };
  
  event.waitUntil(
    self.registration.showNotification(options.title, options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.action);
  
  event.notification.close();
  
  const urlToOpen = event.notification.data?.url || '/';
  
  if (event.action === 'read') {
    event.waitUntil(
      clients.matchAll({ type: 'window' }).then((clients) => {
        // Check if there's already a window/tab open with the target URL
        for (const client of clients) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        
        // If not, open a new window/tab
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
    );
  }
});

// Handle messages from the main thread
self.addEventListener('message', (event) => {
  console.log('[SW] Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

// Cache cleanup - runs periodically
async function cleanupCaches() {
  const caches = await caches.keys();
  
  for (const cacheName of caches) {
    const cache = await caches.open(cacheName);
    const requests = await cache.keys();
    
    // Remove old entries (older than 7 days)
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    for (const request of requests) {
      const response = await cache.match(request);
      const dateHeader = response.headers.get('date');
      
      if (dateHeader) {
        const responseDate = new Date(dateHeader);
        if (responseDate.getTime() < oneWeekAgo) {
          await cache.delete(request);
        }
      }
    }
  }
}

// Run cleanup on activation
self.addEventListener('activate', (event) => {
  event.waitUntil(cleanupCaches());
});