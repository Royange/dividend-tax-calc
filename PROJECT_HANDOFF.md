# PROJECT_HANDOFF.md — 배당연구소 (ronyanglab.com)

> 외부 AI 코딩 에이전트(Claude Code·Cursor·Codex 등)가 10초 만에 안전하게 이어받기 위한 1페이지 인수인계서.
> 마지막 갱신: 2027-01-01 · **v44-86** · ⚠️ `README.md`는 초기 프로토타입(세금 계산기 하나) 기준이라 낡았음 — 이 문서를 믿을 것.

## 1. 개요 · 배포 구조

| 항목 | 내용 |
|---|---|
| 서비스 | **배당연구소** — 무료 배당·세금·건보료 계산기 + 배당 관리 웹앱 (한국어, 모바일 우선, 정적 사이트) |
| 사이트 | https://ronyanglab.com/dividend-tax-calc/ (14개 페이지) · 루트 https://ronyanglab.com/ (같은 홈 대시보드) |
| 본체 레포 | `Royange/dividend-tax-calc` (public) — `main`에 push → GitHub Pages 자동 배포 (`main /` → `/dividend-tax-calc/`) |
| 루트 미러 | `Royange/royange.github.io` (public, `CNAME`=ronyanglab.com) — `index.html`(= `home.html` 미러, 상대경로 `./`→`/dividend-tax-calc/...` 치환) · `404.html` · `sitemap.xml` · `robots.txt` · `.nojekyll` · `.well-known/assetlinks.json` |
| Android 앱 | TWA **`com.ronyanglab.twa`** (`배당연구소 - 배당 관리의 모든 것`, 1.0.0, Google Play) — ronyanglab.com을 로드하므로 **웹만 고치면 앱 자동 반영**(.aab 재업로드 불필요) |

- **빌드 도구 없음 · 프레임워크 없음**: 각 HTML이 인라인 CSS/JS를 가진 단일 파일. 공용 JS/CSS만 `<script src="...?v=44-69">`로 공유.
- 외부 의존: Pretendard(jsDelivr) · GA4(`G-J96D86H5EG`) · AdSense(`ca-pub-8460879372485255`) · 환율 `api.frankfurter.dev` · 시세는 Cloudflare Worker **`ronyang-chart`**(`https://ronyang-chart.kimjy882.workers.dev` → Yahoo chart/search 중계; 소스 `worker/worker.js`, 실제 배포는 Cloudflare 대시보드 붙여넣기) · OCR은 `portfolio.html`만 Tesseract.js(jsDelivr).
- 배포 확인: push 뒤 Pages 캐시로 최대 ~10분 옛 파일이 보일 수 있음. `gh api repos/Royange/dividend-tax-calc/pages --jq .status` → `built` + 라이브 URL 200 확인.

## 2. 핵심 파일 지도

### 페이지 (레포 루트)
| 파일 | 역할 |
|---|---|
| `home.html` | 홈 대시보드 — 이번 달 예상 배당([세전\|세후]), 다가오는 배당, 파이어 1줄 카드. 루트 `index.html`의 원본 |
| `index.html` | 세금·건보료 계산기 본체 — `RATES`·`compute()`·`computeWithSplit()`(≈1247·1330행) |
| `calendar.html` | 월별 배당 — 1~12월 예상 배당·월간 달력 |
| `portfolio.html` | 내 포트폴리오(보유·평단·수익률·도넛 비중)·배당 실수령 기록·OCR 베타 |
| `ranking.html` | 배당 ETF·배당주 317종 랭킹·종목 발굴기(검색·⚙ 필터·정렬 · v44-65 지수·레버리지·금·은·원자재·헤지·절세대체 41종 추가) |
| `compare.html` | 2~4종목 비교(배당수익률·CAGR·MDD) |
| `backtest.html` | 포트폴리오 백테스트(과거 성과/미래 복리 2탭) |
| `allocate.html` | 계좌 배분 최적화(일반·ISA·연금저축·IRP) |
| `goal.html` | 목표 월배당 설계기 |
| `fire.html` | 파이어(은퇴) 계산기 — 필요 자산·D-데이·연 기대수익률 |
| `guide.html`·`cases.html`·`about.html`·`privacy.html` | 계산 원리·FAQ / 사례·한도표 / 소개·**최근 업데이트 changelog** / 개인정보처리방침 (v44-60 아코디언 카드) |
| `articles/*.html` | **심층 배당·세금 가이드 10편 + 목차 허브**(v44-86) — 순수 정적 HTML(JS 렌더링 의존 0) · 10편 각 4,600~6,600자 · 표·FAQ·JSON-LD Article/FAQPage/Breadcrumb · AdSense `ca-pub-8460879372485255` · 가이드·사례·계산기 링크. `articles/index.html` = 카테고리별 목차 허브 |
| `more.html` | **더보기 풀 화면**(v44-60) — 하단 `더보기` 탭. 도구·안내·설정 3그룹 · 다크 모드 · 백업/복원(시트) · 문의하기 · 업데이트 내역 |
| `404.html` | 404 페이지 (루트 미러와 같은 파일) |

