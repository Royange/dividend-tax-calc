/*
 * 배당연구소 서비스워커 (PWA) — v44-95 (월별 배당 2026년 확정 + 2028년 배당성장률 · 세금 2026/2027년 귀속 지급일 기준 연동 · 보기 전환 localStorage 유지 · 종목 비교 세로축 잘림 수정)
 * ------------------------------------------------------------
 * 전략: Network-First (HTML·CSS·JS는 HTTP 캐시까지 건너뛰고 항상 네트워크 최신본)
 *  - 온라인일 때는 항상 네트워크에서 최신 배포본을 먼저 받아옵니다.
 *    · v44-74: HTML·CSS·JS·JSON 요청은 fetch(req, {cache:'no-store'}) 로 보내
 *      브라우저 HTTP 캐시(GitHub Pages max-age=600)에 남은 옛 nav-drawer.js·CSS가
 *      새 HTML과 섞여 뜨는 '구버전 고착'을 막습니다.
 *    · 응답을 받으면 같은 요청의 캐시를 최신본으로 덮어써요 → 옛 버전이 고착되지 않음.
 *  - 오프라인이거나 네트워크가 실패했을 때만 캐시를 반환합니다.
 *  - 새 버전은 install 에서 self.skipWaiting(), activate 에서 옛 캐시 전부 삭제 + self.clients.claim()
 *    으로 즉시 교체합니다.
 *  - 외부 도메인(GA4, Cloudflare Worker 등)과 GET 외 요청은 가로채지 않고 그대로 통과시킵니다.
 */
const CACHE_NAME = 'ronyanglab-shell-v44-95';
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
  // v44-86: 심층 배당·세금 가이드 10편 + 목차 허브(정적 HTML)
  './articles/index.html',
  './articles/dividend-tax-2000-threshold.html',
  './articles/gross-up-dividend-credit.html',
  './articles/health-insurance-skinship.html',
  './articles/health-insurance-income-monthly.html',
  './articles/us-dividend-etf-withholding.html',
  './articles/isa-pension-irp-allocation.html',
  './articles/covered-call-etf-tax-guide.html',
  './articles/dividend-fire-living-cost.html',
  './articles/parental-leave-dividend-strategy.html',
  './articles/dividend-calendar-record-guide.html',
  './about.html',
  './privacy.html',
  './more.html',
  './data/dividend-etfs.json',
  './data/dividend-calendar.json',
  // HTML의 <script src="...?v=44-95"> 요청 URL과 같은 문자열이어야 오프라인에서도 caches.match(req)로 잡힙니다.
  './range-guard.js?v=44',
  './pwa-banner.js?v=44-95',
  './nav-drawer.js?v=44-95',
  './rl-ledger.js?v=44-95',
  './rl-divyear.js?v=44-95',
  './rl-calview.js?v=44-95',
  './rl-taxdrop.js?v=44-95',
  './rl-dark.css?v=44-95',
  './demo-session.js?v=44-95',
  './rl-portfolio.js?v=44-95',
  './rl-icons.js?v=44-95',
  './rl-info.js?v=44-95',
  './rl-sharecard.js?v=44-95',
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
      // v44-74: URL 하나가 실패해도 install 전체가 막히지 않게 항목별로 담는다(실패한 항목은 다음 온라인 요청에서 채워짐)
      .then((cache) => Promise.all(PRECACHE_URLS.map((url) =>
        cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
      )))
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

function isFreshFirst(req, url) {
  // 문서 이동 + HTML/CSS/JS/JSON/매니페스트는 항상 네트워크 최신본(HTTP 캐시 무시)
  if (req.mode === 'navigate') return true;
  const dest = req.destination;
  if (dest === 'document' || dest === 'script' || dest === 'style' || dest === 'worker' || dest === 'manifest') return true;
  return /\.(html|css|js|json|webmanifest)$/i.test(url.pathname);
}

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

  const fresh = isFreshFirst(req, url);
  const fetchReq = fresh ? new Request(req, { cache: 'no-store' }) : req;

  event.respondWith(
    fetch(fetchReq)
      .then((res) => {
        // 정상 응답만 캐시에 최신본으로 저장 (리다이렉트 응답은 저장하지 않음)
        if (res && res.ok && res.type === 'basic' && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: fresh }).then((hit) => {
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
