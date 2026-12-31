/*
 * 배당연구소 서비스워커 (PWA)
 * ------------------------------------------------------------
 * 전략: Network-First
 *  - 온라인일 때는 항상 네트워크에서 최신 배포본을 먼저 받아옵니다.
 *    (응답을 받으면 같은 요청의 캐시를 최신본으로 덮어써요 → 옛 버전이 고착되지 않음)
 *  - 오프라인이거나 네트워크가 실패했을 때만 캐시를 반환합니다.
 *  - 외부 도메인(GA4, Cloudflare Worker 등)과 GET 외 요청은 가로채지 않고 그대로 통과시킵니다.
 */
const CACHE_NAME = 'ronyanglab-shell-v44-73';
const OFFLINE_FALLBACK = './index.html';
const PRECACHE_URLS = [
  './home.html',
  './ranking.html',
  './index.html',
  './calendar.html',
  './backtest.html',
  './portfolio.html',
  './goal.html',
  './compare.html',
  './fire.html',
  './allocate.html',
  './guide.html',
  './cases.html',
  './about.html',
  './privacy.html',
  './more.html',
  './data/dividend-etfs.json',
  './data/dividend-calendar.json',
  // HTML의 <script src="...?v=44"> 요청 URL과 같은 문자열이어야 오프라인에서도 caches.match(req)로 잡힙니다.
  './range-guard.js?v=44',
  './pwa-banner.js?v=44-73',
  './nav-drawer.js?v=44-73',
  './rl-ledger.js?v=44-73',
  './rl-calview.js?v=44-73',
  './rl-dark.css?v=44-73',
  './demo-session.js?v=44-73',
  './rl-portfolio.js?v=44-73',
  './rl-icons.js?v=44-73',
  './rl-info.js?v=44-73',
  './manifest.webmanifest',
  './icons/ronyangi-logo.png',
  './icons/ronyangi-logo-96.png',
  './icons/og-image.png',
  './icons/icon-192.png',
  './icons/icon-192.png?v=44-39',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  // http(s)가 아닌 요청(chrome-extension 등)은 통과
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  // 외부 도메인(GA4, Cloudflare Worker API, 환율 API 등)은 캐시하지 않고 통과
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        // 정상 응답만 캐시에 최신본으로 저장 (리다이렉트 응답은 저장하지 않음)
        if (res && res.ok && res.type === 'basic' && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => {
        if (hit) return hit;
        // 페이지 이동(navigation) 중 오프라인이면 index.html로 대체
        if (req.mode === 'navigate') {
          return caches.match(OFFLINE_FALLBACK).then((fallback) => fallback || new Response(
            '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>오프라인 · 배당연구소</title><body style="font-family:sans-serif;padding:24px"><h1>지금은 오프라인이에요</h1><p>인터넷에 연결된 뒤 다시 열어 주세요.</p></body>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          ));
        }
        return new Response('', { status: 504, statusText: 'Offline' });
      }))
  );
});
