const CACHE = "xentro-v2";
const FILES = ["./", "./index.html", "./css/style.css", "./js/app.js", "./js/auth.js", "./js/chat.js", "./js/firebase.js", "./manifest.json", "./assets/icons/xentro-mark.svg"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});