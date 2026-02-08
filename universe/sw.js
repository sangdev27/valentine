// Service Worker: cache ảnh và tài nguyên
// Dùng được cả khi ảnh tĩnh (path cố định) và khi ảnh từ server (URL động từ API)
const CACHE_NAME = 'valentine-cache-v2';

// Chỉ pre-cache thư viện (luôn dùng chung). Ảnh từ server sẽ được cache khi load lần đầu.
const PRE_CACHE_ASSETS = [
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
    'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRE_CACHE_ASSETS))
            .then(() => self.skipWaiting())
            .catch((err) => console.log('SW pre-cache:', err)) // Không chặn install nếu CDN lỗi
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch: cache-first cho ảnh & script; ảnh từ server (URL bất kỳ) cũng được cache sau lần load đầu
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = request.url;

    event.respondWith(
        caches.match(request).then((cached) => {
            if (cached) return cached;

            return fetch(request).then((response) => {
                if (!response || response.status !== 200 || response.type !== 'basic') {
                    return response;
                }

                const contentType = response.headers.get('content-type') || '';
                const isImage = contentType.startsWith('image/');
                const isScript = url.includes('.js') || request.destination === 'script';

                if (isImage || isScript) {
                    const resp = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(request, resp));
                }

                return response;
            });
        })
    );
});