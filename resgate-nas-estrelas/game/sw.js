// cache tudo na primeira visita: depois o jogo abre sem internet (iPhone/PWA)
const V = 'resgate-v8';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'js/font.js', 'js/engine.js', 'js/art.js', 'js/gente.js', 'js/cenario.js', 'js/world.js', 'js/foes.js', 'js/data.js', 'js/nave.js', 'js/levels.js', 'js/platform.js', 'js/shmup.js', 'js/rhythm.js', 'js/space.js', 'js/bonus.js', 'js/cine.js', 'js/scenes.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => { e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
