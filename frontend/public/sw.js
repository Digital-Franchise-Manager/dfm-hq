// Never cache authenticated requests or gameplay data.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
 if(event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin || new URL(event.request.url).pathname.startsWith('/api/')) return;
 event.respondWith(fetch(event.request).catch(()=>new Response('DFM is offline. Reconnect to access your account and gameplay.',{status:503,headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}})));
});