### 공용 (전 페이지)
| 파일 | 역할 |
|---|---|
| `nav-drawer.js` | 하단 5탭(홈·자산·분석·발굴·더보기)·상단 공통 탭·더보기 시트·테마 3단 토글. **`APP_VERSION`(≈256행) + `UPDATES`** |
| `sw.js` | 서비스워커(Network-First). **`CACHE_NAME = 'ronyanglab-shell-v44-85'`** (HTML·CSS·JS는 `fetch(..., {cache:'no-store'})` network-first · skipWaiting · clients.claim · 옛 캐시 삭제 · 컨트롤러 교체 시 1회 새로고침) + `PRECACHE_URLS` |
| `rl-dark.css` | 라이트/다크 토큰(`--up`/`--down`, 라이트 배경 `#FFFFFF`/카드 `#FFFFFF`/선 `#ECEEF1`/조작 `--field #F5F6F8`/딥그린 `#123C2D`, 다크 `#141210`) |
| `rl-ledger.js` | 배당 가계부·실수령 한도 트래커 (home·portfolio 공용) |
| `rl-calview.js` | 월간 배당 달력 뷰 (home·calendar 공용) |
| `rl-sharecard.js` | v44-82 포트폴리오 공유 카드(`window.RLShareCard`) — 1080×1350 Canvas PNG · 클린 화이트(기본)/딥그린·골드 2테마 · 금융소득 2,000만 원 한도 게이지 · 종목 도넛(상위 8+기타) · 1~12월 배당 막대 · 금액 숨기기 · PNG 저장/공유 · 모달(테마 칩·토글·X·배경·뒤로가기·Esc) · home·portfolio에서 사용 |
| `rl-portfolio.js` | 멀티 포트폴리오 (`rl_portfolios_v1` → 선택/합산을 `rl_portfolio_v1`에 미러) |
| `rl-info.js` | v44-60 공용 `ⓘ` 정보 바텀시트 — `[data-rlinfo="key"]` 버튼 → 숨겨 둔 `.rli-src#rli-key` 문단을 시트로 표시(RLBackStack `rlInfo`). v44-61: 스크립트 로드 즉시 스타일 주입 + 버튼에 SVG ⓘ 아이콘 장식(네모 박스 0) · v44-63: ⓘ 아이콘 **16px 선 SVG**(버튼 18px 투명 원형 · 터치 `::after inset -10px`) 전 화면 통일 |
| `demo-session.js` · `pwa-banner.js` · `range-guard.js` | 샘플 체험 세션 · PWA 설치 도우미 · 모바일 슬라이더 가드 |
| `manifest.webmanifest` | PWA 매니페스트(이름 배당연구소, `#163A2B`, 아이콘 `icons/`) |

### 데이터·스크립트·자동화
| 파일 | 역할 |
|---|---|
| `data/etf-universe.json` | 318종 고정 메타(티커·이름·시장·카테고리·별칭·assetType · v44-65 41종 추가 · SPLG 는 `yahoo: SPYM` 대체 티커) |
| `data/dividend-etfs.json` | 일일 스냅샷 317종(배당수익률·1년 수익률·TTM·5년 성장률·시총 등 · 무배당 종목은 yieldPct 0·divGrowth5y null) |
| `data/dividend-calendar.json` | 277종 확정 배당락·기준일·지급일·주당 배당금 |
| `scripts/update_dividend_etfs.py` | Yahoo chart로 `dividend-etfs.json` 갱신(표준 라이브러리만 · v44-65 무배당 종목도 시세·수익률 수집 · `yahoo` 대체 티커 지원) |
| `scripts/update_dividend_calendar.py` | StockAnalysis(+Nasdaq)로 `dividend-calendar.json` 갱신 — 공시 고정(`pinned`) 항목은 덮어쓰지 않음 |
| `scripts/embed_ranking_fallback.py` | 스냅샷을 `ranking.html` 안(`RANKING_DATA_START`…`RANKING_LIST_*`)에 임베드 |
| `.github/workflows/update-dividend-etfs.yml` | 매일 **07:40 KST**(22:40 UTC) — 데이터 갱신 → 랭킹 임베드 → 변경 시 자동 커밋 |
| `.github/workflows/update-dividend-calendar.yml` | 매일 **07:50 KST**(22:50 UTC) — 달력 갱신 → 변경 시 자동 커밋 |
| `worker/worker.js` · `worker/wrangler.jsonc` | Cloudflare Worker `ronyang-chart` 소스 |
| `ads.txt` · `robots.txt` · `sitemap.xml` · `icons/` · `googlece….html` | AdSense · 크롤링 · 14 URL 사이트맵 · 아이콘 · Search Console 확인 |

## 3. Safe Guards — 절대 깨지 말 것

