// 圏外でもアプリを開けるようにする Service Worker。
// - 画面（HTML）: 通信できれば最新を使い、できなければ保存済みを返す
// - /_expo/static/ と /assets/: ファイル名に内容のハッシュが入るため、保存済みを優先する
// - /api/ と他のサイト: 何もしない（ログインやスコアの応答を端末に残さない）
const CACHE = 'golf-lasvegas-v1';
const SHELL = '/index.html';
const NAVIGATION_TIMEOUT_MS = 4000;

const isStaticPath = pathname => pathname.startsWith('/_expo/static/') || pathname.startsWith('/assets/');

async function cacheUrl(cache, url) {
    if (await cache.match(url)) return;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
    await cache.put(url, response);
}

// 新しい HTML が参照する JS を保存できてから HTML を差し替える（片方だけ新しくなるのを防ぐ）
async function saveShell(response) {
    const html = await response.clone().text();
    const scripts = [...html.matchAll(/<script[^>]+src="(\/_expo\/[^"]+)"/g)].map(match => match[1]);
    if (scripts.length === 0) return;

    const cache = await caches.open(CACHE);
    await Promise.all(scripts.map(url => cacheUrl(cache, url)));
    await cache.put(SHELL, response);

    const stale = (await cache.keys()).filter(request => {
        const { pathname } = new URL(request.url);
        return pathname.startsWith('/_expo/static/js/') && !scripts.includes(pathname);
    });
    await Promise.all(stale.map(request => cache.delete(request)));
}

async function openPage(event) {
    const network = fetch(event.request);
    // 圏外に近い場所では応答が返らないことがあるので、一定時間で保存済みに切り替える
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NAVIGATION_TIMEOUT_MS));
    event.waitUntil(network
        .then(response => (response.ok ? saveShell(response.clone()) : undefined))
        .catch(() => undefined));
    try {
        return (await Promise.race([network, timeout])).clone();
    } catch {
        return (await caches.match(SHELL)) ?? network;
    }
}

async function openStatic(request) {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
    return response;
}

self.addEventListener('install', event => {
    event.waitUntil(fetch('/', { cache: 'no-cache' }).then(saveShell).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(names => Promise.all(names.filter(name => name !== CACHE).map(name => caches.delete(name))))
        .then(() => self.clients.claim()));
});

self.addEventListener('message', event => {
    if (event.data?.type !== 'cache-urls') return;
    const urls = event.data.urls.filter(url => {
        const { origin, pathname } = new URL(url);
        return origin === self.location.origin && isStaticPath(pathname);
    });
    event.waitUntil(caches.open(CACHE).then(cache => Promise.allSettled(urls.map(url => cacheUrl(cache, url)))));
});

self.addEventListener('fetch', event => {
    const { request } = event;
    const { origin, pathname } = new URL(request.url);
    if (request.method !== 'GET' || origin !== self.location.origin || pathname.startsWith('/api/')) return;
    if (request.mode === 'navigate') event.respondWith(openPage(event));
    else if (isStaticPath(pathname)) event.respondWith(openStatic(request));
});
