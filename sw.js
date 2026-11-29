const C = 'advent-v2';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r && r.ok && new URL(e.request.url).origin === location.origin) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('advent', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
function kvGet(k) { return idb().then(db => new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); })).catch(() => null); }
function kvSet(k, v) { return idb().then(db => new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = res; })).catch(() => {}); }
function ymd(d) { const p = x => (x < 10 ? '0' : '') + x; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
async function check() {
  const d = new Date();
  if (d.getMonth() !== 11 || d.getDate() < 1 || d.getDate() > 24 || d.getHours() < 10) return;
  const day = ymd(d);
  if ((await kvGet('lastOpen')) === day || (await kvGet('lastNotify')) === day) return;
  await kvSet('lastNotify', day);
  await self.registration.showNotification('Adventskalender', { body: 'Heute wartet Türchen ' + d.getDate() + ' auf dich!', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'advent-daily' });
}
self.addEventListener('periodicsync', e => { if (e.tag === 'advent-daily') e.waitUntil(check()); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : clients.openWindow('./'))); });
