/*
 * 배당연구소 — v31 공용 로직 (배당 가계부 · 실수령 한도 트래커 · 예상 배당 일정)
 * ------------------------------------------------------------------------------------
 * home.html 과 portfolio.html 이 "같은 계산 로직 · 같은 저장값"을 쓰도록 한 파일로 모았습니다.
 *  - 배당 수령 기록장 저장: localStorage `rl_dividend_log_v1`  ({ v: 1, entries: [...] })
 *  - 한도 트래커 설정      : localStorage `rl_limit_prefs_v1`    ({ insured, otherIncome })
 *  - 기존 포트폴리오 키 `rl_portfolio_v1` / `rl_portfolio_fx_manual_v1` 는 건드리지 않고 읽기만 합니다.
 *
 * 세법 규칙(v28 원칙)
 *  - 금융소득 종합과세 2,000만 원 / 지역가입자 건보료 1,000만 원 문턱은 "일반계좌 배당"만 합산.
 *    ISA·연금저축·IRP 는 분리과세·과세이연이라 합산에서 빠집니다(화면에 한 줄로 명시).
 *  - 문턱 계산은 세전(배당소득금액) 기준. 세후로 적은 기록은 원천징수율(미국 15% · 국내 15.4%)로 세전 환산.
 *
 * v31 — 한도 트래커 기준 자동 전환
 *  - 올해 배당 수령 기록(rl_dividend_log_v1)이 1건 이상: 실수령 기준(기존).
 *  - 올해 기록이 0건이고 내 포트폴리오(rl_portfolio_v1)에 일반계좌 보유 종목이 있으면:
 *      포트폴리오 일반계좌 예상 연 배당(세전) + 기타 금융소득 → 예상 기준 (ISA·연금저축·IRP 제외).
 *  - 둘 다 없으면 기타 금융소득만(없으면 0%).
 *
 * 브라우저에서는 window.RLLedger, Node 테스트에서는 module.exports 로 같은 객체를 내보냅니다.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RLLedger = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : null), function () {
  "use strict";

  /* ----------------------------------------------------------------
   * 상수
   * ---------------------------------------------------------------- */
  var KEYS = {
    LOG: "rl_dividend_log_v1",
    PREFS: "rl_limit_prefs_v1",
    PORTFOLIO: "rl_portfolio_v1",
    FX_MANUAL: "rl_portfolio_fx_manual_v1"
  };
  var ACCOUNTS = [
    { key: "general", label: "일반" },
    { key: "isa", label: "ISA" },
    { key: "pension", label: "연금저축" },
    { key: "irp", label: "IRP" }
  ];
  var ACCT_KEYS = ["general", "isa", "pension", "irp"];
  var TAX = { USD: 0.15, KRW: 0.154 }; // 미국 원천징수 15% · 국내 15.4%(소득세 14% + 지방소득세 1.4%)
  var LIMITS = {
    FIN: 20000000,          // 금융소득 종합과세 기준
    REGIONAL_HEALTH: 10000000 // 지역가입자 건보료 피부양자 기준(금융소득)
  };
  var WARN_PCT = 80;        // 문턱의 80% 이상이면 얇은 인라인 경고
  var HORIZON_DAYS = 30;    // 예상 배당 일정 카드: 다가오는 30일
  var DEFAULT_FX = 1350;

  var POPULAR = [
    { symbol: "SCHD", name: "Schwab 미국 배당주 ETF" },
    { symbol: "JEPI", name: "JPMorgan 미국 주식 커버드콜" },
    { symbol: "JEPQ", name: "JPMorgan 나스닥 커버드콜" },
    { symbol: "O", name: "리얼티인컴 (월배당)" },
    { symbol: "VYM", name: "Vanguard 고배당 ETF" },
    { symbol: "VOO", name: "Vanguard S&P 500 ETF" },
    { symbol: "458730.KS", name: "TIGER 미국배당다우존스" },
    { symbol: "489250.KS", name: "KODEX 미국배당다우존스" }
  ];

  /* v44-26: 종목명 표기 통일 — data/etf-universe.json 277종 전부 커버(국내 공식 한글명 · 미국 개별주 한글명 · ETF 브랜드명) + 깔끔한 코드(국내 .KS 제거)
   *   NAME_MAP[sym] = [표시코드, 한글 공식명]  예: "458730.KS" -> ["458730", "TIGER 미국배당다우존스"], "AAPL" -> ["AAPL", "애플"] */
  var NAME_MAP = {
    "000100.KS": ["000100", "유한양행"],
    "000150.KS": ["000150", "두산"],
    "000270.KS": ["000270", "기아"],
    "000660.KS": ["000660", "SK하이닉스"],
    "000810.KS": ["000810", "삼성화재"],
    "000880.KS": ["000880", "한화"],
    "001040.KS": ["001040", "CJ"],
    "001450.KS": ["001450", "현대해상"],
    "003490.KS": ["003490", "대한항공"],
    "003540.KS": ["003540", "대신증권"],
    "003550.KS": ["003550", "LG"],
    "004020.KS": ["004020", "현대제철"],
    "004370.KS": ["004370", "농심"],
    "0052D0.KS": ["0052D0", "TIGER 코리아배당다우존스"],
    "005300.KS": ["005300", "롯데칠성"],
    "005380.KS": ["005380", "현대차"],
    "005387.KS": ["005387", "현대차2우B"],
    "005490.KS": ["005490", "POSCO홀딩스"],
    "005830.KS": ["005830", "DB손해보험"],
    "005930.KS": ["005930", "삼성전자"],
    "005935.KS": ["005935", "삼성전자우"],
    "005940.KS": ["005940", "NH투자증권"],
    "006400.KS": ["006400", "삼성SDI"],
    "006800.KS": ["006800", "미래에셋증권"],
    "009150.KS": ["009150", "삼성전기"],
    "010950.KS": ["010950", "S-Oil"],
    "011200.KS": ["011200", "HMM"],
    "012330.KS": ["012330", "현대모비스"],
    "015760.KS": ["015760", "한국전력"],
    "016360.KS": ["016360", "삼성증권"],
    "017670.KS": ["017670", "SK텔레콤"],
    "017800.KS": ["017800", "현대엘리베이터"],
    "018260.KS": ["018260", "삼성에스디에스"],
    "021240.KS": ["021240", "코웨이"],
    "024110.KS": ["024110", "기업은행"],
    "028260.KS": ["028260", "삼성물산"],
    "030200.KS": ["030200", "KT"],
    "032640.KS": ["032640", "LG유플러스"],
    "032830.KS": ["032830", "삼성생명"],
    "033780.KS": ["033780", "KT&G"],
    "034730.KS": ["034730", "SK"],
    "035420.KS": ["035420", "NAVER"],
    "035720.KS": ["035720", "카카오"],
    "036460.KS": ["036460", "한국가스공사"],
    "039490.KS": ["039490", "키움증권"],
    "051910.KS": ["051910", "LG화학"],
    "055550.KS": ["055550", "신한지주"],
    "071050.KS": ["071050", "한국금융지주"],
    "071320.KS": ["071320", "지역난방공사"],
    "086280.KS": ["086280", "현대글로비스"],
    "086790.KS": ["086790", "하나금융지주"],
    "088350.KS": ["088350", "한화생명"],
    "088980.KS": ["088980", "맥쿼리인프라"],
    "094800.KS": ["094800", "맵스리얼티1"],
    "097950.KS": ["097950", "CJ제일제당"],
    "105560.KS": ["105560", "KB금융"],
    "133690.KS": ["133690", "TIGER 미국나스닥100"],
    "138040.KS": ["138040", "메리츠금융지주"],
    "138930.KS": ["138930", "BNK금융지주"],
    "139130.KS": ["139130", "iM금융지주"],
    "161510.KS": ["161510", "PLUS 고배당주"],
    "175330.KS": ["175330", "JB금융지주"],
    "211560.KS": ["211560", "TIGER 배당성장"],
    "241560.KS": ["241560", "두산밥캣"],
    "266160.KS": ["266160", "RISE 고배당"],
    "279530.KS": ["279530", "KODEX 고배당주"],
    "293940.KS": ["293940", "신한알파리츠"],
    "316140.KS": ["316140", "우리금융지주"],
    "329200.KS": ["329200", "TIGER 리츠부동산인프라"],
    "330590.KS": ["330590", "롯데리츠"],
    "348950.KS": ["348950", "제이알글로벌리츠"],
    "350520.KS": ["350520", "이지스레지던스리츠"],
    "357120.KS": ["357120", "코람코라이프인프라리츠"],
    "360750.KS": ["360750", "TIGER 미국S&P500"],
    "365550.KS": ["365550", "ESR켄달스퀘어리츠"],
    "379810.KS": ["379810", "KODEX 미국나스닥100"],
    "395400.KS": ["395400", "SK리츠"],
    "402970.KS": ["402970", "ACE 미국배당다우존스"],
    "404990.KS": ["404990", "신한서부티엔디리츠"],
    "423160.KS": ["423160", "KODEX KOFR금리액티브(합성)"],
    "429000.KS": ["429000", "TIGER 미국S&P500배당귀족"],
    "441640.KS": ["441640", "KODEX 미국배당커버드콜액티브"],
    "441680.KS": ["441680", "TIGER 미국나스닥100커버드콜(합성)"],
    "441800.KS": ["441800", "TIME Korea플러스배당액티브"],
    "446720.KS": ["446720", "SOL 미국배당다우존스"],
    "452360.KS": ["452360", "SOL 미국배당다우존스(H)"],
    "458730.KS": ["458730", "TIGER 미국배당다우존스"],
    "458760.KS": ["458760", "TIGER 미국배당다우존스타겟커버드콜2호"],
    "459580.KS": ["459580", "KODEX CD금리액티브(합성)"],
    "466940.KS": ["466940", "TIGER 은행고배당플러스TOP10"],
    "472150.KS": ["472150", "TIGER 배당커버드콜액티브"],
    "474220.KS": ["474220", "TIGER 미국테크TOP10타겟커버드콜"],
    "476800.KS": ["476800", "KODEX 한국부동산리츠인프라"],
    "481050.KS": ["481050", "KODEX CD1년금리플러스액티브(합성)"],
    "481060.KS": ["481060", "KODEX 미국30년국채타겟커버드콜(합성 H)"],
    "482730.KS": ["482730", "TIGER 미국S&P500타겟데일리커버드콜"],
    "483280.KS": ["483280", "KODEX 미국AI테크TOP10타겟커버드콜"],
    "483290.KS": ["483290", "KODEX 미국배당다우존스타겟커버드콜"],
    "486290.KS": ["486290", "TIGER 미국나스닥100타겟데일리커버드콜"],
    "489250.KS": ["489250", "KODEX 미국배당다우존스"],
    "490490.KS": ["490490", "SOL 미국배당미국채혼합50"],
    "494300.KS": ["494300", "KODEX 미국나스닥100데일리커버드콜OTM"],
    "AAPL": ["AAPL", "애플"],
    "ABBV": ["ABBV", "AbbVie 제약"],
    "ADC": ["ADC", "Agree Realty 리츠"],
    "ADM": ["ADM", "아처대니얼스미드랜드"],
    "ADP": ["ADP", "ADP"],
    "AEP": ["AEP", "아메리칸일렉트릭파워"],
    "AFL": ["AFL", "애플락"],
    "AGNC": ["AGNC", "AGNC Investment mREIT"],
    "AIPI": ["AIPI", "REX AI 프리미엄 인컴"],
    "AMGN": ["AMGN", "암젠"],
    "AMT": ["AMT", "아메리칸타워"],
    "ARCC": ["ARCC", "Ares Capital BDC"],
    "AVB": ["AVB", "아발론베이"],
    "AVGO": ["AVGO", "브로드컴"],
    "BAC": ["BAC", "뱅크오브아메리카"],
    "BEN": ["BEN", "프랭클린리소시스"],
    "BIL": ["BIL", "SPDR 1~3개월 미 국채"],
    "BLK": ["BLK", "블랙록"],
    "BMY": ["BMY", "브리스톨마이어스스큅"],
    "BND": ["BND", "Vanguard 미국 종합채권"],
    "BTCI": ["BTCI", "NEOS 비트코인 하이 인컴"],
    "BTI": ["BTI", "British American Tobacco 담배"],
    "C": ["C", "씨티그룹"],
    "CAT": ["CAT", "캐터필러"],
    "CB": ["CB", "처브"],
    "CCI": ["CCI", "크라운캐슬"],
    "CGDV": ["CGDV", "Capital Group 배당 밸류"],
    "CI": ["CI", "시그나"],
    "CL": ["CL", "콜게이트팜올리브"],
    "CONY": ["CONY", "YieldMax COIN 옵션 인컴"],
    "COST": ["COST", "코스트코"],
    "CSCO": ["CSCO", "시스코"],
    "CSWC": ["CSWC", "캐피털사우스웨스트"],
    "CVS": ["CVS", "CVS헬스"],
    "CVX": ["CVX", "Chevron 석유"],
    "D": ["D", "도미니언에너지"],
    "DE": ["DE", "존디어"],
    "DGRO": ["DGRO", "iShares 배당성장주"],
    "DGRW": ["DGRW", "WisdomTree 미국 퀄리티 배당성장"],
    "DHS": ["DHS", "WisdomTree 미국 고배당"],
    "DIVO": ["DIVO", "Amplify CWP 배당 인컴"],
    "DLN": ["DLN", "WisdomTree 미국 대형 배당"],
    "DLR": ["DLR", "디지털리얼티"],
    "DUK": ["DUK", "듀크에너지"],
    "DVY": ["DVY", "iShares 미국 셀렉트 배당"],
    "ED": ["ED", "컨솔리데이티드에디슨"],
    "EMR": ["EMR", "에머슨일렉트릭"],
    "EPD": ["EPD", "엔터프라이즈프로덕츠"],
    "EPR": ["EPR", "EPR프로퍼티즈"],
    "ESS": ["ESS", "에섹스프로퍼티"],
    "ET": ["ET", "에너지트랜스퍼"],
    "EXC": ["EXC", "엑셀론"],
    "FDVV": ["FDVV", "Fidelity 고배당"],
    "FEPI": ["FEPI", "REX FANG & Innovation 프리미엄 인컴"],
    "GAIN": ["GAIN", "글래드스톤인베스트먼트"],
    "GD": ["GD", "제너럴다이내믹스"],
    "GILD": ["GILD", "길리어드사이언스"],
    "GIS": ["GIS", "제너럴밀스"],
    "GOOGL": ["GOOGL", "알파벳"],
    "GPIQ": ["GPIQ", "Goldman Sachs 나스닥 코어 프리미엄 인컴"],
    "GPIX": ["GPIX", "Goldman Sachs S&P 500 코어 프리미엄 인컴"],
    "GS": ["GS", "골드만삭스"],
    "HD": ["HD", "홈디포"],
    "HDV": ["HDV", "iShares 미국 대형 고배당"],
    "HON": ["HON", "허니웰"],
    "HRL": ["HRL", "홀멜푸드"],
    "HTGC": ["HTGC", "Hercules Capital BDC"],
    "HYG": ["HYG", "iShares 미국 하이일드 회사채"],
    "IBM": ["IBM", "IBM"],
    "INTC": ["INTC", "인텔"],
    "ITW": ["ITW", "일리노이툴웍스"],
    "IVV": ["IVV", "iShares Core S&P 500"],
    "IWMI": ["IWMI", "NEOS 러셀2000 하이 인컴"],
    "JEPI": ["JEPI", "JPMorgan 미국 주식 커버드콜"],
    "JEPQ": ["JEPQ", "JPMorgan 나스닥 커버드콜"],
    "JNJ": ["JNJ", "Johnson & Johnson 제약"],
    "JNK": ["JNK", "SPDR 미국 하이일드 회사채"],
    "JPIE": ["JPIE", "JPMorgan 인컴 ETF"],
    "JPM": ["JPM", "JP모건"],
    "JPST": ["JPST", "JPMorgan Ultra-Short 인컴"],
    "KHC": ["KHC", "크래프트하인즈"],
    "KMB": ["KMB", "킴벌리클라크"],
    "KNG": ["KNG", "FT Vest 배당귀족 타겟 인컴"],
    "KO": ["KO", "Coca-Cola 음료"],
    "LAND": ["LAND", "글래드스톤랜드"],
    "LLY": ["LLY", "일라이릴리"],
    "LMT": ["LMT", "록히드마틴"],
    "LOW": ["LOW", "로우스"],
    "MA": ["MA", "마스터카드"],
    "MAIN": ["MAIN", "Main Street Capital BDC"],
    "MCD": ["MCD", "맥도날드"],
    "MDLZ": ["MDLZ", "몬델리즈"],
    "MDT": ["MDT", "메드트로닉"],
    "MET": ["MET", "메트라이프"],
    "META": ["META", "메타"],
    "MINT": ["MINT", "PIMCO Enhanced 단기채권"],
    "MMM": ["MMM", "3M"],
    "MO": ["MO", "Altria 담배"],
    "MPLX": ["MPLX", "MPLX"],
    "MRK": ["MRK", "머크"],
    "MS": ["MS", "모건스탠리"],
    "MSFT": ["MSFT", "마이크로소프트"],
    "MSTY": ["MSTY", "YieldMax MSTR 옵션 인컴"],
    "NEE": ["NEE", "넥스트에라에너지"],
    "NLY": ["NLY", "Annaly Capital mREIT"],
    "NNN": ["NNN", "NNN REIT 리츠"],
    "NOBL": ["NOBL", "ProShares 배당귀족"],
    "NVDA": ["NVDA", "엔비디아"],
    "NVDY": ["NVDY", "YieldMax NVDA 옵션 인컴"],
    "O": ["O", "Realty Income 리츠"],
    "OBDC": ["OBDC", "Blue Owl Capital BDC"],
    "PEP": ["PEP", "PepsiCo 음료·과자"],
    "PFE": ["PFE", "Pfizer 제약"],
    "PFF": ["PFF", "iShares 미국 우선주·인컴"],
    "PFFD": ["PFFD", "Global X 미국 우선주"],
    "PG": ["PG", "Procter & Gamble 생활용품"],
    "PGR": ["PGR", "프로그레시브"],
    "PM": ["PM", "Philip Morris 담배"],
    "PRU": ["PRU", "프루덴셜파이낸셜"],
    "PSA": ["PSA", "퍼블릭스토리지"],
    "QCOM": ["QCOM", "퀄컴"],
    "QDTE": ["QDTE", "Roundhill 나스닥100 0DTE 커버드콜"],
    "QDVO": ["QDVO", "Amplify CWP 성장·인컴"],
    "QQQI": ["QQQI", "NEOS 나스닥100 하이 인컴"],
    "QQQT": ["QQQT", "Defiance 나스닥100 타겟 인컴"],
    "QYLD": ["QYLD", "Global X 나스닥100 커버드콜"],
    "RDTE": ["RDTE", "Roundhill 러셀2000 0DTE 커버드콜"],
    "RDVY": ["RDVY", "First Trust 배당성장 달성주"],
    "RTX": ["RTX", "RTX"],
    "RYLD": ["RYLD", "Global X 러셀2000 커버드콜"],
    "SBUX": ["SBUX", "스타벅스"],
    "SCHD": ["SCHD", "Schwab 미국 배당주 ETF"],
    "SCHH": ["SCHH", "Schwab 미국 리츠"],
    "SDY": ["SDY", "SPDR S&P 배당귀족"],
    "SGOV": ["SGOV", "iShares 0~3개월 미 국채"],
    "SHV": ["SHV", "iShares 0~1년 미 국채"],
    "SO": ["SO", "서던컴퍼니"],
    "SPHD": ["SPHD", "Invesco S&P 500 고배당 저변동"],
    "SPY": ["SPY", "SPDR S&P 500"],
    "SPYD": ["SPYD", "SPDR S&P 500 고배당"],
    "SPYI": ["SPYI", "NEOS S&P 500 하이 인컴"],
    "SPYT": ["SPYT", "Defiance S&P 500 타겟 인컴"],
    "STAG": ["STAG", "STAG Industrial 리츠"],
    "SVOL": ["SVOL", "Simplify -1x Volatility 프리미엄 인컴"],
    "SYY": ["SYY", "시스코 푸드서비스"],
    "T": ["T", "AT&T 통신"],
    "TFLO": ["TFLO", "iShares 플로팅금리 국채"],
    "TGT": ["TGT", "타깃"],
    "TLT": ["TLT", "iShares 20년+ 미 장기국채"],
    "TLTW": ["TLTW", "iShares 20년+ 국채 BuyWrite"],
    "TROW": ["TROW", "T.로우프라이스"],
    "TSLX": ["TSLX", "식스스트리트스페셜티렌딩"],
    "TSLY": ["TSLY", "YieldMax TSLA 옵션 인컴"],
    "TXN": ["TXN", "텍사스인스트루먼트"],
    "ULTY": ["ULTY", "YieldMax 울트라 옵션 인컴"],
    "UNH": ["UNH", "유나이티드헬스"],
    "UPS": ["UPS", "UPS"],
    "USFR": ["USFR", "WisdomTree 플로팅금리 국채"],
    "V": ["V", "비자"],
    "VICI": ["VICI", "VICI Properties 리츠"],
    "VIG": ["VIG", "Vanguard 배당성장"],
    "VNQ": ["VNQ", "Vanguard 미국 리츠"],
    "VOO": ["VOO", "Vanguard S&P 500"],
    "VTV": ["VTV", "Vanguard 대형 밸류"],
    "VYM": ["VYM", "Vanguard 고배당주"],
    "VZ": ["VZ", "Verizon 통신"],
    "WFC": ["WFC", "웰스파고"],
    "WM": ["WM", "웨이스트매니지먼트"],
    "WMT": ["WMT", "월마트"],
    "WPC": ["WPC", "W. P. Carey 리츠"],
    "XDTE": ["XDTE", "Roundhill S&P 500 0DTE 커버드콜"],
    "XEL": ["XEL", "엑셀에너지"],
    "XOM": ["XOM", "Exxon Mobil 석유"],
    "XYLD": ["XYLD", "Global X S&P 500 커버드콜"],
    "YMAG": ["YMAG", "YieldMax 매그니피센트7 옵션 인컴"],
    "YMAX": ["YMAX", "YieldMax 옵션 인컴 종합"],
  };
  function normSym(sym) { return String(sym == null ? "" : sym).trim().toUpperCase(); }
  function codeOf(sym) {
    var s = normSym(sym);
    if (NAME_MAP[s]) return NAME_MAP[s][0];
    return s.replace(/\.(KS|KQ)$/i, "");
  }
  function nameOf(sym, fallback) {
    var s = normSym(sym);
    if (NAME_MAP[s]) return NAME_MAP[s][1];
    if (fallback && String(fallback).trim()) return String(fallback).trim();
    for (var i = 0; i < POPULAR.length; i++) if (POPULAR[i].symbol === s) return POPULAR[i].name;
    return codeOf(s);
  }
  /* "TIGER 미국배당다우존스 (458730)" — 한글 공식명 + 코드 병기 */
  function nameLabel(sym, fallback) {
    var s = normSym(sym);
    var nm = nameOf(s, fallback), cd = codeOf(s);
    if (!nm || nm === cd) return cd;
    return nm + " (" + cd + ")";
  }

  // 오프라인·Worker 오류 시에도 카드가 깨지지 않도록 넣어 둔 최근 1년 배당 이력 스냅샷(2026-12-25 조회).
  // [배당락일 unix초, 주당 배당금] — 최근 지급 주기(간격)를 추정해 다음 배당락일을 계산합니다.
  var FALLBACK_EVENTS = {
    "SCHD": { currency: "USD", name: "Schwab 미국 배당주 ETF", events: [[1774445400, 0.257], [1782307800, 0.253], [1790170200, 0.267], [1796826600, 0.28]] },
    "JEPI": { currency: "USD", name: "JPMorgan 미국 주식 커버드콜", events: [[1767191400, 0.427], [1770042600, 0.344], [1772461800, 0.351], [1775050200, 0.421], [1777642200, 0.448], [1780320600, 0.389], [1782912600, 0.387], [1785763800, 0.367], [1788269400, 0.371], [1790861400, 0.341], [1793629800, 0.347], [1796135400, 0.409]] },
    "JEPQ": { currency: "USD", name: "JPMorgan 나스닥 커버드콜", events: [[1767191400, 0.576], [1770042600, 0.466], [1772461800, 0.509], [1775050200, 0.559], [1777642200, 0.591], [1780320600, 0.564], [1782912600, 0.637], [1785763800, 0.705], [1788269400, 0.683], [1790861400, 0.567], [1793629800, 0.54], [1796135400, 0.64]] },
    "O": { currency: "USD", name: "리얼티인컴 (월배당)", events: [[1767191400, 0.27], [1769749800, 0.27], [1772183400, 0.27], [1774913400, 0.271], [1777501800, 0.271], [1780021800, 0.271], [1782786600, 0.271], [1785450600, 0.271], [1788114600, 0.271], [1790778600, 0.272], [1793356200, 0.272], [1796029800, 0.274]] },
    "VYM": { currency: "USD", name: "Vanguard 고배당 ETF", events: [[1773963000, 0.862], [1781746200, 0.98], [1789666200, 0.887]] },
    "VOO": { currency: "USD", name: "Vanguard S&P 500 ETF", events: [[1774571400, 1.872], [1782447000, 1.962], [1790542200, 1.823], [1797821400, 2.044]] },
    "458730.KS": { currency: "KRW", name: "TIGER 미국배당다우존스", events: [[1766993400, 40], [1769671800, 32], [1772098200, 38], [1774744200, 36], [1777422600, 33], [1780007400, 36], [1782661800, 45], [1785340200, 37], [1787845800, 30], [1790596200, 39], [1793212200, 35], [1795710600, 30]] },
    "489250.KS": { currency: "KRW", name: "KODEX 미국배당다우존스", events: [[1768354200, 34], [1770859800, 28], [1773268200, 32], [1776036600, 33], [1778707800, 26], [1781213400, 29], [1783968600, 40], [1786565400, 37], [1789248600, 24], [1791912600, 37], [1794325800, 27], [1796981400, 25]] }
  };

  /* ----------------------------------------------------------------
   * 작은 유틸
   * ---------------------------------------------------------------- */
  function isFiniteNum(v) { return typeof v === "number" && isFinite(v); }
  function toNum(v) { var n = Number(v); return isFinite(n) ? n : NaN; }
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function getStorage(s) {
    if (s) return s;
    try { return (typeof localStorage !== "undefined" && localStorage) ? localStorage : null; } catch (e) { return null; }
  }
  function readJSON(storage, key) {
    try {
      var st = getStorage(storage);
      if (!st) return null;
      var raw = st.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }
  function writeJSON(storage, key, value) {
    try {
      var st = getStorage(storage);
      if (!st) return false;
      st.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }

  function validFx(v) {
    var n = toNum(v);
    if (!isFinite(n) || n < 500 || n > 3000) return DEFAULT_FX;
    return Math.round(n * 100) / 100;
  }

  /* "YYYY-MM-DD" → { y, m(0~11), d } | null */
  function parseYMD(str) {
    var mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str == null ? "" : str));
    if (!mt) return null;
    var y = Number(mt[1]), mo = Number(mt[2]), d = Number(mt[3]);
    if (y < 1970 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    if (d > dim) return null;
    return { y: y, m: mo - 1, d: d };
  }
  function ymdOfSec(sec) {
    var d = new Date(Number(sec) * 1000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function monthKey(y, m) { return y + "-" + pad2(m + 1); }
  function addMonths(y, m, delta) {
    var t = y * 12 + m + delta;
    return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
  }
  function monthLabel(y, m, baseYear) {
    return (y === baseYear ? "" : y + "년 ") + (m + 1) + "월";
  }

  /* ----------------------------------------------------------------
   * 표시용 숫자 포맷 (home · portfolio 공용)
   * ---------------------------------------------------------------- */
  function fmtWon(n) {
    var x = Math.round(Number(n) || 0);
    return (x < 0 ? "-" : "") + Math.abs(x).toLocaleString("ko-KR") + "원";
  }
  function fmtManWon(n) {
    var x = Math.round(Number(n) || 0);
    var sign = x < 0 ? "-" : "";
    x = Math.abs(x);
    if (x >= 1e8) {
      var eok = Math.floor(x / 1e8), man = Math.round((x % 1e8) / 1e4);
      if (man >= 10000) { eok += 1; man = 0; }
      return sign + eok.toLocaleString("ko-KR") + "억" + (man > 0 ? " " + man.toLocaleString("ko-KR") + "만" : "") + " 원";
    }
    if (x >= 1e4) return sign + Math.round(x / 1e4).toLocaleString("ko-KR") + "만 원";
    return sign + x.toLocaleString("ko-KR") + "원";
  }
  /* signed: +34,000원 / -12,000원 / 0원 */
  function fmtSignedWon(n) {
    var x = Math.round(Number(n) || 0);
    if (x === 0) return "0원";
    return (x > 0 ? "+" : "-") + Math.abs(x).toLocaleString("ko-KR") + "원";
  }

  /* ----------------------------------------------------------------
   * 배당 수령 기록장 — 항목 정규화 · 저장
   * entry = { id, date:"YYYY-MM-DD", symbol, name, acct, currency, amount, amountType, memo, demo, createdAt }
   * ---------------------------------------------------------------- */
  function acctOf(raw) {
    var s = String(raw == null ? "" : raw).trim().toLowerCase();
    return (s === "isa" || s === "pension" || s === "irp") ? s : "general";
  }
  function acctLabel(key) {
    for (var i = 0; i < ACCOUNTS.length; i++) if (ACCOUNTS[i].key === key) return ACCOUNTS[i].label;
    return "일반";
  }
  function makeId() {
    return "d_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e6).toString(36);
  }
  function normalizeEntry(raw) {
    raw = raw || {};
    var date = String(raw.date || "").trim();
    if (!parseYMD(date)) date = "";
    var symbol = String(raw.symbol || "").trim().slice(0, 30);
    if (/^[a-zA-Z0-9.\-^]+$/.test(symbol)) symbol = symbol.toUpperCase();
    var name = String(raw.name || "").trim().slice(0, 80);
    var currency = String(raw.currency || "").trim().toUpperCase() === "USD" ? "USD" : "KRW";
    var amount = toNum(raw.amount);
    if (!isFinite(amount) || amount < 0) amount = 0;
    amount = currency === "USD" ? round2(amount) : Math.round(amount);
    var amountType = String(raw.amountType || "").trim().toLowerCase() === "before" ? "before" : "after";
    var memo = String(raw.memo || "").trim().slice(0, 120);
    var id = String(raw.id || "").trim().slice(0, 60) || makeId();
    var createdAt = toNum(raw.createdAt);
    if (!isFinite(createdAt) || createdAt <= 0) createdAt = Date.now();
    var out = {
      id: id, date: date, symbol: symbol, name: name, acct: acctOf(raw.acct),
      currency: currency, amount: amount, amountType: amountType, memo: memo,
      demo: raw.demo === true, createdAt: Math.round(createdAt)
    };
    /* v44-66: 원클릭 확정 스냅샷("지난달까지 확정 저장")으로 만든 기록 — 선택 필드(기존 스키마 그대로) */
    if (raw.snapshot === true) out.snapshot = true;
    return out;
  }
  function normalizeLog(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.entries) ? raw.entries : []);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var e = normalizeEntry(list[i]);
      if (!e.date || !(e.amount > 0)) continue;
      out.push(e);
    }
    return out;
  }
  function loadLog(storage) {
    return normalizeLog(readJSON(storage, KEYS.LOG));
  }
  function saveLog(entries, storage) {
    var clean = normalizeLog(entries);
    writeJSON(storage, KEYS.LOG, { v: 1, entries: clean });
    return clean;
  }

  /* v44-66: 배당 실수령 기록(rl_dividend_log_v1 · demo 제외)이 있는 달 = 확정 달. boolean[12] 반환 */
  function recordedMonths(year, storage) {
    var out = [false, false, false, false, false, false, false, false, false, false, false, false];
    try {
      var list = loadLog(storage);
      var prefix = String(year) + "-";
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (!e || e.demo === true || !e.date || e.date.indexOf(prefix) !== 0) continue;
        var mm = Number(e.date.slice(5, 7)) - 1;
        if (mm >= 0 && mm < 12) out[mm] = true;
      }
    } catch (err) {}
    return out;
  }

  /* 세율 · 세후 · 세전 */
  function taxRateOf(currency) { return String(currency).toUpperCase() === "USD" ? TAX.USD : TAX.KRW; }
  function afterOf(e) {
    var a = Number(e.amount) || 0;
    if (e.amountType === "before") return a * (1 - taxRateOf(e.currency));
    return a;
  }
  function grossOf(e) {
    var a = Number(e.amount) || 0;
    if (e.amountType === "after") return a / (1 - taxRateOf(e.currency));
    return a;
  }
  function toKrw(amount, currency, fxRate) {
    var a = Number(amount) || 0;
    return String(currency).toUpperCase() === "USD" ? a * validFx(fxRate) : a;
  }

  /* ----------------------------------------------------------------
   * 월별 · 연간 집계 (배당 가계부 요약)
   * ---------------------------------------------------------------- */
  function summarize(entries, opts) {
    opts = opts || {};
    var now = opts.now ? new Date(opts.now) : new Date();
    var year = opts.year != null ? Number(opts.year) : now.getFullYear();
    var month = opts.month != null ? Number(opts.month) : now.getMonth();
    var fxRate = validFx(opts.fxRate);
    var list = normalizeLog(entries);

    var byMonth = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    var byMonthGross = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    var byAcct = { general: 0, isa: 0, pension: 0, irp: 0 };
    var byAcctGross = { general: 0, isa: 0, pension: 0, irp: 0 };
    var yearAfter = 0, yearGross = 0, monthAfter = 0, monthGross = 0;
    var yearCount = 0, monthCount = 0;
    var monthly = {}; // "YYYY-MM" → { after, count }

    var pm = addMonths(year, month, -1);
    var prevKey = monthKey(pm.y, pm.m);
    var prevYearKey = monthKey(year - 1, month);

    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var p = parseYMD(e.date);
      if (!p) continue;
      var afterK = toKrw(afterOf(e), e.currency, fxRate);
      var grossK = toKrw(grossOf(e), e.currency, fxRate);
      var k = monthKey(p.y, p.m);
      if (!monthly[k]) monthly[k] = { after: 0, count: 0 };
      monthly[k].after += afterK;
      monthly[k].count += 1;
      if (p.y === year) {
        byMonth[p.m] += afterK;
        byMonthGross[p.m] += grossK;
        byAcct[e.acct] += afterK;
        byAcctGross[e.acct] += grossK;
        yearAfter += afterK; yearGross += grossK; yearCount += 1;
        if (p.m === month) { monthAfter += afterK; monthGross += grossK; monthCount += 1; }
      }
    }

    var prevM = monthly[prevKey] || { after: 0, count: 0 };
    var prevYM = monthly[prevYearKey] || { after: 0, count: 0 };
    var taxFreeAfter = byAcct.isa + byAcct.pension + byAcct.irp;
    var monthsWithData = 0;
    for (var m = 0; m < 12; m++) if (byMonth[m] > 0) monthsWithData += 1;

    function cmp(cur, base) {
      var has = base.count > 0;
      var diff = has ? Math.round(cur - base.after) : null;
      var pct = (has && base.after > 0) ? (cur - base.after) / base.after * 100 : null;
      return { has: has, amount: Math.round(base.after), diff: diff, pct: pct };
    }
    var cPrev = cmp(monthAfter, prevM);
    var cPrevY = cmp(monthAfter, prevYM);

    return {
      year: year, month: month, fxRate: fxRate,
      yearAfter: Math.round(yearAfter), yearGross: Math.round(yearGross),
      monthAfter: Math.round(monthAfter), monthGross: Math.round(monthGross),
      yearCount: yearCount, monthCount: monthCount,
      byMonth: byMonth.map(Math.round), byMonthGross: byMonthGross.map(Math.round),
      byAcct: { general: Math.round(byAcct.general), isa: Math.round(byAcct.isa), pension: Math.round(byAcct.pension), irp: Math.round(byAcct.irp) },
      byAcctGross: { general: Math.round(byAcctGross.general), isa: Math.round(byAcctGross.isa), pension: Math.round(byAcctGross.pension), irp: Math.round(byAcctGross.irp) },
      generalAfterYear: Math.round(byAcct.general),
      taxFreeAfterYear: Math.round(taxFreeAfter),
      generalSharePct: yearAfter > 0 ? (byAcct.general / yearAfter * 100) : 0,
      taxFreeSharePct: yearAfter > 0 ? (taxFreeAfter / yearAfter * 100) : 0,
      monthsWithData: monthsWithData,
      prevMonth: {
        key: prevKey, year: pm.y, month: pm.m, label: monthLabel(pm.y, pm.m, year),
        has: cPrev.has, amount: cPrev.amount, diff: cPrev.diff, pct: cPrev.pct
      },
      prevYearMonth: {
        key: prevYearKey, year: year - 1, month: month, label: monthLabel(year - 1, month, year),
        has: cPrevY.has, amount: cPrevY.amount, diff: cPrevY.diff, pct: cPrevY.pct
      }
    };
  }

  /* ----------------------------------------------------------------
   * 포트폴리오(rl_portfolio_v1) 예상 연 배당 — 계좌 분리 (일반계좌만 합산)
   *   저장된 byAcct.general.annualBefore(세전·원화)를 우선 사용하고,
   *   구버전 저장값은 totalBefore × (일반계좌 평가액 비율)로 추정합니다.
   *   ISA·연금저축·IRP 는 합산에서 제외합니다(v28 원칙).
   * ---------------------------------------------------------------- */
  function portfolioExpected(raw) {
    var p = raw;
    if (p === undefined) p = readJSON(null, KEYS.PORTFOLIO);
    if (typeof p === "string") { try { p = JSON.parse(p); } catch (e) { p = null; } }
    if (!p || !Array.isArray(p.items) || !p.items.length) return null;

    var generalHeld = 0, taxFreeHeld = 0;
    for (var i = 0; i < p.items.length; i++) {
      var it = p.items[i] || {};
      var sym = String(it.symbol || "").trim().toUpperCase();
      if (!/^[A-Z0-9.\-^]{1,15}$/.test(sym)) continue;
      var shares = Number(it.shares);
      if (!(shares > 0)) continue;
      if (acctOf(it.acct) === "general") generalHeld += 1;
      else taxFreeHeld += 1;
    }
    var heldCount = generalHeld + taxFreeHeld;
    if (heldCount === 0) return null;

    var general = 0, taxFree = 0;
    var ba = (p.byAcct && typeof p.byAcct === "object") ? p.byAcct : null;
    var hasByAcct = false;
    if (ba && ba.general && ba.general.annualBefore !== undefined && ba.general.annualBefore !== null) {
      var bg = Number(ba.general.annualBefore);
      if (isFinite(bg) && bg >= 0) {
        hasByAcct = true;
        general = bg;
        var tfKeys = ["isa", "pension", "irp"];
        for (var k = 0; k < tfKeys.length; k++) {
          var tfa = ba[tfKeys[k]] ? Number(ba[tfKeys[k]].annualBefore) : 0;
          if (isFinite(tfa) && tfa > 0) taxFree += tfa;
        }
      }
    }
    if (!hasByAcct && p.generalBefore !== undefined && p.generalBefore !== null) {
      var gb = Number(p.generalBefore);
      if (isFinite(gb) && gb >= 0) {
        hasByAcct = true;
        general = gb;
        var tb0 = Number(p.totalBefore);
        if (isFinite(tb0) && tb0 > general) taxFree = tb0 - general;
      }
    }
    if (!hasByAcct) {
      var tv = Number(p.totalValue), tb = Number(p.totalBefore), yp = Number(p.yieldPct);
      if (!isFinite(tb) || !(tb > 0)) tb = (isFinite(tv) && tv > 0 && isFinite(yp) && yp > 0) ? tv * yp / 100 : 0;
      if (tb > 0) {
        var gv = Number(p.generalValue);
        if (generalHeld > 0 && taxFreeHeld === 0) { general = tb; taxFree = 0; }
        else if (generalHeld === 0) { general = 0; taxFree = tb; }
        else if (isFinite(tv) && tv > 0 && isFinite(gv) && gv >= 0) {
          general = tb * Math.min(1, gv / tv);
          taxFree = tb - general;
        }
        // 계좌 분리가 불가능하면 보수적으로 일반계좌 합산 0
      }
    }
    return {
      generalAnnual: Math.round(general),
      taxFreeAnnual: Math.round(taxFree),
      generalHeld: generalHeld, taxFreeHeld: taxFreeHeld, heldCount: heldCount,
      totalAnnual: Math.round(general + taxFree)
    };
  }

  /* ----------------------------------------------------------------
   * 실수령 한도 트래커 (일반계좌 배당만 반영 · v31 포트폴리오 예상치 폴백)
   * prefs = { insured: "employee" | "regional", otherIncome: 원 }
   * opts  = { year, fxRate, portfolio: rl_portfolio_v1 객체(또는 문자열) }
   *   opts.portfolio 를 생략하면 localStorage 의 rl_portfolio_v1 을 읽습니다.
   * ---------------------------------------------------------------- */
  function normalizePrefs(raw) {
    raw = raw || {};
    var insured = String(raw.insured || "").trim().toLowerCase() === "regional" ? "regional" : "employee";
    var other = toNum(raw.otherIncome);
    if (!isFinite(other) || other < 0) other = 0;
    if (other > 1e12) other = 1e12;
    return { insured: insured, otherIncome: Math.round(other) };
  }
  function loadPrefs(storage) {
    return normalizePrefs(readJSON(storage, KEYS.PREFS));
  }
  function savePrefs(prefs, storage) {
    var p = normalizePrefs(prefs);
    writeJSON(storage, KEYS.PREFS, p);
    return p;
  }
  function computeLimit(entries, prefs, opts) {
    opts = opts || {};
    var now = opts.now ? new Date(opts.now) : new Date();
    var year = opts.year != null ? Number(opts.year) : now.getFullYear();
    var fxRate = validFx(opts.fxRate);
    var pr = normalizePrefs(prefs);
    var list = normalizeLog(entries);

    var generalGross = 0, taxFreeGross = 0, generalCount = 0, taxFreeCount = 0;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var p = parseYMD(e.date);
      if (!p || p.y !== year) continue;
      var g = toKrw(grossOf(e), e.currency, fxRate);
      if (e.acct === "general") { generalGross += g; generalCount += 1; }
      else { taxFreeGross += g; taxFreeCount += 1; }
    }
    var recordCount = generalCount + taxFreeCount;

    /* v31: 올해 실수령 기록이 0건이면 내 포트폴리오 일반계좌 예상 연 배당(세전)으로 계산
       v32: 실수령 기준일 때도 연말 예상(포트폴리오 일반계좌 예상 연 배당 + 기타 금융소득) 예고를 위해 항상 읽습니다. */
    var pfRaw = Object.prototype.hasOwnProperty.call(opts, "portfolio") ? opts.portfolio : undefined;
    var pe = portfolioExpected(pfRaw);
    var fromPortfolio = false;
    if (recordCount === 0 && pe) {
      generalGross = pe.generalAnnual;
      taxFreeGross = pe.taxFreeAnnual;
      fromPortfolio = pe.generalAnnual > 0;
    }

    var basis, basisLabel;
    if (recordCount > 0) { basis = "actual"; basisLabel = "실수령 기준"; }
    else if (fromPortfolio) { basis = "portfolio"; basisLabel = "예상 기준"; }
    else if (pr.otherIncome > 0) { basis = "other"; basisLabel = "기타 금융소득 기준"; }
    else { basis = "none"; basisLabel = "기록 없음"; }
    var basisNote = "";
    if (basis === "portfolio") basisNote = "기록장 입력 시 실수령 기준으로 자동 전환";
    else if (basis === "other" || basis === "none") basisNote = "배당 기록에 입력하면 실수령 기준으로 바뀌어요";

    var threshold = pr.insured === "regional" ? LIMITS.REGIONAL_HEALTH : LIMITS.FIN;
    var total = generalGross + pr.otherIncome;
    var pct = threshold > 0 ? (total / threshold * 100) : 0;
    var level = total >= threshold ? "over" : (pct >= WARN_PCT ? "warn" : "ok");

    /* v32: 실수령 기준 — 내 포트폴리오 일반계좌 예상 연 배당(세전) + 기타 금융소득이
       선택한 문턱의 80% 이상/초과라면 연말 예상 예고 배너를 보여줍니다.
       ISA·연금저축·IRP 는 합산 제외(portfolioExpected.generalAnnual 만 사용).
       현재 실수령 기준 경고가 이미 더 심한 상태(레벨이 더 높거나 예상%가 더 낮음)면 띄우지 않습니다. */
    var forecastGeneral = pe ? pe.generalAnnual : 0;
    var forecastTotal = forecastGeneral + pr.otherIncome;
    var forecastPct = threshold > 0 ? (forecastTotal / threshold * 100) : 0;
    var forecastLevel = forecastTotal >= threshold ? "over" : (forecastPct >= WARN_PCT ? "warn" : "ok");
    var sev = { ok: 0, warn: 1, over: 2 };
    var forecastShow = basis === "actual" && forecastGeneral > 0 && forecastLevel !== "ok" &&
      sev[level] <= sev[forecastLevel] && forecastPct > pct;
    return {
      year: year, insured: pr.insured,
      threshold: threshold,
      thresholdLabel: pr.insured === "regional" ? "지역가입자 건보료 1,000만 원 문턱" : "금융소득 종합과세 2,000만 원 문턱",
      thresholdNote: pr.insured === "regional" ? "건보 1,000만 · 종합과세 2,000만" : "종합과세 2,000만",
      generalGross: Math.round(generalGross), taxFreeGross: Math.round(taxFreeGross),
      generalCount: generalCount, taxFreeCount: taxFreeCount, recordCount: recordCount,
      otherIncome: pr.otherIncome,
      total: Math.round(total),
      pct: pct,
      warnPct: WARN_PCT,
      level: level,
      remaining: Math.max(0, Math.round(threshold - total)),
      overBy: Math.max(0, Math.round(total - threshold)),
      finThreshold: LIMITS.FIN,
      finPct: total / LIMITS.FIN * 100,
      finRemaining: Math.max(0, Math.round(LIMITS.FIN - total)),
      /* v31: 계산 출처 — actual(실수령) / portfolio(포트폴리오 예상) / other(기타 금융소득) / none */
      basis: basis, basisLabel: basisLabel, basisNote: basisNote,
      fromPortfolio: fromPortfolio,
      portfolioGeneral: pe ? pe.generalAnnual : 0,
      portfolioTaxFree: pe ? pe.taxFreeAnnual : 0,
      portfolioGeneralCount: pe ? pe.generalHeld : 0,
      portfolioTaxFreeCount: pe ? pe.taxFreeHeld : 0,
      portfolioHeldCount: pe ? pe.heldCount : 0,
      /* v32: 연말 예상 예고 (실수령 기준일 때 포트폴리오 일반계좌 예상 연 배당 + 기타 금융소득) */
      forecastGeneral: Math.round(forecastGeneral),
      forecastTotal: Math.round(forecastTotal),
      forecastPct: forecastPct,
      forecastLevel: forecastLevel,
      forecastShow: forecastShow,
      forecastRemaining: Math.max(0, Math.round(threshold - forecastTotal)),
      forecastOverBy: Math.max(0, Math.round(forecastTotal - threshold)),
      hasAny: recordCount > 0 || fromPortfolio || pr.otherIncome > 0
    };
  }

  /* ----------------------------------------------------------------
   * 다가오는 예상 배당락 일정 (지급 주기 기반 추정)
   *   Yahoo 최근 1년 배당 이력의 배당락일 간격(중앙값)으로 다음 배당락일을 계산합니다.
   *   v44-84: 월배당은 간격을 더하는 대신 ‘최근 이벤트의 UTC 일자 중앙값(예: 매월 1일)’으로 다음 달 날짜를 만듭니다.
   *     (고정 +30일 방식은 1월 1일 배당락 JEPQ를 12/31 → 1/30으로 밀어냈다. 토·일·미국 휴장일은 다음 영업일로 보정.)
   *   확정 공시가 아니므로 화면에 "지급 주기 기반 추정 일정 · 실제 배당락·지급일은 운용사 공시 확인" 배지를 붙입니다.
   * ---------------------------------------------------------------- */
  function freqOfDays(ivDays) {
    if (ivDays <= 40) return { key: "monthly", label: "월배당" };
    if (ivDays <= 110) return { key: "quarterly", label: "분기배당" };
    if (ivDays <= 200) return { key: "semiannual", label: "반기배당" };
    return { key: "annual", label: "연배당" };
  }
  /* v44-84: Asia/Seoul 달력 날짜의 UTC 자정 초 — 브라우저 시간대와 무관하게 오늘(KST)을 구한다 */
  function seoulDaySec(d) {
    var k = new Date(d.getTime() + 9 * 3600 * 1000);
    return Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) / 1000;
  }
  /* v44-84: 미국 정규장(NYSE) 정규 휴장일 — 월배당 추정일이 휴장일이면 다음 영업일로 넘긴다 (2027-01-01 → 01-04) */
  function nthWeekdayUTC(y, m, wd, nth) {
    var first = new Date(Date.UTC(y, m, 1)).getUTCDay();
    return 1 + ((wd - first + 7) % 7) + (nth - 1) * 7;
  }
  function lastWeekdayUTC(y, m, wd) {
    var dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return dim - ((new Date(Date.UTC(y, m, dim)).getUTCDay() - wd + 7) % 7);
  }
  function easterUTC(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100;
    var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var mm = Math.floor((a + 11 * h + 22 * l) / 451);
    var mon = Math.floor((h + l - 7 * mm + 114) / 31);
    var day = ((h + l - 7 * mm + 114) % 31) + 1;
    return new Date(Date.UTC(y, mon - 1, day));
  }
  function usMarketClosed(y, m, d) {
    var wd = new Date(Date.UTC(y, m, d)).getUTCDay();
    if (wd === 0 || wd === 6) return true;
    /* 신정: 일요일이면 1/2(월) 대체, 토요일은 NYSE가 12/31을 휴장으로 보지 않는다 */
    var nyDay = new Date(Date.UTC(y, 0, 1)).getUTCDay() === 0 ? 2 : 1;
    if (m === 0 && d === nyDay) return true;
    if (m === 0 && d === nthWeekdayUTC(y, 0, 1, 3)) return true;       /* 마틴 루터 킹 데이 */
    if (m === 1 && d === nthWeekdayUTC(y, 1, 1, 3)) return true;       /* 대통령의 날 */
    var gf = new Date(easterUTC(y).getTime() - 2 * 86400000);          /* 성금요일 */
    if (m === gf.getUTCMonth() && d === gf.getUTCDate()) return true;
    if (m === 4 && d === lastWeekdayUTC(y, 4, 1)) return true;         /* 메모리얼 데이 */
    /* 준틴스 · 독립기념일 · 크리스마스 — 토요일이면 전날(금), 일요일이면 다음날(월) */
    var fixed = [[5, 19], [6, 4], [11, 25]];
    for (var q = 0; q < fixed.length; q++) {
      var fm = fixed[q][0], fd = fixed[q][1];
      var fw = new Date(Date.UTC(y, fm, fd)).getUTCDay();
      var obs = fw === 6 ? fd - 1 : (fw === 0 ? fd + 1 : fd);
      if (m === fm && d === obs) return true;
    }
    if (m === 8 && d === nthWeekdayUTC(y, 8, 1, 1)) return true;       /* 노동절 */
    if (m === 10 && d === nthWeekdayUTC(y, 10, 4, 4)) return true;     /* 추수감사절 */
    return false;
  }
  function nextTradingDaySec(sec) {
    var s = sec, g = 0;
    while (g < 12) {
      var dt = new Date(s * 1000);
      if (!usMarketClosed(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate())) break;
      s += 86400; g += 1;
    }
    return s;
  }
  function estimateNext(events, today) {
    if (!Array.isArray(events) || !events.length) return null;
    var evs = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i] || {};
      var t = Number(ev.t), amt = Number(ev.amount);
      if (isFinite(t) && t > 0) evs.push({ t: t, amount: (isFinite(amt) && amt > 0) ? amt : 0 });
    }
    if (!evs.length) return null;
    evs.sort(function (a, b) { return a.t - b.t; });
    var n = evs.length;

    var diffs = [];
    for (var k = Math.max(1, n - 6); k < n; k++) diffs.push((evs[k].t - evs[k - 1].t) / 86400);
    var ivDays;
    if (!diffs.length) ivDays = 365;
    else {
      diffs.sort(function (a, b) { return a - b; });
      ivDays = diffs[Math.floor(diffs.length / 2)];
    }
    if (!(ivDays > 0)) ivDays = 365;
    if (ivDays < 20) ivDays = 30;
    else if (ivDays > 400) ivDays = 365;

    var now = today ? new Date(today) : new Date();
    var todaySec = seoulDaySec(now);
    var lastDaySec = Math.floor(evs[n - 1].t / 86400) * 86400;
    /* v44-84: 월배당 판정 — 간격 중앙값 25~35일이거나 최근 1년 이벤트가 10~13건 */
    var monthly = (ivDays >= 25 && ivDays <= 35) || (n >= 10 && n <= 13);
    /* v44-87: 다음 배당락은 마지막 배당락보다 최소 한 주기(약 1/4 주기 · 7일 이상)는 떨어져야 한다.
     *   — 전년 12/30·31 배당락(JEPQ·JEPI·JPST 등 ‘1월 몫’) 나흘 뒤인 1/4을 다음 배당락으로 또 내놓아
     *     ‘배당 일정’이 1월 배당(세후 1,239,489원)과 다른 금액(최근 4회 평균 1,054,291원)을 같은 달에 겹쳐 보이던 버그.
     *     (주기 30일 → 최소 8일 · 12/31 뒤 1/4은 탈락 → 다음 달 2/1) */
    var minGapSec = Math.max(7, Math.round(ivDays * 0.25)) * 86400;
    var next = 0, guard = 0;
    if (monthly) {
      /* 최근 최대 12개 이벤트의 UTC 일자 중앙값 (연말 12/31 같은 예외 1건은 중앙값이 흡수) */
      var rdays = [];
      for (var q = Math.max(0, n - 12); q < n; q++) rdays.push(new Date(evs[q].t * 1000).getUTCDate());
      rdays.sort(function (a, b) { return a - b; });
      var mid = rdays.length >> 1;
      var domDay = (rdays.length % 2) ? rdays[mid] : Math.round((rdays[mid - 1] + rdays[mid]) / 2);
      domDay = Math.max(1, Math.min(31, domDay));
      var base = new Date(todaySec * 1000);
      var cy = base.getUTCFullYear(), cm = base.getUTCMonth();
      for (var mo = 0; mo < 24; mo++) {
        var dim = new Date(Date.UTC(cy, cm + 1, 0)).getUTCDate();
        var raw = Date.UTC(cy, cm, Math.min(domDay, dim)) / 1000;
        var adj = nextTradingDaySec(raw);
        if (adj >= todaySec && adj >= lastDaySec + minGapSec) { next = adj; break; }
        cm += 1;
        if (cm > 11) { cm = 0; cy += 1; }
      }
      if (!next) next = nextTradingDaySec(todaySec);
    } else {
      next = lastDaySec + ivDays * 86400;
      while (next < todaySec && guard < 600) { next += ivDays * 86400; guard += 1; }
    }
    var daysUntil = Math.round((next - todaySec) / 86400);

    var recent = evs.slice(-Math.min(4, n)), sum = 0;
    for (var r = 0; r < recent.length; r++) sum += recent[r].amount;
    var f = freqOfDays(ivDays);
    if (monthly && f.key !== "monthly") f = { key: "monthly", label: "월배당" };
    return {
      t: next, date: ymdOfSec(next), daysUntil: daysUntil,
      freqKey: f.key, freqLabel: f.label,
      intervalDays: Math.round(ivDays * 10) / 10,
      avgAmount: recent.length ? sum / recent.length : 0,
      lastDate: ymdOfSec(lastDaySec), eventCount: n
    };
  }
  function shortNameOf(sym) {
    var s = normSym(sym);
    if (NAME_MAP[s]) return NAME_MAP[s][1];
    for (var i = 0; i < POPULAR.length; i++) if (POPULAR[i].symbol === s) return POPULAR[i].name;
    return "";
  }
  /* map: { SYM: { currency, name, events:[{t, amount}] } } */
  function estimateUpcoming(map, opts) {
    opts = opts || {};
    var today = opts.today ? new Date(opts.today) : new Date();
    var horizon = opts.horizonDays != null ? Number(opts.horizonDays) : HORIZON_DAYS;
    var out = [];
    if (!map) return out;
    for (var sym in map) {
      if (!Object.prototype.hasOwnProperty.call(map, sym)) continue;
      var m = map[sym];
      if (!m) continue;
      var est = estimateNext(m.events, today);
      if (!est) continue;
      if (est.daysUntil < 0 || est.daysUntil > horizon) continue;
      out.push({
        symbol: sym,
        name: m.name || shortNameOf(sym) || sym,
        currency: m.currency || "USD",
        date: est.date, daysUntil: est.daysUntil,
        freqKey: est.freqKey, freqLabel: est.freqLabel,
        avgAmount: est.avgAmount, eventCount: est.eventCount,
        fromFallback: !!m.fromFallback
      });
    }
    out.sort(function (a, b) {
      if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
      return a.symbol < b.symbol ? -1 : (a.symbol > b.symbol ? 1 : 0);
    });
    if (opts.maxItems) out = out.slice(0, opts.maxItems);
    return out;
  }
  /* 오프라인 폴백용: FALLBACK_EVENTS 를 map 형태로 복사 */
  function fallbackMap(symbols) {
    var out = {};
    var list = symbols && symbols.length ? symbols : POPULAR.map(function (p) { return p.symbol; });
    for (var i = 0; i < list.length; i++) {
      var sym = list[i];
      var f = FALLBACK_EVENTS[sym];
      if (!f) continue;
      out[sym] = {
        currency: f.currency, name: f.name, fromFallback: true,
        events: f.events.map(function (e) { return { t: e[0], amount: e[1] }; })
      };
    }
    return out;
  }

  /* ----------------------------------------------------------------
   * 예시 데이터 (사용자가 '예시 데이터 체험'을 누를 때만 저장)
   * v44-91: 오늘(Asia/Seoul) 기준 '지난 12개월'(이번 달 전달부터 11개월 전까지)로 자동 생성
   *   — 해가 바뀌어도 미래 날짜가 생기지 않는다 (2027-01-01 → 2026-01 ~ 2026-12)
   * ---------------------------------------------------------------- */
  function demoEntries(nowDate) {
    var baseMs = nowDate ? new Date(nowDate).getTime() : Date.now();
    var k = new Date(baseMs + 9 * 3600 * 1000); /* Asia/Seoul 벽시계를 UTC 메서드로 읽는다 */
    var curY = k.getUTCFullYear(), curM = k.getUTCMonth(); /* 이번 달(0-based) */
    function ymBack(back) { /* 지난달 = 0 · 그 전 달 = 1 … 11개월 전 = 11 */
      var mm = curM - 1 - back, yy = curY;
      while (mm < 0) { mm += 12; yy -= 1; }
      return { y: yy, m: mm };
    }
    function iso(back, dd) {
      var t = ymBack(back);
      var dim = new Date(Date.UTC(t.y, t.m + 1, 0)).getUTCDate();
      return t.y + "-" + pad2(t.m + 1) + "-" + pad2(Math.min(dd, dim));
    }
    var rows = [
      [iso(11, 15), "SCHD", "Schwab 미국 배당주 ETF", "general", "USD", 18.40, "after", "예시 · 분기 배당"],
      [iso(10, 2), "JEPI", "JPMorgan 미국 주식 커버드콜", "general", "USD", 16.10, "after", "예시 · 월배당"],
      [iso(9, 25), "SCHD", "Schwab 미국 배당주 ETF", "general", "USD", 19.60, "after", "예시 · 분기 배당"],
      [iso(8, 1), "JEPI", "JPMorgan 미국 주식 커버드콜", "isa", "USD", 14.80, "after", "예시 · ISA 계좌"],
      [iso(7, 15), "458730.KS", "TIGER 미국배당다우존스", "pension", "KRW", 38000, "after", "예시 · 연금저축"],
      [iso(6, 24), "SCHD", "Schwab 미국 배당주 ETF", "general", "USD", 15.90, "after", "예시 · 분기 배당"],
      [iso(5, 31), "O", "리얼티인컴 (월배당)", "general", "USD", 7.90, "after", "예시 · 월배당"],
      [iso(4, 3), "JEPQ", "JPMorgan 나스닥 커버드콜", "isa", "USD", 22.50, "after", "예시 · ISA 계좌"],
      [iso(3, 23), "SCHD", "Schwab 미국 배당주 ETF", "general", "USD", 17.20, "after", "예시 · 분기 배당"],
      [iso(2, 1), "JEPI", "JPMorgan 미국 주식 커버드콜", "general", "USD", 15.30, "after", "예시 · 월배당"],
      [iso(1, 2), "JEPQ", "JPMorgan 나스닥 커버드콜", "general", "USD", 24.60, "after", "예시 · 월배당"],
      [iso(0, 1), "JEPI", "JPMorgan 미국 주식 커버드콜", "general", "USD", 16.80, "after", "예시 · 월배당"],
      [iso(0, 9), "SCHD", "Schwab 미국 배당주 ETF", "general", "USD", 20.50, "before", "예시 · 세전으로 적은 기록"],
      [iso(0, 15), "458730.KS", "TIGER 미국배당다우존스", "pension", "KRW", 37500, "after", "예시 · 연금저축"]
    ];
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      out.push(normalizeEntry({
        id: "demo_" + i, date: r[0], symbol: r[1], name: r[2], acct: r[3],
        currency: r[4], amount: r[5], amountType: r[6], memo: r[7],
        demo: true, createdAt: Date.now() - (rows.length - i) * 1000
      }));
    }
    return out;
  }

  /* ----------------------------------------------------------------
   * 포트폴리오(rl_portfolio_v1) 읽기 — 홈에서 보유 종목 · 환율 재사용
   * ---------------------------------------------------------------- */
  function readPortfolio(storage) {
    var p = readJSON(storage, KEYS.PORTFOLIO);
    if (!p || !Array.isArray(p.items)) return null;
    var items = [];
    var seen = {};
    for (var i = 0; i < p.items.length && items.length < 50; i++) {
      var it = p.items[i] || {};
      var sym = String(it.symbol || "").trim().toUpperCase().slice(0, 15);
      /* v44-9: 같은 종목이라도 계좌가 다르면 별도 보유 행 — (종목·계좌) 기준으로만 중복 제거 */
      /* v44-12: 같은 계좌에서도 별칭(메모)이 다르면 별도 행 — (종목·계좌·별칭) 기준 · memo 보존 */
      var acctKey = acctOf(it.acct);
      var memo = String(it.memo == null ? "" : it.memo).replace(/\s+/g, " ").trim().slice(0, 16);
      var key = sym + "|" + acctKey + "|" + memo;
      if (!/^[A-Z0-9.\-^]{1,15}$/.test(sym) || seen[key]) continue;
      seen[key] = true;
      var shares = Number(it.shares);
      if (!isFinite(shares) || shares < 0) shares = 0;
      items.push({ symbol: sym, shares: Math.floor(shares), acct: acctKey, memo: memo });
    }
    var fx = toNum(p.fxRate);
    if (!isFinite(fx) || fx < 500 || fx > 3000) fx = 0;
    var tv = toNum(p.totalValue), tb = toNum(p.totalBefore), yp = toNum(p.yieldPct);
    var exp = portfolioExpected(p);
    return {
      items: items,
      fxRate: fx ? Math.round(fx * 100) / 100 : 0,
      totalValue: (isFinite(tv) && tv > 0) ? tv : 0,
      totalBefore: (isFinite(tb) && tb > 0) ? tb : 0,
      yieldPct: (isFinite(yp) && yp > 0) ? yp : 0,
      generalBefore: exp ? exp.generalAnnual : 0,
      taxFreeBefore: exp ? exp.taxFreeAnnual : 0,
      generalHeld: exp ? exp.generalHeld : 0,
      taxFreeHeld: exp ? exp.taxFreeHeld : 0
    };
  }

  return {
    KEYS: KEYS, ACCOUNTS: ACCOUNTS, ACCT_KEYS: ACCT_KEYS, TAX: TAX, LIMITS: LIMITS,
    WARN_PCT: WARN_PCT, HORIZON_DAYS: HORIZON_DAYS, DEFAULT_FX: DEFAULT_FX,
    POPULAR: POPULAR, FALLBACK_EVENTS: FALLBACK_EVENTS,
    parseYMD: parseYMD, ymdOfSec: ymdOfSec, monthKey: monthKey,
    acctOf: acctOf, acctLabel: acctLabel, makeId: makeId,
    normalizeEntry: normalizeEntry, normalizeLog: normalizeLog,
    loadLog: loadLog, saveLog: saveLog, recordedMonths: recordedMonths,
    taxRateOf: taxRateOf, afterOf: afterOf, grossOf: grossOf, toKrw: toKrw,
    summarize: summarize,
    normalizePrefs: normalizePrefs, loadPrefs: loadPrefs, savePrefs: savePrefs,
    portfolioExpected: portfolioExpected, computeLimit: computeLimit,
    estimateNext: estimateNext, estimateUpcoming: estimateUpcoming, fallbackMap: fallbackMap, shortNameOf: shortNameOf,
    NAME_MAP: NAME_MAP, codeOf: codeOf, nameOf: nameOf, nameLabel: nameLabel,
    demoEntries: demoEntries, readPortfolio: readPortfolio,
    fmtWon: fmtWon, fmtManWon: fmtManWon, fmtSignedWon: fmtSignedWon,
    _readJSON: readJSON, _writeJSON: writeJSON, _validFx: validFx
  };
});
