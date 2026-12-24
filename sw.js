/* Keeps a copy of the game on the phone, so the app also opens without internet.
   With internet it always takes the newest version. */
const CACHE = 'wisteria-blade-app', PATIENCE = 4000;
const PAGE = './', EXTRAS = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

/* Reads the page to find its files, so there is no second list to forget. */
const store = async () => {
  const cache = await caches.open(CACHE), page = await fetch(PAGE, { cache: 'reload' });
  if (!page.ok) throw new Error('the page did not load');
  const files = [...(await page.clone().text()).matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(match => match[1]);
  await cache.put(PAGE, page);
  await cache.addAll([...files, ...EXTRAS].map(file => new Request(file, { cache: 'reload' })));
};

const newest = async request => {
  const cache = await caches.open(CACHE), key = request.mode === 'navigate' ? PAGE : request;
  const saved = await cache.match(key, { ignoreSearch: true });
  try {
    // no-cache: always ask the website for something newer. GitHub lets browsers keep files for ten minutes.
    // Browsers refuse this option on the request of a whole page, so a page needs its address instead.
    const what = request.mode === 'navigate' ? request.url : request;
    const answer = await fetch(what, { cache: 'no-cache', ...(saved && { signal: AbortSignal.timeout(PATIENCE) }) });
    if (answer.ok) await cache.put(key, answer.clone());
    return answer.ok ? answer : saved || answer;
  } catch (error) {
    if (saved) return saved;
    throw error;
  }
};

/* Letters from Google never change, so the saved ones are fine. */
const letters = async request => {
  const cache = await caches.open(CACHE), saved = await cache.match(request);
  if (saved) return saved;
  const answer = await fetch(request);
  if (answer.ok || answer.type === 'opaque') await cache.put(request, answer.clone());
  return answer;
};

addEventListener('install', event => { skipWaiting(); event.waitUntil(store()); });
addEventListener('activate', event => event.waitUntil(clients.claim()));
addEventListener('fetch', event => {
  const { request } = event, { origin, hostname } = new URL(request.url);
  if (request.method !== 'GET') return;
  if (origin === location.origin) event.respondWith(newest(request));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(hostname)) event.respondWith(letters(request));
});
