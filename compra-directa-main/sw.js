const CACHE_NAME = 'compra-directa-multimodo-v5'; 
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './js/main.js',
    './js/storage.js',
    './js/auth.js',
    './js/ui.js',
    './js/catalog.js',
    './js/cart.js',
    './js/admin.js',
    './manifest.json',
    'https://cdn.tailwindcss.com'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS_TO_CACHE))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(keys.map(key => {
                if (key !== CACHE_NAME) {
                    return caches.delete(key);
                }
            }));
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.url.includes('fakestoreapi.com/products') && !event.request.url.includes('.jpg') && !event.request.url.includes('.png')) {
        return; 
    }

    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            if (cachedResponse) return cachedResponse;
            return fetch(event.request).then(networkResponse => {
                if (event.request.url.includes('fakestoreapi.com')) {
                    return caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, networkResponse.clone());
                        return networkResponse;
                    });
                }
                return networkResponse;
            });
        })
    );
});