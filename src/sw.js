// Generated at build time. Cache only a complete public game release. Never
// persist visits, invitation URLs, API responses, voice recordings or saves.
'use strict';
const PREFIX = 'gully-rush-offline-';
const RELEASE = PREFIX + '__CACHE_VERSION__';
const FILES = new Set(__PRECACHE__);
const PAGES = new Set(['/', '/race/', '/blr/', '/kol/', '/mum/', '/del/']);
const tags = new Set(['v', 'src', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']);

function kind(path) {
  if (PAGES.has(path)) return /^text\/html$/;
  if (/\.mp3$/.test(path)) return /^audio\/(mpeg|mp3)$/;
  if (/\.(?:webmanifest|json)$/.test(path)) return /^application\/(manifest\+json|json)$/;
  if (/\.(?:webp|png|jpg|jpeg|ico|svg)$/.test(path)) return /^image\//;
  return null;
}

async function save(cache, path, retry = true) {
  const url = new URL(path, self.location.origin);
  const type = kind(path);
  if (!type || url.origin !== self.location.origin || path !== url.pathname)
    throw Error('Unexpected offline file');
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 30000);
  try {
    // Retry just the affected file once if the radio drops mid-install.
    let response;
    try {
      response = await fetch(url.href, {
        cache:'reload', credentials:'omit', redirect:'error', mode:'same-origin',
        referrerPolicy:'no-referrer', signal:timeout.signal
      });
    } catch (error) {
      if (retry && !timeout.signal.aborted) return save(cache, path, false);
      throw error;
    }
    if (retry && response.status >= 500) return save(cache, path, false);
    const mime = (response.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    if (response.status !== 200 || response.redirected || !type.test(mime) ||
        /\b(?:private|no-store)\b/i.test(response.headers.get('Cache-Control') || ''))
      throw Error('Unavailable offline file');
    // A Wi-Fi sign-in page can report HTTP 200. Never install it as the game.
    if (PAGES.has(path)) {
      const html = await response.clone().text();
      if (!/<title>[^<]*Gully Rush/i.test(html) || !/<\/html>/i.test(html))
        throw Error('Incomplete game page');
    }
    await cache.put(url.href, response);
  } finally {
    clearTimeout(timer);
  }
}

async function install() {
  for (const path of PAGES) if (!FILES.has(path)) throw Error('Missing game page');
  const cache = await caches.open(RELEASE);
  const queue = [...FILES];
  // Limit simultaneous downloads on mobile. Drain in-flight writes before
  // discarding an incomplete release, leaving the old worker fully usable.
  let failure;
  async function download() {
    while (!failure && queue.length) {
      const path = queue.shift();
      try { await save(cache, path); }
      catch (error) { failure = error; }
    }
  }
  await Promise.all(Array.from({length:4}, download));
  if (failure) {
    await caches.delete(RELEASE);
    throw failure;
  }
  await self.skipWaiting();
}

self.addEventListener('install', event => event.waitUntil(install()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(PREFIX) && key !== RELEASE) await caches.delete(key);
  }
  await self.clients.claim();
})()));

async function cached(path) {
  try {
    const cache = await caches.open(RELEASE);
    return await cache.match(new URL(path, self.location.origin).href);
  } catch {
    // Browsers may evict or restrict storage at any time.
    return undefined;
  }
}

async function navigate(request, path) {
  // Preserve online redirects, server access decisions and the latest HTML.
  // The offline copy has the original CSP headers for its own inline scripts.
  let response;
  try { response = await fetch(request); }
  catch (error) {
    const page = await cached(path);
    if (page) return page;
    throw error;
  }
  if (response.status >= 500) return (await cached(path)) || response;
  return response;
}

async function audioRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!match || (!match[1] && !match[2])) return response;
  const blob = await response.blob(), size = blob.size;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.set('Accept-Ranges', 'bytes');
  if (start >= size || start > end) {
    headers.set('Content-Range', 'bytes */' + size);
    headers.set('Content-Length', '0');
    return new Response(null, {status:416, headers});
  }
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(blob.slice(start, end + 1), {status:206, headers});
}

async function asset(request, path) {
  const response = await cached(path);
  if (!response) return fetch(request);
  const range = request.headers.get('Range');
  return range && path.endsWith('.mp3') ? audioRange(response, range) : response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization') ||
      request.headers.has('If-Range') || request.cache === 'no-store') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    for (const key of url.searchParams.keys()) if (!tags.has(key)) return;
    const path = url.pathname.replace(/\/index\.html$/, '/').replace(/^\/(blr|kol|mum|del|race)$/, '/$1/');
    if (PAGES.has(path)) event.respondWith(navigate(request, path));
  } else if (!url.search && FILES.has(url.pathname) && !PAGES.has(url.pathname)) {
    event.respondWith(asset(request, url.pathname));
  }
});

// Confirm each item is present before reporting offline readiness. Only fetch
// missing public assets when the player requests a repair after eviction.
let repairing;
async function complete(repair) {
  if (!await caches.has(RELEASE) && !repair) return false;
  const cache=await caches.open(RELEASE);
  const keys=new Set((await cache.keys()).map(r=>r.url));
  const missing=[...FILES].filter(path=>!keys.has(new URL(path,self.location.origin).href));
  if(!missing.length)return true;
  if(!repair)return false;
  for(const path of missing)await save(cache,path);
  return true;
}
self.addEventListener('message',event=>{
  const repair=event.data==='offline-repair';
  if(!event.ports[0]||(!repair && event.data!=='offline-check'))return;
  if(repair&&!repairing)repairing=complete(true).finally(()=>{repairing=null});
  event.waitUntil((repairing||complete(false)).then(
    ok=>event.ports[0].postMessage(ok),
    ()=>event.ports[0].postMessage(false)
  ));
});
