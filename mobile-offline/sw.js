// Retire the legacy cache-first offline worker; no longer serves old builds.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('sky-mobile-offline-'))await caches.delete(key);await self.clients.claim();await self.registration.unregister()})()));
