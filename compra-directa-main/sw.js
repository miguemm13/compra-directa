const NOMBRE_CACHE = 'compra-directa-multimodo-es-v1'; 
// Lista de todos los archivos críticos que necesitamos para que la app funcione sin internet
const ARCHIVOS_A_CACHEAR = [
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

// Evento de Instalación: Se ejecuta la primera vez que se visita la página
self.addEventListener('install', evento => {
    evento.waitUntil(
        caches.open(NOMBRE_CACHE)
            .then(cache => cache.addAll(ARCHIVOS_A_CACHEAR))
            .then(() => self.skipWaiting()) // Fuerza a que este Service Worker se active inmediatamente
    );
});

// Evento de Activación: Limpia cachés viejas si cambiamos el NOMBRE_CACHE
self.addEventListener('activate', evento => {
    evento.waitUntil(
        caches.keys().then(claves => {
            return Promise.all(claves.map(clave => {
                if (clave !== NOMBRE_CACHE) {
                    return caches.delete(clave);
                }
            }));
        }).then(() => self.clients.claim()) // Toma el control de la página de inmediato
    );
});

// Evento Fetch (Intercepción): Atrapa todas las peticiones que hace el navegador
self.addEventListener('fetch', evento => {
    // Si la petición es de la FakeStore y NO es una imagen, no hacemos nada 
    // porque ya descargamos el JSON en poblarDatosCatalogo() y está en LocalStorage.
    if (evento.request.url.includes('fakestoreapi.com/products') && !evento.request.url.includes('.jpg') && !evento.request.url.includes('.png')) {
        return; 
    }

    // Estrategia Cache First (Primero la caché, luego la red)
    evento.respondWith(
        caches.match(evento.request).then(respuestaCache => {
            // Si el archivo ya está en nuestra caché, devuélvelo sin gastar internet
            if (respuestaCache) return respuestaCache;
            
            // Si no está, ve a internet a buscarlo
            return fetch(evento.request).then(respuestaRed => {
                // Si la imagen viene de fakestoreapi, guárdala en caché para el futuro
                if (evento.request.url.includes('fakestoreapi.com')) {
                    return caches.open(NOMBRE_CACHE).then(cache => {
                        cache.put(evento.request, respuestaRed.clone());
                        return respuestaRed;
                    });
                }
                return respuestaRed;
            });
        })
    );
});