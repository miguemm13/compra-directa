const CACHE_NAME = 'ecommerce-v1';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './app.js',
    './manifest.json',
    'https://cdn.tailwindcss.com'
];

// Evento de instalación: guarda en caché la App Shell básica
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('Abriendo almacenamiento de caché y guardando recursos estáticos');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// Evento de activación: limpia cachés antiguas si existen
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cache => {
                    if (cache !== CACHE_NAME) {
                        console.log('Borrando caché antigua de versiones previas:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Estrategia Cache First / Network Fallback para recursos estáticos cached
self.addEventListener('fetch', event => {
    // No interceptamos peticiones a la API externa para que app.js lo maneje o use su BD local
    if (event.request.url.includes('fakestoreapi.com')) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            if (cachedResponse) {
                return cachedResponse;
            }
            return fetch(event.request).catch(() => {
                console.log('Recurso no encontrado en caché ni en red (Estás Offline).');
            });
        })
    );
});