
/// <reference lib="webworker" />

// Skip the type-checking for the self context since we're in a service worker
const sw = self as unknown as ServiceWorkerGlobalScope;

// When the service worker is installing
sw.addEventListener('install', (event) => {
  console.log('Installing Service Worker...');
  // Skip waiting to activate immediately
  event.waitUntil(sw.skipWaiting());
});

// When the service worker is activating
sw.addEventListener('activate', (event) => {
  console.log('Activating Service Worker...');
  // Take control of all clients
  event.waitUntil(
    sw.clients.claim().then(() => {
      console.log('Service Worker now controlling all clients');
    })
  );
});

// Basic fetch handler with offline support
sw.addEventListener('fetch', (event) => {
  // For navigate requests, try network first with offline fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .catch(() => {
          return caches.match('/offline.html');
        })
    );
    return;
  }

  // For other requests, try cache first with network fallback
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        return response || fetch(event.request);
      })
      .catch(() => {
        // Return empty response for non-critical resources
        if (event.request.destination === 'image') {
          return new Response('', { status: 200, headers: { 'Content-Type': 'image/png' } });
        }
        return new Response('Network error occurred', { status: 408 });
      })
  );
});

// Background sync for offline operations
sw.addEventListener('sync', (event) => {
  if (event.tag === 'sync-entries') {
    console.log('Background sync triggered');
    // Implement background sync logic here
  }
});

// Push notifications handler
sw.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();
  
  const options = {
    body: data.body || 'New notification',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: data.url ? { url: data.url } : {}
  };

  event.waitUntil(
    sw.registration.showNotification(data.title || 'Brain Update', options)
  );
});

// Notification click handler
sw.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  if (event.notification.data && event.notification.data.url) {
    event.waitUntil(
      sw.clients.openWindow(event.notification.data.url)
    );
  } else {
    event.waitUntil(
      sw.clients.openWindow('/')
    );
  }
});

// Listen for messages from the client
sw.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    sw.skipWaiting();
  }
});