1. **`index.html` 세금·건보료 공식 무단 수정 금지** — `RATES`·`compute()`·`computeWithSplit()`. 바꿀 땐 변경 전후로 `function compute`를 포함한 계산 `<script>` 블록의 **sha256**(현재 `1e50ac551ec230a9…76c7`) 또는 회귀 케이스로 검증. 2027년 요율(기본): 건보 7.19% + 장기요양 0.9994%(=8.1894%) · 건보 월 상한 4,715,790원 · 국내 일반배당 Gross-up 11% (v44-68부터 `YEAR_RATES`·`taxYear`·`applyTaxYear()`로 2026년 귀속 선택 시 가산 10% · 0.9448% · 8.1348% · 4,591,740원 그대로 재현) · 종소세 6~45% + 지방세 10% · 금융소득 2,000만 원(직장)·지역 건보 1,000만 원 문턱 · 미국 원천징수 15%.
2. **`.well-known/assetlinks.json` 수정·삭제 금지** — 루트 미러 레포에만 존재. TWA `com.ronyanglab.twa`의 업로드 키·Play 앱 서명 SHA-256 2개. 건드리면 앱 링크 검증이 깨진다.
3. **한국 증권 손익 색상** — 수익·상승(`+`) = **빨강 `--up`**(#E03131, 다크 #FF6B6B) / 손실·하락(`-`) = **파랑 `--down`**(#1C7ED6, 다크 #60A5FA). `.up`/`.dn` 클래스 사용.
4. **타이포그래피** — 새로 쓰거나 고치는 코드에서 **`font-weight: 800/900` 금지**(v44-57에서 8개 화면 일괄 제거): 히어로 숫자 `26~28px · 700 · -0.02em`, 제목·금액 `600`(h1 `700`), 종목명·티커 `500`. (레거시로 `home`·`portfolio`·`about`·`guide`·`cases`·`404`·`nav-drawer.js`에 800이 남음 — 만지는 화면부터 정리.)
5. **숫자 1원 일치** — 홈·월별 배당·자산·세금은 같은 `rl_portfolio_v1` 미러와 `dividend-calendar.json`을 읽는다. 고친 뒤 전 페이지 금액이 서로 맞는지 확인.
6. **루트 미러 동기화** — `home.html`·`404.html`·`sitemap.xml`을 바꾸면 `Royange/royange.github.io`의 `index.html`(경로 치환 미러)·`404.html`·`sitemap.xml`도 같은 버전으로 커밋. 안 하면 https://ronyanglab.com/ 이 옛 버전으로 남는다.
7. **버전 범프(배포마다)** — ① `sw.js` `CACHE_NAME`(새 파일은 `PRECACHE_URLS`에도) ② 바뀐 공용 자산의 전 HTML `?v=` ③ `nav-drawer.js` `APP_VERSION`·`UPDATES` 맨 위 ④ `about.html` 최근 업데이트 1줄 ⑤ 루트 미러 `?v=`·404.
8. 파일명·URL 경로·localStorage 키 이름을 바꾸지 않는다(바꿀 땐 마이그레이션 추가).

## 4. 현재 버전 · 남은 일

- **v44-86** (2027-01-01) · 라이브 https://ronyanglab.com/dividend-tax-calc/articles/ (루트 미러 변경 없음 — `home.html` 불변)
- v44-86 요약: **애드센스 '가치가 별로 없는 콘텐츠' 대응 — 심층 배당·세금 가이드 10편 + 목차 허브 신설** — `articles/index.html`(허브) + `dividend-tax-2000-threshold`(금융소득 2,000만 원) · `gross-up-dividend-credit`(배당가산 11%·배당세액공제) · `health-insurance-skinship`(피부양자·지역가입자) · `health-insurance-income-monthly`(직장인 소득월액보험료) · `us-dividend-etf-withholding`(미국 15%·외국납부세액공제) · `isa-pension-irp-allocation`(ISA·연금저축·IRP) · `covered-call-etf-tax-guide`(커버드콜) · `dividend-fire-living-cost`(배당 파이어) · `parental-leave-dividend-strategy`(육아휴직·은퇴기) · `dividend-calendar-record-guide`(배당락일·환율·실수령 기록) — 각 편 순수 정적 HTML·표 1개 이상·FAQ·JSON-LD(Article/FAQPage/Breadcrumb)·canonical·og·AdSense `ca-pub-8460879372485255`·계산기/가이드/소개/개인정보 링크 · 모든 계산 예시는 `compute()`/`computeWithSplit()` 포팅(계산기와 1원 일치, `cases.html` 16개 체크포인트 재검증) · `guide.html` 상단 `심층 배당·세금 가이드 10편` 카드 링크 섹션 · `sitemap.xml` 11 URL(lastmod 2027-01-01) · `sw.js` `ronyanglab-shell-v44-86` + `PRECACHE_URLS`에 articles 11개 추가 · 앱 메인 화면 11개 파일 무수정(홈·세금·자산·분석·발굴) · `compute()`/`assetlinks` 불변. ⚠️ 이번 배포는 `nav-drawer.js` `APP_VERSION`·`about.html` 업데이트 줄·전 HTML `?v=`는 건드리지 않음(메인 화면 불변 제약).
- **v44-85** (2027-01-01) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-85 요약: **가산율 11%/10% 문구 동적화** — `index.html` 혼합 입력 국내 일반배당 라벨(`#mixDomTypeLabel`, 기본 HTML 텍스트 `가산 11%`)과 공유 이미지(`buildShareCanvas`) 배당 유형 문구 `국내 일반배당 (가산 " + grossUpPct() + ")`가 선택한 귀속연도(`syncYearUI()`·`applyTaxYear()`)를 따름(2027년 귀속 가산 11% · 2026년 귀속 가산 10%) · `sw.js` `ronyanglab-shell-v44-85` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변.
- **v44-84** (2027-01-01) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-84 요약: **월배당 배당락 추정일 개선 (JEPQ 1/30 말일 밀림 수정)** — `rl-ledger.js estimateNext()`: 월배당(간격 중앙값 25~35일 또는 최근 1년 10~13건)은 최근 최대 12개 이벤트의 UTC 일자 중앙값(예: 1일)으로 다음 달 `Math.min(일, 말일)` 날짜를 만들고 오늘(Asia/Seoul) 이전이면 다음 달 · 토/일·미국 정규장 휴장일이면 다음 영업일로 보정 → JEPQ·JEPI·GPIQ 2027-01-04 · SPYI·QQQI 01-19 · SCHD 03-10 유지(분기 이하 기존 간격 방식) · 확정 공시 우선 그대로 · `portfolio.html` 상단 공유 버튼 문구 `포트폴리오 공유` · `sw.js` `ronyanglab-shell-v44-84` · compute()/assetlinks 불변.
- **v44-83** (2027-01-01) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-83 요약: **2027년 1월 배당 0원 버그 긴급 수정(해 넘어가는 365일 경계)** — 원인: 월배당의 ‘1월 몫’ 배당락이 전년 12월 말(JEPQ·JEPI 2025-12-31 → 2026-01-05 지급)이라 2027-01-01에 최근 365일 창 밖으로 밀려 11개월치만 남았고 겹치는 달이 없어 `divEventMonths()`가 빈 1월을 못 채움(1월 0원 · 12월 133만) · 수정: `mergedTickerEvents()`(calendar)·`homeMergedDivEvents()`(home)·`pfMergedDivEvents()`·`pfAllDivEvents()`·`snapMergedEvents()`(portfolio)가 창 안 이벤트 10~11개면 창 밖 75일 안 이전 이벤트(공시 정밀 단가 우선, ±3일 교체 창 안·밖 동일)를 최근 순으로 채워 12개로 맞춘 뒤 `divEventMonths()` 순환 보정(12월 겹침→1월)으로 넘김 · 결과 2027년 1월 JEPQ 1,510주+SCHD 100주 fx 1333.4: 1월 1,159,940원(세전)/985,948원(세후) · 1~12월 빠진 달 0 · 연 14,306,101원(세전)/12,160,185원(세후) 홈·월별 배당·포트폴리오 1원 일치 · 추가 소수정: `home.html` 히어로 2버튼(`.h39-heroacts` 배당 명세서|포트폴리오 공유) 제거 → 상단 헤더 우측 금액 눈 아이콘 옆 공유 아이콘(`nav-drawer.js`가 홈에만 주입하는 `#rlTopShareBtn` · 테두리 0 · `min-width:36px` · `aria-label="포트폴리오 공유"` → `RLShareCard.open`) · `calendar.html` 배당 월급명세서 오버레이·`portfolio.html` 공유 버튼 유지 · `sw.js` `ronyanglab-shell-v44-83` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-82** (2027-01-01) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-82 요약: **홈 히어로 2버튼 50:50 대칭 · 공유 카드 기본 테마 클린 화이트** — `home.html` 히어로 아래 2버튼 `배당 명세서 | 포트폴리오 공유` (grid `1fr 1fr` · gap 8px · 같은 폭·높이 42px·민트 톤 `#F3F7F5` + `rgba(18,60,45,.20)` 보더 · 다크 대응 · 390px 1줄 · 클릭 동작 유지) · `rl-sharecard.js` 기본 선택 테마 `white`(클린 화이트) — 딥그린·골드 칩 전환 유지 · `sw.js` `ronyanglab-shell-v44-82` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-81** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-81 요약: **배당연구소 시그니처 포트폴리오 공유 카드**(`rl-sharecard.js` · 1080×1350 · 4:5) — 헤더(골드 비커 미니 로고 + `배당연구소` + `YYYY.MM.DD 기준` + `내 배당 포트폴리오`) · 연 예상 배당금(세후·세전 · 배당수익률 · 투자배당률) & 월 평균 · 총 평가액 · **금융소득 2,000만 원 한도 게이지**(딥그린|빨강 2색 분할 + 세로 기준선 + `안전 구간`/`초과` 배지 · 일반계좌 세전 연 배당 기준) · **종목 도넛**(상위 8개 + 기타 100.0% 보정 · 프리미엄 팔레트) · **1~12월 배당 막대**(세후 · 금액 공개 시 만원 라벨) · 워터마크 `배당연구소 · ronyanglab.com` · 모달: `딥그린 · 골드`(기본)/`클린 화이트` 테마 칩 즉시 재렌더 · `금액 숨기기 (비중%·배당률만)` 토글(원화·총자산 `****원`) · `이미지 저장 (PNG)` · `공유하기`(navigator.share 파일, 미지원 시 저장 폴백) · 닫기(X·배경·뒤로가기·Esc · RLBackStack `rlShareCard`) · 진입: `portfolio.html` `내 투자` 오른쪽 작은 `공유` 버튼(→ `.pf-sharebtn`) · `home.html` `배당 월급명세서 보기` 옆 `포트폴리오 공유` 버튼 · `portfolio.html` `buildModel`이 종목별 월별 배당(`monAfter`/`monBefore` — home과 같은 TTM·공시 병합·빈 달 보정) 계산 → 공유 카드 1~12월 막대 · `calendar.html` 상단 다이어트: 녹색 배지 2개(`최근 1년 실제 배당 기준`·`세후 · 세전 비교`)·초록 자동연동 바(`pfBar.is-linked` display:none) 제거 → `연간 예상 배당 (세후)` 라벨 오른쪽 작은 회색 `환율 1,XXX.X원`(`#v39HeroFx`) · `종목 · 환율 설정` 아코디언 유지 · `portfolio.html` `자산 추가` 버튼 아래 작은 회색 `환율 1,XXX.X원`(`#pfFxNote`) · `sw.js` `ronyanglab-shell-v44-81` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-80** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-80 요약: **홈 빠른 메뉴 5개** = `세금 · 비중 · 월별 배당 · 계좌 배분 · 파이어`(`월별 배당` → `calendar.html`, `more.html` 월별 배당과 같은 단색 선형 달력 SVG · `배당 목표` 빠른 메뉴에서 제외, 더보기에는 유지) · **`backtest.html` 조건 줄을 탭 위 상단으로 통일** — `#condStack`(grid 1/1 겹침) 안에서 `#condBar`(과거 성과) ↔ `#simCondBar`(미래 복리)를 `is-off`(visibility:hidden)로 토글해 탭 바 y 흔들림 0 · 미래 복리 `수정 ›`(`#simEditBtn`) → `#simSheet` 그대로 · 보이는 `수정 ›` 항상 1개 · `배당 월급명세서 보기` 오버레이 — `home.html`·`calendar.html` 링크 클릭 시 탭 이동 없이 `iframe ?embed=1&open=payslip` 오버레이(`#rlpOverlay`)로 명세서 시트만 표시(세금 페이지는 `?embed=1`에서 `rl-embed`로 본문 숨김·투명 배경 · `compute()` 무수정 · 열림/닫힘 `postMessage` · `RLBackStack` `rlpPayslipOverlay` · iframe은 `location.replace`로 이동해 히스토리 오염 없음) · 닫기(X·배경·뒤로가기·닫기) 후 보던 화면 유지 · `sw.js` `ronyanglab-shell-v44-80` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-79** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-79 요약: **전 화면 새로고침 시 보던 탭·보기 유지**(`sessionStorage` `rl_tab_*`, URL `?tab=`·`?month=`·`#해시` 우선) — `backtest.html` 과거 성과|미래 복리(`rl_tab_backtest`) · `index.html` 세금 요약|상세·구간표(`rl_tab_index`) + 건보료 절벽 탭(`rl_tab_index_cliff`) · `allocate.html` 배분안|절세 상세(`rl_tab_allocate`) · `fire.html` 그래프|은퇴 분석(`rl_tab_fire`) · `portfolio.html` 배당 실수령 기록 [배당|이자·기타](`rl_tab_portfolio_ledger_kind`) + 정렬(`rl_tab_portfolio_sort`) · `calendar.html` 선택 달(`rl_tab_calendar_month`) · `ranking.html` 정렬·필터(`rl_tab_ranking_view`, 검색어 q 미저장 · `?q=` 우선) · `home.html` 리스트|달력·내 종목|전체·세전|세후·목표 탭은 기존 localStorage 유지 확인 · `backtest.html` 미래 복리 탭에서 상단 과거 조건 줄(`#condBar`, `수정 ›`) 숨김(보이는 수정 버튼 1개) · 미래 복리 시트(`#simSheet`)에 `배당 재투자 [재투자 ON|현금 수령 OFF]` 세그먼트(`state.simReinvest`, 히어로 메인 강조만 전환) + `종목 · 비중 바꾸기 →` 링크(`#cfgSheet` 오픈) · `sw.js` `ronyanglab-shell-v44-79` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-78** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-78 요약: `more.html` 도구·분석 8개 2열(4×2) 컴팩트 그리드(선형 SVG + 짧은 제목·부제 1줄·`min-height 50px`·`#F0F2F5` 구분선) · `compare.html` 다이어트(배지·예시 칩 3줄 제거, `[내 포트폴리오 불러오기]` 제목 옆 작은 버튼, `기간·투자금·환율` 카드 → 회색 1줄+`수정 ›` 바텀시트) · `backtest.html` 다이어트(배지 제거, 조건+포트폴리오 1~2줄+`수정 ›` 통합, 상장일 경고를 최종 자산 아래 슬림+대체 종목 칩, 미래 복리 5칸 입력 → 회색 1줄+`수정 ›` 시트) · `portfolio.html` `#snapSheet` 시작~끝 월 선택(11~11월)·배당 실수령 기록 종목 원탭 칩 · `calendar.html` 선택 달 상세 삭제(확정 기록 삭제/예상 이 달 제외 `rl_calendar_excluded_v1`·되돌리기)+`[+ 이 달 배당 추가]` 시트(`rl_dividend_log_v1` 자동 동기화·중복 합산 0) · `allocate.html` 플랜 0개일 때 `[+ 첫 플랜 만들기]`+`[예시]` 슬림 1줄 · `sw.js` `ronyanglab-shell-v44-78` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-77** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-77 요약: 2탭 세그먼트 트랙·입력칸·비활성 칩 `#F5F6F8` 음영 통일(테두리 0·padding 3px) · `portfolio.html` `+ 기록 추가` 카드 상단 `[배당 | 이자·기타]` 2탭 통합(기타 금융소득 바로 입력·2,000만 한도 합산, 하단은 `한도 현황 보기`) · `직접 계산하기` → `직접 입력` · 계좌 배분·파이어·배당 목표 3형제 상단 통일(배지 제거·플랜 컨트롤 위치·자동 연동 중복 제거) · 홈 금융소득 한도 게이지 10px·초과 시 딥그린|빨강 2색 + 기준선 마커 + `2,816만 / 2,000만` 비율 · `sw.js` `ronyanglab-shell-v44-77` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-76** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-76 요약: 계좌 배분·배당 목표·파이어의 두꺼운 `적용 조건` 박스 → **테두리 0 · 투명 · 회색 1줄 + `수정 ›`** 도미노 통일 · 배당 목표 상단 알약 배지 2개 제거·건보료 안내 1줄 다이어트 · 절세계좌 체크 토글은 플랜 시트 안으로 이동 · 홈↔더보기 아이콘 1:1 통일(세금 계산기 · 비중 파이차트 · 계좌 배분 레이어 · 파이어 불꽃 · 배당 목표 과녁) · 하단 탭 분석=리포트 · 발굴=돋보기 · `sw.js` `ronyanglab-shell-v44-76` · 계산 로직 무수정 · `compute()`/`assetlinks` 불변
- **v44-75** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-75 요약: 라이트 전 화면 배경 **100% 순백 `#FFFFFF`** (연회색 `#F6F7F9` 제거 · 구분은 `1px #ECEEF1`/`#F0F2F5` 헤어라인과 여백 · 조작 요소만 `--field #F5F6F8` · 다크 무변경) · `more.html` `.row .ic`·`home.html` `.q39-ic`·`nav-drawer.js` `.rl-ico-bub` 아이콘 사각 배경 제거(선형 SVG만) · `ranking.html` ETF 랭킹 개별 카드 제거 → 단일 리스트 컨테이너 + 얇은 가로 구분선 `#F0F2F5` · 미니멀 원형 이니셜 배지(32px) · 펼침 상세 유지 · 더보기 유지 · `sw.js` `ronyanglab-shell-v44-76` · `compute()`/`assetlinks` 불변
- **v44-74** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-74 요약: 라이트 모드 **토스·도미노 순백 리디자인**(배경 `#F6F7F9` · 카드 `#FFFFFF` · 선 `#ECEEF1` · 보조 `#F5F6F8` · 포인트 딥그린 `#123C2D` · 상단 헤더·탭 바 순백 불투명 · 다크 무변경) · `index.html` **초슬림 1줄 인라인 입력 바** `#taxSlimBar` (`[직장 ▾] | [2500]만 | [공제 600만 ▾] | [상세]` — 시트 없이 직장↔지역·연봉·공제 150/600/1000 즉시 재계산, `[상세]`는 `#taxCondSheet`, 직접 입력은 `상세` 점 표시) · 직접 입력 모드 `추가 종합소득세` 보조 문구 `월 약 9,167원` 말줄임 수정 · 서비스워커 구버전 고착 방지(network-first `cache:'no-store'`·`skipWaiting`·`clients.claim`·옛 캐시 삭제·`updateViaCache:'none'`·controllerchange 1회 새로고침) · `portfolio.html` 관리·환율·백업·복원 톱니 `.rl-ic` 통일 · `sw.js` `ronyanglab-shell-v44-74` · `compute()`/`assetlinks` 불변
- **v44-73** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- v44-73 요약: 전 화면 이모지→16px 선형 SVG(`rl-icons.js`·`.rl-ic`) · 숫자 tabular-nums/자간 · 터치 피드백 · 하단 탭바 바닥 밀착 불투명 풀폭(분석 아이콘 교체) · `ranking.html` 30개씩 더보기 · 홈 빈 상태 인기 ETF TOP5 미리보기 · `sw.js` `ronyanglab-shell-v44-73` · `compute()`/`assetlinks` 불변
- 해결됨(v44-72): **세금 슬림 조건 바·결과 단일 통합·3칸 분리** — ① `index.html` 상단 `#v39CalcSummary`(큰 기준 연봉 입력·직장/지역 버튼·공제 칩·안내·[직접 입력]) 제거 → 귀속연도 줄 아래 **슬림 1줄 조건 바** `#taxSlimBar`(`자동 연동` 태그 · `직장 · 연봉 5,000만 · 공제 150만` / 지역 `지역 · …` / 직접 입력 `배당 … · 연봉 … · 공제 …` · `[수정]` → `#taxCondSheet`). 숫자는 말줄임 없이 한 줄에 다 보이고, 길면 글자 크기만 0.5px씩 줄여 맞춤. ② 결과를 2탭 아래 `#taxSummaryCard` 안 `#taxUnified`로 단일 통합(월 실수령 → 세전/실효 배경 바 → **원천징수·추가 종소세·건보 3칸 개별 카드** → 4색 게이지 → 문턱 → 부부 50:50 → 저장). 자동 연동 시 제목줄·`#resultHero`·`.kpi-grid` 숨김, 포트폴리오 없음·`?from=` 모드는 기존 유지. ③ 조건 시트에 **배당 입력 [포트폴리오 자동 | 직접 입력]** 세그먼트 추가 — 모든 조건 수정이 시트 1곳에서 끝남 · `compute()` 본문 불변(sha256 유지).
- **v44-71** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- 해결됨(v44-71): **세금 히어로 중복 제거·컴팩트화** — ① `index.html` `#v39CalcSummary` 안의 큰 빨간 박스 2개(`추가 종합소득세 (연)` · `추가 건보료 (연)` · `.c39s-grid`) 제거 → `#c39sBrk` 요약 바 하나로 통합 · 첫 줄 `세전 월 {월}원 (연 {연}원)` ↔ `실효 {부담률}%` 배지 `gap: 10px`(390px에서도 안 붙음) · 둘째 줄 3칸 아래 작은 보조줄 `월 약 Y원`(원천징수·추가 종소세·건보) · 추가 종소세·건보는 `0원` 초과 시 빨간 강조(`.is-pay`), `0원`은 흐린 회색(`.is-zero`) · ② 자동 연동(`body.rl-calc-auto`)일 때 `#taxSummaryCard > .card-title`(`한눈에 보는 결과 / 실효 부담률`) · KPI 3칸(`.kpi-grid`) 숨김 + 카드 상단 여백 12px(카드가 4색 게이지부터 시작) — 직접 입력·포트폴리오 없음 모드에서는 `#resultHero`·제목줄 그대로 · `compute()` 본문 불변(sha256 유지).
- **v44-70** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- 해결됨(v44-70): **세전 요약 바 · 홈 깜빡임 제거 · 전 화면 숫자 점프 전수 정리** — ① `index.html` 상단 히어로 카드(`#v39CalcSummary`) `연 실수령` 아래 요약 바 `#c39sBrk` — `세전 월 {월}원 (연 {연}원)` + `실효 {부담률}%` 배지 · `원천징수 (연)` · `추가 종소세 (연)` · `건보 (연)` 3칸(연 기준 `compute()` 값 그대로 1원 일치 · 0원은 `0원`) · 라이트 `#F3F6F4` / 다크 `#26221E` · 귀속연도·직장/지역·직접 입력 시 즉시 갱신 · ② `home.html` 배당금액 깜빡임 제거 — `pending > 0` 동안 부분 합계 금지(이전 `divNowTotalBefore` 임시 추정·종목별 부분합 제거) · 마지막 정상 완료 결과 `rl_home_div_cache_v1`(hash·taxMode·fxRate·months[12]·monthsBefore[12]) 저장 → 재진입 시 같은 해시면 즉시 표시 · 모든 fetch+공시 달력+환율 완료 후 변경분만 1회 반영 · 캐시 불일치·첫 로딩은 `—` 스켈레톤 → 완료 시 1회 · `heroAmount[data-div-state]` · ③ 전 화면 점프 정리 — `calendar.html`·`portfolio.html` 은 행 상태만 먼저 갱신하고 합계·히어로·차트·비중은 종목 fetch + `dividend-calendar.json` 완료 후 1회 렌더 · `rl_last_fx_v1`(마지막 성공 환율 캐시) 공유(홈·월별 배당·포트폴리오·비교·랭킹·목표, 첫 진입 `fetchFx` 전 1,350원 계산 방지) · 홈 `다가오는 배당`/달력 뷰는 폴백 이력으로 먼저 그리지 않고 완료 후 1회 · 검수 결과 index·ranking·goal·fire·allocate·compare 는 변경 없음(숫자 깜빡임 0) · `compute()` 본문 불변(sha256 유지).
- **v44-69** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- 해결됨(v44-69): **귀속연도 드롭다운 · 탭 대이동(자산 ↔ 분석) · OG 배너 리뉴얼** — ① `index.html` 귀속연도 컨트롤을 `2027년 귀속 ▾` 드롭다운(알약 버튼 + 바텀시트 `#taxYearSheet` · 조건 수정 시트 안에도 같은 드롭다운 · `rl_tax_year_v1` 유지 · 기본 2027년 · 2026년 귀속 전환 시 가산 10% · 0.9448% · 8.1348% · 4,591,740원으로 즉시 재계산) · ② `nav-drawer.js` 탭 대이동 — **자산 3탭** `내 포트폴리오 | 월별 배당 | 배당 실수령 기록`(`calendar.html`을 자산 그룹으로) · **분석 5탭** `세금 | 비중 | 계좌 배분 | 파이어 | 배당 목표`(`goal.html` 전용 서브탭 · 파이어·목표 월배당 슬림 세그먼트 제거) · `home.html` 빠른 메뉴 5개 = 분석 5탭 · `more.html` `배당 목표` · `about.html` 사이트 구성 · `guide.html` `분석 › 배당 목표` · ③ `icons/og-image.png` 1200×630 리뉴얼(딥그린 `#0F2D24`/`#133A2E` + 골드 `#D4AF37`/`#E2C15A` + 골드 비커 `icon-512.png` · 고양이·로냥랩 제거) + 전 HTML `og:image`·`twitter:image` `?v=4469` · `compute()` 본문 불변(sha256 유지).
- **v44-68** (2026-12-31) · 루트 미러 동시 배포 · 라이브 https://ronyanglab.com/dividend-tax-calc/
- 해결됨(v44-68): **2027년 공식 요율 전면 반영** — ① `index.html` 귀속연도 세그먼트 `[2027년 귀속 | 2026년 귀속]`(기본 2027: 가산 11% · 장기요양 0.9994% · 8.1894% · 월 상한 4,715,790원 / 2026: 가산 10% · 0.9448% · 8.1348% · 4,591,740원 · `rl_tax_year_v1` 저장 · 상단 + `#taxCondSheet` 안) · ② 문구·메타·공유 카드·계산 과정 동적화 · ③ `allocate.html`·`fire.html` 2027년 요율(장기요양 0.9994% · 상한 4,715,790원 · 8.1894%) — `fire.html` 211.5원 동결 유지 · ④ `cases.html` 2027년 요율로 전면 재계산(안전 한도표·사례 ①~⑥·1만 원 초과 세금 · 공제 600만 3,000만 원 칸 4,573만 원으로 실제 `compute()`와 일치시킴) · ⑤ `guide.html`·`about.html`·`README.md` 출처(소득세법 제17조 제3항 법률 제22151호 · 노인장기요양보험법 시행령 제4조 대통령령 제37003호 · 보건복지부고시 제2026-280호) · ⑥ `allocate.html` `📁 내 플랜` 아래 중복 `📁 내 시나리오` 헤더 제거 + `📁 내 플랜 (N개)` 표기 · `compute()` 본문 불변 · 2026년 귀속 결과 기존과 1원까지 일치.
- 해결됨(v44-67): 3건 버그 수정 — ① `index.html` 세금 `[직접 입력]` 버그 수정 — 포트폴리오 자동 연동(`body.rl-calc-auto`) 중에는 중복되는 상단 `적용 조건 · [⚙ 조건 수정]` 바(`.tax-cond-bar`)를 숨기고 `[직접 입력]` 버튼 하나만 남김 · 누르면 `#taxCondSheet` 바텀시트 즉시 오픈(`openSheet()` · 입력폼 `#v39InputFold` 항상 펼침) · 시트에서 배당·연봉·유형을 고친 뒤 `[이 조건으로 계산하기]` → 직접 입력 모드(`rl-direct` + `rl_calc_manual_v1`)로 반영·계산 · 직접 입력 중 버튼 텍스트 `[자동 연동으로]` → 누르면 포트폴리오 자동 연동 복귀 · 포트폴리오 없는 직접 진입(`!rl-calc-auto`)은 기존처럼 상단 조건 바 유지 · ② `index.html` 문턱 게이지 제목 `보` 글자 잘림 수정 — `.gauge-top` flex-start · `.gauge-title` flex 축소 허용 + `word-break: keep-all` · `small` 부제(`보수 외 소득 · 종합과세 공통 기준`)를 아래 줄로 분리 · ③ `portfolio.html` 스냅샷 확인 시트(`#snapSheet`) 쉬운 문구 — `이미 받은 1~11월 배당을 저장할까요?` / `종목을 바꾸기 전 기준으로 1~11월 배당을 기록해요 (N건). 12월부터만 새 종목으로 계산돼요.` / `[저장 안 함]` · `[1~11월 배당 저장]`(월 범위 `1~${lastMonth}월`·이달 `${thisMonth}월` 동적) · `compute()` 불변.
- 해결됨(v44-66): 4건 일괄 개편 — ① 계좌 배분 `[이렇게 배분해 보세요 →]` 풀폭 강조 버튼(연한 딥그린 틴트 `rgba(22,58,43,.08)`·딥그린 테두리·왼쪽 아이콘 배지·오른쪽 → · `RLBackStack` 시트 그대로) · ② 월별 배당 **확정 vs 예상** — `rl_dividend_log_v1`에 기록이 있는 달 = `✓ 확정`(금액·종목·합계를 기록값으로 고정, 포트폴리오 수정·삭제해도 불변 · 막대 상세·월 헤더 배지) / 기록 없는 달 = 현재 포트폴리오 예상 · `portfolio.html`에서 종목 삭제·수량 변경·종목 수정 시 한 번 묻는 원클릭 스냅샷(`[그대로 두기]` / `[지난달까지 확정 저장]` · 수정 전 포트폴리오 기준 1월~지난달 · 이미 적은 달은 덮어쓰지 않음 · 선택 필드 `snapshot: true`) · ③ `more.html` `앱처럼 홈 화면에 추가` — standalone/TWA(display-mode standalone·fullscreen · navigator.standalone · referrer android-app://)에서 자동 숨김 · ④ `index.html` 세금 계산기 — 상단 적용 조건 바 + `[⚙ 조건 수정]` 바텀시트(입력폼 이동 · 모든 input id·이벤트 유지 · `RLBackStack taxCondSheet`) + `[세금 요약 | 상세 · 구간표]` 2탭(탭1 히어로·KPI 3열·4색 게이지·문턱 게이지·부부 50:50 / 탭2 계산 과정·절벽 구간·금액별 표) · `compute()` 불변.
- 해결됨(v44-65): 피날레 4건 — ① 월별 배당 `③ 1월 ~ 12월 예상 배당금` → 번호 제거(+배당 기록 제목) 및 세금·계좌 배분·목표 월배당·백테스트·비교·파이어 카드 제목의 남은 ①·②·③ 번호 정리 · ② 월별 배당 막대 최대 90px(캔버스 132px) 컴팩트 도미노 비율 → 390×844 한 화면에 연간 예상 배당·1~12월 막대·선택 달 상세 종목까지 · ③ 계좌 배분 `[이렇게 배분해 보세요 →]` 버튼 → v44-59/60 표준 바텀시트(핸들·제목·원형 ✕·RLBackStack `rebalSheet`)로 STEP 1·2 실행 가이드 분리 · ④ 서학개미 인기 ETF 41종 추가(QQQ·QQQM·SPLG·VTI · QLD·TQQQ·SSO·UPRO·SOXL·USD·TSLL·NVDL·SQQQ·TMF · VUG·VGT·SMH·XLK·SCHG·SPMO·IBIT · GLD·GLDM·IAU·SLV·DBC·PDBC·DBA·USO·UNG·CPER · KMLM·BTAL·DBMF·NTSX·NTSI·NTSE·RSSB·RSST · BOXX·BRK-B) → 총 317종 · 랭킹·자산·백테스트·비교 자동완성 카탈로그에 데이터셋 병합.
- 해결됨(v44-64): UI 7건 일괄 개편 — ① `home.html`(+루트 미러) 빠른 메뉴 5개 이중 테두리 제거(민트 둥근 아이콘 44px·15px 라운드 + 라벨만) · ② `index.html` 4색 게이지 12px·999px 라운드 + 뚜렷한 4색(실수령 `#163A2B`/`#2E8B67` · 원천징수 `#64748B`/`#94A3B8` · 추가 세금 `#D97706`/`#F59E0B` · 추가 건보료 `#E03131`/`#F87171`) + 범례 `%` 비율 · ③ 부부 50:50 절약 카드 — 26px·700 · 에메랄드(`#0F6B4E`/`#34D399`) · 민트 틴트(`#EDF5F1`/`#14261E`) + 민트 테두리(`#CFE3DA`/`#234235`) · ④ `calendar.html` 도미노 막대 차트 — 툴팁 제거 · 막대 위 금액 라벨 상시(자동 축소) · 이번 달(서울) 딥그린(`#163A2B`/`#34D399`) vs 세이지(`#CBE0D6`/`#2C4037`) · 막대 탭 즉시 이동 · ⑤ 선택 달 상세 1장(티커·날짜·금액) + `[1~12월 전체 보기 ▾]` 접힘 아코디언 · ⑥ `allocate.html` 절세 문구 `(일반계좌 몰빵 7,309만 − 추천 배분 4,973만)` + `세금·공제 절약 1,797만 원(공제 792만 포함) + 건보료 절약 539만 원` · ⑦ `allocate.html` 파이어 스타일 2탭 `[배분안 | 절세 상세]`(상단 절세계좌 칩 + 10년 누적 절세액 히어로 1장 · 배분안: 추천 계좌 배분·IRP 팁·STEP 1·2 리밸런싱·계좌별 배치표 · 절세 상세: 3박스 상세 카드·절세액 계산 내역·링크·계산 과정).
- 해결됨(v44-63):- 해결됨(v44-63): 전 화면 `ⓘ` 아이콘 **16px** 통일 — `rl-info.js` `.rl-info-btn`(18px 버튼 · 16px 선 SVG · 터치 `::after inset -10px`, 세금·월별 배당·계좌 배분·목표 월배당·백테스트·비교) · `fire.html` `.f59-info` 6개 + `직접 계산하기` 안 `ⓘ 설명 보기` 아이콘 · `portfolio.html` `기준 YYYY-MM-DD 종가 ⓘ` · `home.html` `공시 기준 안내 ⓘ` 모두 같은 16px 선 SVG.
- 해결됨(v44-62): 파이어 `은퇴 가능 시점` 히어로 ⓘ → 현재 입력·계산 값으로 동적 채우는 계산식 바텀시트(`fireInfoHero` · 필요 자산 계산 · 도달 시점 · 배당률 vs 기대수익률 · 국민연금 반영) · `fire.html` 모든 `.f59-info` ⓘ 버튼 투명 배경 + 22px 선 SVG 아이콘 통일.
- 해결됨(v44-61): `ⓘ` 버튼 네모 박스 제거(전 페이지 투명 원형 선 아이콘 · `rl-info.js` 즉시 주입) · 맨 위로 `↑` 우측 하단 고정(`right:16px` · `bottom: 92px`) · 파이어/목표 히어로 숫자 토스 비율(26px·22px·17px) · 파이어 `자산 추이 ⓘ` 22px 통일 · 배당 실수령 기록 빈 화면 문구 톤 개선.
- 해결됨(v44-60): 브랜드 `배당연구소` 통일 · 남은 탭 설명 `ⓘ` 시트(`rl-info.js`) · 가이드·사례집·소개·개인정보 아코디언 + 내용 최신화 · `더보기` 풀 화면 `more.html` · 파이어 ↑ 버튼 겹침 수정(위로 스크롤할 때만 표시).
- 데이터는 매일 07:40·07:50 KST Actions가 자동 커밋(`chore(data): daily … snapshot`) — 손으로 건드리지 말 것.
