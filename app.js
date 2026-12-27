// =========================================================================
// 1. CẤU HÌNH NỀN TẢNG (TỰ ĐỌC TỪ config.json SINH BỞI GITHUB SECRETS)
// =========================================================================
const APP_BASE_URL = (() => {
  const sheetHref = document.getElementById('main-stylesheet')?.getAttribute('href') || './styles.css';
  try {
    return new URL('./', new URL(sheetHref, window.location.href)).href;
  } catch {
    return `${window.location.origin}/`;
  }
})();

const SITE_CONFIG = {
  DATA_URL: new URL('data.json', APP_BASE_URL).href,
  CONFIG_URL: new URL('config.json', APP_BASE_URL).href,
  API_URL: '',
  REPORT_APP_URL: '',
  SHOW_FOOTER_LOGIN: true,
  MAX_UPLOAD_MB: 12
};

const CACHE_KEY = 'portal_qld_tn_cache_v5';
const SESSION_KEY = 'portal_qld_tn_admin_v5';
const OVERRIDE_API_KEY = 'portal_qld_tn_override_api_v1';
const OVERRIDE_REPORT_URL_KEY = 'portal_qld_tn_override_rep_v1';

// =========================================================================
// 2. THƯ VIỆN ICON & ĐỐI TƯỢNG ÁP DỤNG
// =========================================================================
const ICON_LIBRARY = {
  pill: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 15.5a2 2 0 0 0-1.4-1.4l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0Z"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  clipboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>`,
  building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`
};

const ICON_OPTIONS = [
  { key: 'pill', label: 'Dược phẩm' },
  { key: 'sparkle', label: 'Mỹ phẩm' },
  { key: 'chart', label: 'Báo cáo' },
  { key: 'book', label: 'Văn bản' },
  { key: 'shield', label: 'Thanh tra / Quản lý' },
  { key: 'clipboard', label: 'Hồ sơ / Thủ tục' },
  { key: 'building', label: 'Cơ sở / Đơn vị' },
  { key: 'bell', label: 'Thông báo' }
];

const ROLE_OPTIONS = [
  { id: 'all', label: 'Tất cả đối tượng' },
  { id: 'nha_thuoc', label: 'Nhà thuốc / Quầy thuốc' },
  { id: 'ban_buon', label: 'Cơ sở bán buôn (GDP)' },
  { id: 'cskbcb', label: 'Bệnh viện / CSKBCB' },
  { id: 'my_pham', label: 'Cơ sở Mỹ phẩm' },
  { id: 'qlnn', label: 'Quản lý nhà nước' }
];

const DEFAULT_SETTINGS = {
  orgParent: 'SỞ Y TẾ TỈNH THÁI NGUYÊN',
  siteTitle: 'Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên',
  siteSubtitle: 'Cổng thông tin quản lý nhà nước về Dược, Mỹ phẩm và điều phối thực hiện chế độ báo cáo trực tuyến',
  logoShort: 'NVD',
  themeColor: '#005C9C',
  contactInfo: 'Phòng Nghiệp vụ Dược · Sở Y tế tỉnh Thái Nguyên',
  noticeEnabled: true,
  noticeTitle: 'Đôn đốc chế độ báo cáo',
  noticeText: 'Các cơ sở mở tab Báo cáo để xem văn bản đôn đốc từng đợt và thực hiện đăng ký nhận biểu mẫu qua Gmail.',
  footerText: 'Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên · Cổng Quản lý nhà nước & Tiếp nhận báo cáo'
};

const DEFAULT_TABS = [
  {
    id: 'duoc', label: 'Dược', color: '#005C9C', iconKey: 'pill', order: 1, visible: true,
    topics: [{ id: 'd_hanh_nghe', title: 'Hành nghề & Kinh doanh dược', desc: 'CCHND, GPP/GDP' }]
  },
  {
    id: 'mypham', label: 'Mỹ phẩm', color: '#0D9488', iconKey: 'sparkle', order: 2, visible: true,
    topics: [{ id: 'mp_cong_bo', title: 'Công bố sản phẩm & Hồ sơ PIF', desc: 'Phiếu công bố, PIF' }]
  },
  {
    id: 'baocao', label: 'Báo cáo', color: '#D97706', iconKey: 'chart', order: 3, visible: true,
    topics: [{ id: 'bc_dinh_ky', title: 'Chế độ báo cáo định kỳ', desc: 'Khung lịch & hướng dẫn' }]
  },
  {
    id: 'vanban', label: 'Văn bản', color: '#7C3AED', iconKey: 'book', order: 4, visible: true,
    topics: [{ id: 'vb_luat_nd', title: 'Luật & Nghị định', desc: 'Văn bản quy phạm pháp luật' }]
  }
];

// =========================================================================
// 3. TRẠNG THÁI ỨNG DỤNG & ĐỊNH TUYẾN LINK NGẮN (/baocao/slug)
// =========================================================================
let SITE_SETTINGS = { ...DEFAULT_SETTINGS };
let TABS = structuredCloneSafe(DEFAULT_TABS);
let ITEMS = [];
let REPORT_PERIODS = [];
let AI_KNOWLEDGE = [];

const state = {
  activeTab: 'duoc',
  activeTopic: 'd_hanh_nghe',
  roleFilter: 'all',
  focusedPeriodSlug: '',
  pendingRoute: '',
  mobileStage: 'topics',
  expandedItems: {},
  expandedPeriods: {},
  showAllPeriods: false,
  collapseReportHub: false,
  noticeDismissed: false,
  showAllTopic: {},
  searchQuery: '',
  loading: true,
  loadError: '',
  isAdmin: false,
  adminToken: '',
  adminFeatures: { ai: false, githubSync: false, driveUpload: false, reportFolderRead: false },
  lastAiReportReq: null
};

function getVisibleTabs() {
  return (TABS || [])
    .filter(t => t && (state.isAdmin || t.visible !== false))
    .sort((a, b) => (a.order || 99) - (b.order || 99));
}

function captureIncomingRoute() {
  const params = new URLSearchParams(window.location.search);
  let route = params.get('route') || '';
  if (!route) {
    try {
      route = sessionStorage.getItem('qld_spa_route') || '';
      sessionStorage.removeItem('qld_spa_route');
    } catch {}
  }
  if (!route && window.location.pathname && window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
    route = window.location.pathname + window.location.hash;
  }
  if (!route && window.location.hash) {
    route = window.location.hash;
  }
  state.pendingRoute = route.trim();
}

function applyIncomingRoute() {
  const raw = (state.pendingRoute || '').trim();
  if (!raw) return;

  const visibleTabs = getVisibleTabs();
  if (!visibleTabs.length) return;

  // Hỗ trợ cả #tab/topic/item và /baocao/myphamnam2026
  const clean = raw.split('?')[0].replace(/^#\/?/, '').replace(/^\/+|\/+$/g, '');
  if (!clean) return;
  const parts = clean.split('/').filter(Boolean);
  if (!parts.length) return;

  const first = parts[0].toLowerCase();
  const second = parts[1] ? parts[1].toLowerCase() : '';
  const third = parts[2] || '';

  // Khớp đường dẫn ngắn tới một Đợt báo cáo: /baocao/<slug> hoặc /r/<slug>
  if ((first === 'baocao' || first === 'r') && second) {
    const matchedPeriod = REPORT_PERIODS.find(p =>
      (p.slug && p.slug.toLowerCase() === second) || p.id.toLowerCase() === second
    );
    const bcTab = visibleTabs.find(t => t.id === 'baocao') || visibleTabs[0];
    state.activeTab = bcTab.id;
    state.activeTopic = bcTab.topics[0]?.id || '';
    if (matchedPeriod) {
      state.focusedPeriodSlug = matchedPeriod.slug || matchedPeriod.id;
      syncBrowserUrl(`/baocao/${state.focusedPeriodSlug}`);
      state.pendingRoute = '';
      return;
    }
  }

  // Khớp Tab
  const tabObj = visibleTabs.find(t => t.id.toLowerCase() === first);
  if (tabObj) {
    state.activeTab = tabObj.id;
    if (second) {
      const topicObj = (tabObj.topics || []).find(tp => tp.id.toLowerCase() === second);
      if (topicObj) {
        state.activeTopic = topicObj.id;
        state.mobileStage = 'items';
        if (third) state.expandedItems[third] = true;
      } else {
        const itemMatch = ITEMS.find(it =>
          (it.slug && it.slug.toLowerCase() === second) || it.id.toLowerCase() === second
        );
        if (itemMatch) {
          state.activeTopic = itemMatch.topic;
          state.mobileStage = 'items';
          state.expandedItems[itemMatch.id] = true;
        } else {
          state.activeTopic = tabObj.topics[0]?.id || '';
        }
      }
    } else {
      state.activeTopic = tabObj.topics[0]?.id || '';
    }
    state.pendingRoute = '';
    return;
  }

  // Thử khớp trực tiếp slug của đợt báo cáo hoặc bài đăng ở cấp 1
  const directPeriod = REPORT_PERIODS.find(p => (p.slug && p.slug.toLowerCase() === first) || p.id.toLowerCase() === first);
  if (directPeriod) {
    state.activeTab = 'baocao';
    state.focusedPeriodSlug = directPeriod.slug || directPeriod.id;
    state.pendingRoute = '';
    return;
  }

  const directItem = ITEMS.find(it => (it.slug && it.slug.toLowerCase() === first) || it.id.toLowerCase() === first);
  if (directItem) {
    const ownerTab = visibleTabs.find(t => (t.topics || []).some(tp => tp.id === directItem.topic));
    if (ownerTab) state.activeTab = ownerTab.id;
    state.activeTopic = directItem.topic;
    state.mobileStage = 'items';
    state.expandedItems[directItem.id] = true;
    state.pendingRoute = '';
  }
}

function syncBrowserUrl(shortRelPath = '') {
  try {
    const baseObj = new URL(APP_BASE_URL);
    if (shortRelPath) {
      const cleanRel = shortRelPath.replace(/^\/+/, '');
      const targetUrl = new URL(cleanRel, baseObj).pathname;
      if (window.location.pathname !== targetUrl || window.location.search) {
        history.replaceState(null, '', targetUrl);
      }
      return;
    }
    const nextHash = `#${state.activeTab}${state.activeTopic ? '/' + state.activeTopic : ''}`;
    const rootPath = baseObj.pathname;
    if (window.location.pathname !== rootPath || window.location.hash !== nextHash || window.location.search) {
      history.replaceState(null, '', `${rootPath}${nextHash}`);
    }
  } catch {}
}

function buildShortShareUrl(relPath) {
  return new URL(relPath.replace(/^\/+/, ''), APP_BASE_URL).href;
}

// =========================================================================
// 4. TẢI CONFIG (TỪ SECRETS) & DỮ LIỆU CHÍNH
// =========================================================================
async function loadRuntimeConfig() {
  try {
    const ovApi = localStorage.getItem(OVERRIDE_API_KEY) || '';
    const ovRep = localStorage.getItem(OVERRIDE_REPORT_URL_KEY) || '';
    if (ovApi) SITE_CONFIG.API_URL = ovApi;
    if (ovRep) SITE_CONFIG.REPORT_APP_URL = ovRep;
  } catch {}

  if (window.location.protocol === 'file:') return;
  try {
    const res = await fetch(SITE_CONFIG.CONFIG_URL, { cache: 'no-store' });
    if (!res.ok) return;
    const cfg = await res.json();
    if (cfg && typeof cfg.apiUrl === 'string' && cfg.apiUrl.trim()) {
      SITE_CONFIG.API_URL = cfg.apiUrl.trim();
    }
    if (cfg && typeof cfg.reportAppUrl === 'string' && cfg.reportAppUrl.trim()) {
      SITE_CONFIG.REPORT_APP_URL = cfg.reportAppUrl.trim();
    }
  } catch {}
}

async function loadData(forceFresh = false) {
  let cachedObj = null;
  try {
    cachedObj = JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {}

  if (!forceFresh && cachedObj && Array.isArray(cachedObj.items)) {
    applyPayloadToMemory(cachedObj);
    state.loading = false;
    applyIncomingRoute();
    render();
  } else if (forceFresh) {
    state.loading = true;
    renderWorkspace();
  }

  if (window.location.protocol === 'file:' && !SITE_CONFIG.DATA_URL.startsWith('http')) {
    state.loading = false;
    if (!ITEMS.length) {
      state.loadError = 'Trình duyệt chặn đọc file cục bộ (file://). Hãy mở qua GitHub Pages hoặc chạy lệnh: py -m http.server 8000 tại thư mục dự án rồi vào http://localhost:8000';
    }
    render();
    return;
  }

  // Nếu vừa bấm "Làm mới" (forceFresh) và đã có QLD19_Backend API_URL -> ưu tiên đọc trực tiếp từ Google Sheets mới nhất
  let fetchUrl = SITE_CONFIG.DATA_URL;
  const hasRecentLocalDirty = cachedObj && cachedObj.localDirtyAt && (Date.now() - cachedObj.localDirtyAt < 10 * 60 * 1000);
  if (SITE_CONFIG.API_URL && (forceFresh || hasRecentLocalDirty)) {
    fetchUrl = `${SITE_CONFIG.API_URL}?action=data`;
  }

  try {
    const res = await fetch(fetchUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const trimmed = text.trim();

    let payload = {};
    if (trimmed.startsWith('{')) {
      payload = JSON.parse(trimmed);
    } else if (trimmed.startsWith('[')) {
      payload = { items: JSON.parse(trimmed) };
    } else {
      payload = { items: parseCSVToItems(text) };
    }

    // Tránh ghi đè bằng bản data.json cũ trên GitHub nếu máy vừa lưu bài mới chưa quá 10 phút
    if (
      !forceFresh &&
      hasRecentLocalDirty &&
      fetchUrl === SITE_CONFIG.DATA_URL &&
      payload.updatedAt &&
      cachedObj.updatedAt &&
      String(payload.updatedAt) < String(cachedObj.updatedAt)
    ) {
      state.loading = false;
      render();
      return;
    }

    applyPayloadToMemory(payload);
    state.loadError = '';
    state.loading = false;
    saveLocalDataCache(false);
    applyIncomingRoute();
    render();
    if (forceFresh) showToast(`Đã đồng bộ ${ITEMS.length} nội dung & ${REPORT_PERIODS.length} đợt báo cáo`);
  } catch (err) {
    state.loading = false;
    if (!ITEMS.length) {
      state.loadError = 'Không thể tải dữ liệu từ nguồn DATA_URL. Vui lòng kiểm tra file data.json hoặc kết nối mạng.';
    }
    render();
    if (forceFresh) showToast('Không thể kết nối nguồn dữ liệu');
  }
}

function applyPayloadToMemory(payload) {
  SITE_SETTINGS = { ...DEFAULT_SETTINGS, ...(payload.siteSettings || payload.meta || {}) };
  if (Array.isArray(payload.tabs) && payload.tabs.length) {
    TABS = normalizeTabs(payload.tabs);
  }
  ITEMS = normalizeItems(payload.items || []);
  REPORT_PERIODS = normalizePeriods(payload.reportPeriods || []);
  AI_KNOWLEDGE = Array.isArray(payload.aiKnowledge) ? payload.aiKnowledge : [];

  const visibleTabs = getVisibleTabs();
  if (visibleTabs.length && !visibleTabs.some(t => t.id === state.activeTab)) {
    state.activeTab = visibleTabs[0].id;
  }
  const activeTabObj = visibleTabs.find(t => t.id === state.activeTab) || visibleTabs[0];
  if (activeTabObj && activeTabObj.topics.length && !activeTabObj.topics.some(tp => tp.id === state.activeTopic)) {
    state.activeTopic = activeTabObj.topics[0].id;
  }
}

function saveLocalDataCache(markDirty = false) {
  try {
    const prev = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      ts: Date.now(),
      updatedAt: new Date().toISOString(),
      localDirtyAt: markDirty ? Date.now() : (prev && prev.localDirtyAt ? prev.localDirtyAt : 0),
      siteSettings: SITE_SETTINGS,
      tabs: TABS,
      items: ITEMS,
      reportPeriods: REPORT_PERIODS,
      aiKnowledge: AI_KNOWLEDGE
    }));
  } catch {}
}

function refreshFromSource() {
  loadData(true);
}

function normalizeTabs(rawTabs) {
  return (rawTabs || []).filter(t => t && t.id && t.label).map((t, idx) => ({
    id: slugifyId(t.id),
    label: String(t.label).trim(),
    color: sanitizeColor(t.color, '#005C9C'),
    iconKey: ICON_LIBRARY[t.iconKey] ? t.iconKey : 'book',
    order: Number(t.order) || (idx + 1),
    visible: t.visible !== false,
    topics: Array.isArray(t.topics)
      ? t.topics.filter(tp => tp && tp.id && tp.title).map(tp => ({
          id: slugifyId(tp.id),
          title: String(tp.title).trim(),
          desc: String(tp.desc || '').trim()
        }))
      : []
  }));
}

function normalizeItems(rawList) {
  return (rawList || []).filter(x => x && x.title && x.topic).map((x, idx) => ({
    id: String(x.id || `item_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    slug: slugifySlug(x.slug || x.id || x.title),
    topic: String(x.topic || '').trim(),
    docType: String(x.docType || '').trim(),
    code: String(x.code || '').trim(),
    issuer: String(x.issuer || '').trim(),
    issuedDate: String(x.issuedDate || '').trim(),
    date: String(x.date || '').trim(),
    tag: String(x.tag || '').trim(),
    title: String(x.title || '').trim(),
    legalCitations: String(x.legalCitations || '').trim(),
    summary: String(x.summary || '').trim(),
    target: String(x.target || '').trim(),
    targetCodes: parseTargetCodes(x.targetCodes, x.target),
    detail: String(x.detail || '').trim(),
    links: parseLinksField(x.links)
  }));
}

function normalizePeriods(rawList) {
  return (rawList || []).filter(p => p && p.id && p.title).map(p => ({
    id: String(p.id).replace(/[^a-zA-Z0-9_-]/g, ''),
    slug: slugifySlug(p.slug || p.id),
    title: String(p.title || '').trim(),
    frequency: String(p.frequency || 'Định kỳ').trim(),
    targetTypes: Array.isArray(p.targetTypes)
      ? p.targetTypes.map(x => String(x).trim()).filter(Boolean)
      : String(p.targetTypes || '').split(',').map(s => s.trim()).filter(Boolean),
    deadline: String(p.deadline || '').trim(),
    dispatchCode: String(p.dispatchCode || '').trim(),
    dispatchTitle: String(p.dispatchTitle || '').trim(),
    dispatchUrl: sanitizeUrl(p.dispatchUrl || ''),
    linkedPostId: String(p.linkedPostId || '').trim(),
    reportSheetId: String(p.reportSheetId || '').trim(),
    reporterUrl: sanitizeUrl(p.reporterUrl || ''),
    templateUrl: sanitizeUrl(p.templateUrl || ''),
    instructions: String(p.instructions || p.description || '').trim(),
    status: String(p.status || 'open').trim(),
    stats: {
      registered: Number(p.stats?.registered || 0),
      completed: Number(p.stats?.completed || 0)
    }
  }));
}

function parseTargetCodes(rawCodes, rawTargetText = '') {
  if (Array.isArray(rawCodes) && rawCodes.length) {
    return rawCodes.map(x => String(x).trim()).filter(Boolean);
  }
  if (typeof rawCodes === 'string' && rawCodes.trim()) {
    return rawCodes.split(',').map(s => s.trim()).filter(Boolean);
  }
  const t = String(rawTargetText || '').toLowerCase();
  const out = [];
  if (!t) return out;
  if (/nhà thuốc|quầy thuốc|bán lẻ|gpp|tất cả/.test(t)) out.push('nha_thuoc');
  if (/bán buôn|gdp|phân phối|dược liệu|tất cả/.test(t)) out.push('ban_buon');
  if (/cskbcb|bệnh viện|khám bệnh|chữa bệnh|tất cả/.test(t)) out.push('cskbcb');
  if (/mỹ phẩm|cgmp|pif|tất cả/.test(t)) out.push('my_pham');
  if (/quản lý|cơ quan|sở y tế/.test(t)) out.push('qlnn');
  return out;
}

function parseLinksField(val) {
  if (Array.isArray(val)) {
    return val
      .map(l => ({ label: String(l.label || '').trim() || 'Mở tài liệu', url: sanitizeUrl(l.url) }))
      .filter(l => l.url);
  }
  if (typeof val === 'string' && val.trim()) {
    const s = val.trim();
    if (s.startsWith('[')) {
      try { return parseLinksField(JSON.parse(s)); } catch {}
    }
    return s.split(/\s*;\s*|\n+/).map(part => {
      const [a, b] = part.split('|').map(t => t.trim());
      return b
        ? { label: a || 'Mở tài liệu', url: sanitizeUrl(b) }
        : { label: 'Mở tài liệu', url: sanitizeUrl(a) };
    }).filter(l => l.url);
  }
  return [];
}

function parseCSVToItems(csvText) {
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i], next = csvText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\r' && next === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; }
      else if (ch === '\n' || ch === '\r') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => h.replace(/^\uFEFF/, '').trim().toLowerCase());
  return rows.slice(1).filter(r => r.some(c => c.trim())).map(r => {
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = (r[idx] || '').trim(); });
    return obj;
  });
}

// =========================================================================
// 5. HIỂN THỊ GIAO DIỆN 5 KHU VỰC (TÙY CHỈNH TOÀN BỘ & FIT MOBILE)
// =========================================================================
function applySiteSettings() {
  const s = SITE_SETTINGS;
  const primary = sanitizeColor(s.themeColor, '#005C9C');
  document.documentElement.style.setProperty('--brand', primary);
  document.documentElement.style.setProperty('--brand-hover', shadeHex(primary, -18));

  document.title = s.siteTitle || DEFAULT_SETTINGS.siteTitle;
  setText('brand-org-parent', s.orgParent);
  setText('brand-site-title', s.siteTitle);
  setText('brand-site-subtitle', s.siteSubtitle);
  setText('brand-logo-badge', s.logoShort || 'NVD');
  setText('footer-title', s.footerText || s.siteTitle);
  setText('footer-contact', s.contactInfo || s.orgParent);

  const noticeEl = document.getElementById('notice-strip');
  if (!state.noticeDismissed && s.noticeEnabled && (s.noticeText || s.noticeTitle)) {
    noticeEl.classList.remove('hidden');
    noticeEl.innerHTML = `
      <div class="container notice-inner">
        <div class="notice-main">
          <span class="notice-pill">${escapeHtml(s.noticeTitle || 'Thông báo')}</span>
          <span>${escapeHtml(s.noticeText)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          <button type="button" onclick="selectTab('baocao')" class="btn btn-sm btn-amber">Xem đợt BC</button>
          <button type="button" onclick="dismissNotice()" class="notice-close-btn" title="Đóng thông báo">&times;</button>
        </div>
      </div>
    `;
  } else {
    noticeEl.classList.add('hidden');
    noticeEl.innerHTML = '';
  }
}

function updateChrome() {
  const bar = document.getElementById('admin-bar');
  const header = document.getElementById('site-header');
  const loginBtn = document.getElementById('footer-login-btn');
  const badge = document.getElementById('admin-source-badge');

  if (state.isAdmin) {
    bar.classList.remove('hidden');
    header.style.top = `${bar.offsetHeight}px`;
    loginBtn.classList.add('hidden');
    const flags = [];
    if (SITE_CONFIG.API_URL) flags.push('Portal API');
    if (SITE_CONFIG.REPORT_APP_URL) flags.push('Hệ thống BC');
    if (state.adminFeatures.ai) flags.push('Gemini AI');
    if (state.adminFeatures.githubSync) flags.push('Sync GitHub');
    badge.textContent = flags.length ? flags.join(' · ') : 'Phiên quản trị';
  } else {
    bar.classList.add('hidden');
    header.style.top = '0px';
    loginBtn.classList.toggle('hidden', !SITE_CONFIG.SHOW_FOOTER_LOGIN);
  }
}

function render() {
  applySiteSettings();
  updateChrome();
  renderTopTabs();
  renderRoleBar();
  renderWorkspace();
}

function renderTopTabs() {
  const bar = document.getElementById('top-tabs-bar');
  const visibleTabs = getVisibleTabs();
  bar.innerHTML = visibleTabs.map(t => {
    const isActive = t.id === state.activeTab;
    const color = sanitizeColor(t.color, '#005C9C');
    const activeStyle = isActive ? `background:${color};border-color:${color};color:#FFF;` : '';
    const iconSvg = ICON_LIBRARY[t.iconKey] || ICON_LIBRARY.book;
    return `
      <button type="button" onclick="selectTab('${escapeHtml(t.id)}')" class="tab-btn ${isActive ? 'is-active' : ''}" style="${activeStyle}">
        ${iconSvg}
        <span>${escapeHtml(t.label)}${t.visible === false ? ' (Ẩn)' : ''}</span>
      </button>
    `;
  }).join('');
}

function dismissNotice() {
  state.noticeDismissed = true;
  applySiteSettings();
}

function renderRoleBar() {
  const bar = document.getElementById('role-filter-bar');
  bar.innerHTML = `
    <div class="role-mobile-wrap">
      <span class="role-label">Đối tượng:</span>
      <select onchange="selectRoleFilter(this.value)" class="role-mobile-select" aria-label="Chọn đối tượng áp dụng">
        ${ROLE_OPTIONS.map(r => `<option value="${r.id}" ${state.roleFilter === r.id ? 'selected' : ''}>${escapeHtml(r.label)}</option>`).join('')}
      </select>
    </div>
    <div class="role-chips-desktop">
      <span class="role-label">Đối tượng:</span>
      ${ROLE_OPTIONS.map(r => `
        <button type="button" onclick="selectRoleFilter('${r.id}')" class="role-chip ${state.roleFilter === r.id ? 'is-active' : ''}">
          ${escapeHtml(r.label)}
        </button>
      `).join('')}
    </div>
  `;
}

function matchesRole(targetCodes = []) {
  if (state.roleFilter === 'all') return true;
  if (!targetCodes || !targetCodes.length) return true;
  return targetCodes.includes(state.roleFilter);
}

function selectRoleFilter(roleId) {
  state.roleFilter = roleId;
  renderRoleBar();
  renderWorkspace();
}

function selectTab(tabId) {
  const visibleTabs = getVisibleTabs();
  const tabObj = visibleTabs.find(t => t.id === tabId) || visibleTabs[0];
  if (!tabObj) return;
  state.activeTab = tabObj.id;
  state.activeTopic = tabObj.topics[0]?.id || '';
  state.focusedPeriodSlug = '';
  state.mobileStage = 'topics';
  state.searchQuery = '';
  const inp = document.getElementById('search-input');
  if (inp) inp.value = '';
  syncBrowserUrl();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function selectTopic(topicId) {
  state.activeTopic = topicId;
  state.mobileStage = 'items';
  syncBrowserUrl();
  renderWorkspace();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function backToTopicsMobile() {
  state.mobileStage = 'topics';
  renderWorkspace();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function onSearchInput(val) {
  state.searchQuery = val;
  renderWorkspace();
}

function toggleItem(itemId) {
  const next = !state.expandedItems[itemId];
  state.expandedItems[itemId] = next;
  const body = document.getElementById(`acc-${itemId}`);
  const chev = document.getElementById(`chev-${itemId}`);
  if (body) body.classList.toggle('is-open', next);
  if (chev) chev.classList.toggle('is-open', next);
}

function toggleShowAll(topicId) {
  state.showAllTopic[topicId] = !state.showAllTopic[topicId];
  renderWorkspace();
}

function getDueBadge(period) {
  if (period.status === 'closed') return { cls: 'badge-due-urgent', text: 'Đã đóng tiếp nhận' };
  if (!period.deadline) return { cls: 'badge-due-ok', text: period.frequency || 'Đang mở' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${period.deadline}T00:00:00`);
  if (Number.isNaN(due.getTime())) return { cls: 'badge-due-ok', text: period.deadline };
  const diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);
  if (/đột xuất|khẩn/i.test(period.frequency)) return { cls: 'badge-due-urgent', text: `Khẩn · Hạn ${formatDateVN(period.deadline)}` };
  if (diffDays < 0) return { cls: 'badge-due-urgent', text: `Quá hạn ${Math.abs(diffDays)} ngày (${formatDateVN(period.deadline)})` };
  if (diffDays === 0) return { cls: 'badge-due-urgent', text: 'Hết hạn hôm nay' };
  if (diffDays <= 7) return { cls: 'badge-due-soon', text: `Còn ${diffDays} ngày (${formatDateVN(period.deadline)})` };
  return { cls: 'badge-due-ok', text: `Hạn ${formatDateVN(period.deadline)} (còn ${diffDays} ngày)` };
}

function resolvePeriodReporterUrl(period) {
  if (period.reporterUrl) return period.reporterUrl;
  if (SITE_CONFIG.REPORT_APP_URL && period.reportSheetId) {
    return `${SITE_CONFIG.REPORT_APP_URL}?isReporter=true&sheetId=${encodeURIComponent(period.reportSheetId)}`;
  }
  return '';
}

function togglePeriodRow(periodId) {
  const next = !state.expandedPeriods[periodId];
  state.expandedPeriods[periodId] = next;
  const body = document.getElementById(`pacc-${periodId}`);
  const btn = document.getElementById(`pbtn-${periodId}`);
  if (body) body.classList.toggle('is-open', next);
  if (btn) btn.textContent = next ? 'Thu gọn ▴' : 'Chi tiết ▾';
}

function toggleReportHubCollapse() {
  state.collapseReportHub = !state.collapseReportHub;
  renderWorkspace();
}

function toggleShowAllPeriods() {
  state.showAllPeriods = !state.showAllPeriods;
  renderWorkspace();
}

function renderReportHub() {
  let periods = REPORT_PERIODS.filter(p => matchesRole(p.targetTypes));
  let isFocusedMode = false;

  if (state.focusedPeriodSlug) {
    const exact = REPORT_PERIODS.find(p =>
      p.slug.toLowerCase() === state.focusedPeriodSlug.toLowerCase() ||
      p.id.toLowerCase() === state.focusedPeriodSlug.toLowerCase()
    );
    if (exact) {
      periods = [exact];
      isFocusedMode = true;
      state.collapseReportHub = false;
      state.expandedPeriods[exact.id] = true;
    }
  } else {
    periods = periods.sort((a, b) => {
      if (a.status === 'closed' && b.status !== 'closed') return 1;
      if (a.status !== 'closed' && b.status === 'closed') return -1;
      return (a.deadline || '9999').localeCompare(b.deadline || '9999');
    });
  }

  const shownPeriods = (isFocusedMode || state.showAllPeriods) ? periods : periods.slice(0, 3);

  return `
    <section class="report-hub ${isFocusedMode ? 'is-focused' : ''}">
      <div class="report-hub-head">
        <div>
          <h2 class="report-hub-title">
            ${isFocusedMode ? `Đợt báo cáo được chia sẻ: ${escapeHtml(periods[0].title)}` : `Đợt báo cáo &amp; Văn bản đôn đốc (${periods.length})`}
          </h2>
          <p class="report-hub-sub">Bấm <strong>Đăng ký Gmail</strong> để nhận biểu mẫu hoặc bấm <strong>Chi tiết ▾</strong> xem công văn đôn đốc &amp; tiến độ.</p>
        </div>
        <div class="report-hub-actions">
          ${isFocusedMode ? `<button type="button" onclick="clearFocusedPeriod()" class="btn btn-sm btn-outline">Xem tất cả</button>` : ''}
          ${!isFocusedMode ? `<button type="button" onclick="toggleReportHubCollapse()" class="btn btn-sm btn-outline">${state.collapseReportHub ? 'Mở danh sách đợt' : 'Thu gọn khối này'}</button>` : ''}
          ${state.isAdmin ? `<button type="button" onclick="openPeriodModal()" class="btn btn-sm btn-amber">+ Ghép đợt</button>` : ''}
          ${state.isAdmin && SITE_CONFIG.REPORT_APP_URL ? `<a href="${escapeHtml(SITE_CONFIG.REPORT_APP_URL)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">Mở Hệ thống BC</a>` : ''}
        </div>
      </div>

      ${state.collapseReportHub ? '' : (shownPeriods.length ? `
        <div class="period-acc-list">
          ${shownPeriods.map(p => {
            const badge = getDueBadge(p);
            const isOpen = !!state.expandedPeriods[p.id];
            const targetLabels = p.targetTypes
              .map(id => ROLE_OPTIONS.find(r => r.id === id)?.label || id)
              .join(', ');
            const reporterHref = resolvePeriodReporterUrl(p);
            const shortUrl = buildShortShareUrl(`/baocao/${p.slug || p.id}`);
            const hasStats = p.stats && (p.stats.registered > 0 || p.stats.completed > 0);
            const dispatchPost = p.linkedPostId ? ITEMS.find(it => it.id === p.linkedPostId) : null;

            return `
              <article class="period-acc-row">
                <div class="period-acc-summary">
                  <div class="period-acc-left">
                    <div class="period-acc-meta">
                      <span class="badge ${badge.cls}">${escapeHtml(badge.text)}</span>
                      <span class="badge badge-tag">${escapeHtml(p.frequency)}</span>
                      ${hasStats ? `<span class="badge badge-due-ok tabular">${p.stats.completed}/${p.stats.registered} đã nộp</span>` : ''}
                    </div>
                    <h3 class="period-acc-title">${escapeHtml(p.title)}</h3>
                  </div>
                  <div class="period-acc-right">
                    ${p.status !== 'closed' && reporterHref
                      ? `<a href="${escapeHtml(reporterHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-emerald">Đăng ký Gmail</a>`
                      : ''}
                    <button id="pbtn-${escapeHtml(p.id)}" type="button" onclick="togglePeriodRow('${escapeHtml(p.id)}')" class="btn btn-sm btn-outline">
                      ${isOpen ? 'Thu gọn ▴' : 'Chi tiết ▾'}
                    </button>
                  </div>
                </div>

                <div id="pacc-${escapeHtml(p.id)}" class="period-acc-body ${isOpen ? 'is-open' : ''}">
                  <div class="period-acc-inner">
                    <div class="period-acc-detail">
                      ${targetLabels ? `<div style="margin-bottom:6px"><strong>Đối tượng:</strong> ${escapeHtml(targetLabels)}</div>` : ''}
                      ${(p.dispatchTitle || p.dispatchCode || p.dispatchUrl || dispatchPost) ? `
                        <div class="period-dispatch">
                          <strong>Văn bản đôn đốc:</strong>
                          ${p.dispatchCode ? `<span class="badge badge-code" style="margin-left:4px">${escapeHtml(p.dispatchCode)}</span>` : ''}
                          <span style="margin-left:4px">${escapeHtml(p.dispatchTitle || dispatchPost?.title || 'Công văn đôn đốc thực hiện báo cáo')}</span>
                          <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
                            ${p.dispatchUrl ? `<a href="${escapeHtml(p.dispatchUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">Xem công văn đôn đốc</a>` : ''}
                            ${dispatchPost ? `<button type="button" onclick="jumpToItem('${escapeHtml(dispatchPost.id)}')" class="btn btn-sm btn-outline">Xem chi tiết văn bản</button>` : ''}
                          </div>
                        </div>
                      ` : ''}
                      ${p.instructions ? `<p class="period-inst">${escapeHtml(p.instructions)}</p>` : ''}
                      ${(hasStats || p.reportSheetId) ? `
                        <div class="period-stats">
                          ${hasStats ? `<span>Tiến độ: <strong>${p.stats.registered}</strong> đã ĐK · <strong style="color:var(--emerald)">${p.stats.completed}</strong> đã nộp bản ký</span>` : ''}
                          ${p.reportSheetId ? `<button type="button" onclick="openUnitStatusModal('${escapeHtml(p.id)}')" class="link-add-btn">Kiểm tra đơn vị đã nộp chưa</button>` : ''}
                        </div>
                      ` : ''}
                      <div class="period-detail-actions">
                        ${p.status !== 'closed' && reporterHref
                          ? `<a href="${escapeHtml(reporterHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-emerald">Đăng ký &amp; Nhận biểu mẫu qua Gmail</a>`
                          : (p.status !== 'closed' ? `<button type="button" onclick="showToast('Đợt này chưa gắn link đăng ký (reporterUrl)')" class="btn btn-sm btn-outline">Chưa gắn link tiếp nhận</button>` : '')}
                        ${p.templateUrl ? `<a href="${escapeHtml(p.templateUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">Tải biểu mẫu</a>` : ''}
                        <button type="button" onclick="copyTextWithToast('${escapeHtml(shortUrl)}', 'Đã sao chép link: ${escapeHtml(shortUrl)}')" class="btn btn-sm btn-outline">🔗 Link ngắn</button>
                        ${state.isAdmin ? `<button type="button" onclick="openPeriodModal('${escapeHtml(p.id)}')" class="btn btn-sm btn-outline">Sửa</button>` : ''}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
        ${!isFocusedMode && periods.length > 3 ? `
          <div class="show-more-wrap">
            <button type="button" onclick="toggleShowAllPeriods()" class="show-more-btn">
              ${state.showAllPeriods ? 'Thu gọn còn 3 đợt ưu tiên' : `Xem thêm ${periods.length - 3} đợt báo cáo khác`}
            </button>
          </div>
        ` : ''}
      ` : `<div class="empty-box" style="padding:14px">Không có đợt báo cáo nào khớp bộ lọc hiện tại.</div>`)}
    </section>
  `;
}

function clearFocusedPeriod() {
  state.focusedPeriodSlug = '';
  syncBrowserUrl();
  renderWorkspace();
}

function renderWorkspace() {
  const root = document.getElementById('app-workspace');

  if (state.loading && !ITEMS.length) {
    root.innerHTML = `<div class="panel-box empty-box"><div class="spinner"></div>Đang tải thông tin...</div>`;
    return;
  }

  if (state.loadError && !ITEMS.length) {
    root.innerHTML = `
      <div class="panel-box empty-box">
        <p style="margin:0 0 12px">${escapeHtml(state.loadError)}</p>
        <button type="button" onclick="loadData(true)" class="btn btn-outline">Thử tải lại</button>
      </div>
    `;
    return;
  }

  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    const matched = ITEMS.filter(i =>
      matchesRole(i.targetCodes) && (
        i.title.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.issuer.toLowerCase().includes(q) ||
        i.legalCitations.toLowerCase().includes(q) ||
        i.summary.toLowerCase().includes(q) ||
        i.detail.toLowerCase().includes(q) ||
        i.target.toLowerCase().includes(q)
      )
    );
    root.innerHTML = `
      <div class="anim-in panel-box">
        <div class="panel-head">
          <div>
            <h2 class="panel-head-title">Kết quả tìm kiếm (${matched.length})</h2>
            <p class="panel-head-sub">Từ khóa: "${escapeHtml(state.searchQuery)}"</p>
          </div>
          <button type="button" onclick="resetSearch()" class="btn btn-sm btn-outline">Xóa tìm kiếm</button>
        </div>
        <div class="card-list">
          ${matched.length ? matched.map(renderItemRow).join('') : `<div class="empty-box">Không tìm thấy nội dung phù hợp.</div>`}
        </div>
      </div>
    `;
    return;
  }

  const visibleTabs = getVisibleTabs();
  const tabObj = visibleTabs.find(t => t.id === state.activeTab) || visibleTabs[0];
  if (!tabObj) {
    root.innerHTML = `<div class="panel-box empty-box">Chưa có danh mục hiển thị.</div>`;
    return;
  }

  const tabColor = sanitizeColor(tabObj.color, '#005C9C');
  const topics = tabObj.topics || [];
  const activeTopicObj = topics.find(tp => tp.id === state.activeTopic) || topics[0] || { id: '', title: tabObj.label, desc: '' };
  const all = ITEMS.filter(x => x.topic === activeTopicObj.id && matchesRole(x.targetCodes));
  const isExpanded = !!state.showAllTopic[activeTopicObj.id];
  const shown = isExpanded ? all : all.slice(0, 8);
  const reportHubHtml = state.activeTab === 'baocao' ? renderReportHub() : '';

  root.innerHTML = `
    <div class="anim-in">
      ${reportHubHtml}
      <div class="workspace-grid">
        <!-- CỘT TRÁI: DANH MỤC CHUYÊN ĐỀ -->
        <aside class="panel-box ${state.mobileStage === 'items' ? 'mobile-hidden' : ''}">
          <div class="panel-head" style="border-top-color:${tabColor}">
            <div>
              <h2 class="panel-head-title">Danh mục · ${escapeHtml(tabObj.label)}</h2>
              <p class="panel-head-sub">Chọn đề mục cần tra cứu</p>
            </div>
            <span class="panel-count tabular">${topics.length} mục</span>
          </div>
          <div class="card-list">
            ${topics.length ? topics.map((tp, idx) => {
              const isSel = tp.id === activeTopicObj.id;
              const count = ITEMS.filter(x => x.topic === tp.id && matchesRole(x.targetCodes)).length;
              return `
                <button type="button" onclick="selectTopic('${escapeHtml(tp.id)}')" class="topic-btn ${isSel ? 'is-active' : ''}" style="${isSel ? `border-left-color:${tabColor};` : ''}">
                  <div class="topic-main">
                    <div class="topic-head">
                      <span class="topic-num tabular" style="${isSel ? `color:${tabColor}` : ''}">${idx < 9 ? '0' + (idx + 1) : idx + 1}</span>
                      <strong class="topic-title" style="${isSel ? `color:${tabColor}` : ''}">${escapeHtml(tp.title)}</strong>
                    </div>
                    ${tp.desc ? `<p class="topic-desc">${escapeHtml(tp.desc)}</p>` : ''}
                  </div>
                  <div class="topic-right">
                    <span class="count-pill tabular">${count}</span>
                    <svg class="chev-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m9 18 6-6-6-6"/></svg>
                  </div>
                </button>
              `;
            }).join('') : `<div class="empty-box">Chưa có danh mục trong tab này.</div>`}
          </div>
        </aside>

        <!-- CỘT PHẢI: NỘI DUNG CHI TIẾT -->
        <section class="${state.mobileStage === 'topics' ? 'mobile-hidden' : ''}" style="min-width:0">
          <div class="mobile-only mobile-back-bar">
            <button type="button" onclick="backToTopicsMobile()" class="back-btn">
              <svg style="width:14px;height:14px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m15 18-6-6 6-6"/></svg>
              <span>Danh mục ${escapeHtml(tabObj.label)}</span>
            </button>
            <span class="back-title">${escapeHtml(activeTopicObj.title)}</span>
          </div>

          <div class="panel-box">
            <div class="panel-head" style="border-top-color:${tabColor}">
              <div>
                <h2 class="panel-head-title" style="font-size:16px">${escapeHtml(activeTopicObj.title)}</h2>
                ${activeTopicObj.desc ? `<p class="panel-head-sub">${escapeHtml(activeTopicObj.desc)}</p>` : ''}
              </div>
              <span class="panel-count tabular">Hiển thị ${shown.length}/${all.length}</span>
            </div>

            <div class="card-list">
              ${shown.length ? shown.map(item => renderItemRow(item, tabObj.id)).join('') : `<div class="empty-box">Chưa có nội dung phù hợp bộ lọc hiện tại.</div>`}
            </div>

            ${all.length > 8 ? `
              <div class="show-more-wrap">
                <button type="button" onclick="toggleShowAll('${escapeHtml(activeTopicObj.id)}')" class="show-more-btn">
                  ${isExpanded ? 'Thu gọn còn 8 nội dung mới nhất' : `Xem thêm ${all.length - 8} nội dung khác`}
                </button>
              </div>
            ` : ''}
          </div>
        </section>
      </div>
    </div>
  `;
}

function resetSearch() {
  state.searchQuery = '';
  const inp = document.getElementById('search-input');
  if (inp) inp.value = '';
  renderWorkspace();
}

function renderItemRow(item, tabIdHint = '') {
  const open = !!state.expandedItems[item.id];
  const ownerTab = tabIdHint || getVisibleTabs().find(t => (t.topics || []).some(tp => tp.id === item.topic))?.id || state.activeTab;
  const shortLink = buildShortShareUrl(`/${ownerTab}/${item.slug || item.id}`);

  const linksHtml = item.links.length ? `
    <div class="links-row">
      ${item.links.map(l => {
        const isDrive = /(drive|docs)\.google\.com/i.test(l.url);
        const ico = isDrive
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;
        return `
          <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="doc-link ${isDrive ? 'is-drive' : ''}">
            ${ico}
            <span>${escapeHtml(l.label)}</span>
            <svg class="ext-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M7 17 17 7M7 7h10v10"/></svg>
          </a>
        `;
      }).join('')}
    </div>
  ` : '';

  const adminHtml = `
    <div class="item-admin-row">
      <button type="button" onclick="copyTextWithToast('${escapeHtml(shortLink)}', 'Đã sao chép link bài đăng')" class="btn btn-sm btn-outline">🔗 Chia sẻ link</button>
      ${state.isAdmin ? `<button type="button" onclick="openPostModal('${escapeHtml(item.id)}')" class="btn btn-sm btn-outline">Sửa</button>` : ''}
      ${state.isAdmin ? `<button type="button" onclick="deletePost('${escapeHtml(item.id)}')" class="btn btn-sm btn-danger-soft">Xóa</button>` : ''}
    </div>
  `;

  return `
    <article class="item-row">
      <button type="button" onclick="toggleItem('${escapeHtml(item.id)}')" class="item-trigger">
        <div class="item-body-head">
          <div class="badge-row">
            ${item.code ? `<span class="badge badge-code">${escapeHtml(item.code)}</span>` : ''}
            ${item.docType ? `<span class="badge badge-tag">${escapeHtml(item.docType)}</span>` : ''}
            ${item.tag ? `<span class="badge badge-tag">${escapeHtml(item.tag)}</span>` : ''}
            ${item.links.length ? `<span class="badge badge-link">${item.links.length} tài liệu</span>` : ''}
            ${(item.issuedDate || item.date) ? `<span class="item-date tabular">${escapeHtml(item.issuedDate || item.date)}</span>` : ''}
          </div>
          <h3 class="item-title">${escapeHtml(item.title)}</h3>
          ${item.summary ? `<p class="item-summary">${escapeHtml(item.summary)}</p>` : ''}
        </div>
        <span id="chev-${escapeHtml(item.id)}" class="item-chev ${open ? 'is-open' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
        </span>
      </button>

      <div id="acc-${escapeHtml(item.id)}" class="acc-body ${open ? 'is-open' : ''}">
        <div class="acc-inner">
          <div class="detail-box">
            ${(item.issuer || item.target || item.date || item.issuedDate) ? `
              <div class="detail-meta">
                ${item.issuer ? `<span><strong>Cơ quan ban hành:</strong> ${escapeHtml(item.issuer)}</span>` : ''}
                ${item.issuedDate ? `<span><strong>Ngày ban hành:</strong> ${escapeHtml(item.issuedDate)}</span>` : ''}
                ${item.date ? `<span><strong>Hiệu lực / Mốc:</strong> <span style="color:var(--brand-hover);font-weight:700">${escapeHtml(item.date)}</span></span>` : ''}
                ${item.target ? `<span><strong>Đối tượng:</strong> ${escapeHtml(item.target)}</span>` : ''}
              </div>
            ` : ''}
            ${item.legalCitations ? `<div class="detail-citations"><strong>Viện dẫn văn bản (NĐ 30):</strong> ${escapeHtml(item.legalCitations)}</div>` : ''}
            ${item.detail ? `<p class="detail-text">${escapeHtml(item.detail)}</p>` : ''}
            ${linksHtml}
            ${adminHtml}
          </div>
        </div>
      </div>
    </article>
  `;
}

// =========================================================================
// 6. TRA CỨU TIẾN ĐỘ ĐƠN VỊ TRONG SHEET THEO DÕI (AN TOÀN, ẨN DỮ LIỆU NHẠY CẢM)
// =========================================================================
function openUnitStatusModal(periodId) {
  const period = REPORT_PERIODS.find(p => p.id === periodId);
  if (!period) return;
  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Kiểm tra tiến độ nộp của đơn vị</h2>
          <p class="modal-sub">${escapeHtml(period.title)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <form onsubmit="handleCheckUnitStatus(event, '${escapeHtml(period.reportSheetId)}')" class="form-stack">
        <div style="display:flex;gap:8px">
          <input id="chk-org-q" type="text" required minlength="3" placeholder="Nhập tên đơn vị (VD: Bệnh viện Đa khoa...)" class="field-input" />
          <button id="chk-org-btn" type="submit" class="btn btn-primary" style="white-space:nowrap">Kiểm tra</button>
        </div>
      </form>
      <div id="chk-org-result" style="margin-top:12px">
        <div class="empty-box" style="padding:18px">Hệ thống chỉ hiển thị Tên đơn vị và Trạng thái nộp (ẩn Gmail, SĐT và tệp đính kèm để bảo mật).</div>
      </div>
    </div>
  `);
}

async function handleCheckUnitStatus(e, reportSheetId) {
  e.preventDefault();
  const q = document.getElementById('chk-org-q').value.trim();
  const box = document.getElementById('chk-org-result');
  const btn = document.getElementById('chk-org-btn');
  if (!SITE_CONFIG.API_URL) {
    showToast('Chưa cấu hình API_URL (Secret GAS_API_URL)');
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Đang tìm...';
  try {
    const data = await callApi({ action: 'checkReportUnitStatus', sheetId: reportSheetId, query: q });
    const rows = data.results || [];
    if (!rows.length) {
      box.innerHTML = `<div class="empty-box" style="padding:16px">Chưa thấy tên đơn vị khớp "${escapeHtml(q)}" đăng ký trong đợt báo cáo này.</div>`;
    } else {
      box.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Đơn vị</th><th>Thời gian ĐK</th><th>Trạng thái</th><th>Thời gian nộp bản ký</th></tr></thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${escapeHtml(r.orgName)}</strong></td>
                  <td>${escapeHtml(r.regTime || '—')}</td>
                  <td><span class="badge ${String(r.status).indexOf('Đã hoàn thành') === 0 ? 'badge-due-ok' : 'badge-due-soon'}">${escapeHtml(r.status)}</span></td>
                  <td>${escapeHtml(r.submitTime || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  } catch (err) {
    showToast(err.message || 'Không kiểm tra được lúc này');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kiểm tra';
  }
}

// =========================================================================
// 7. TRỢ LÝ AI (GEMINI API + FALLBACK OFFLINE)
// =========================================================================
function openAiAssistantModal() {
  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Trợ lý Tra cứu · ${escapeHtml(SITE_SETTINGS.siteTitle)}</h2>
          <p class="modal-sub">Chỉ trả lời dựa trên văn bản, quy trình và tri thức đã đăng tải trên cổng.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <div class="ai-box">
        <div class="field-label" style="margin-bottom:6px">Gợi ý câu hỏi nhanh:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <button type="button" onclick="askPresetQuestion('Quy trình 3 bước đăng ký và nộp bản ký đóng dấu báo cáo?')" class="role-chip">Cách nộp báo cáo 3 bước?</button>
          <button type="button" onclick="askPresetQuestion('Khi nhận công văn thu hồi thuốc phải xử lý trong bao lâu?')" class="role-chip">Quy trình thu hồi thuốc?</button>
          <button type="button" onclick="askPresetQuestion('Hồ sơ công bố và hồ sơ PIF mỹ phẩm cần lưu những gì?')" class="role-chip">Hồ sơ PIF mỹ phẩm?</button>
        </div>
      </div>
      <form onsubmit="handleAskAI(event)" class="form-stack">
        <div style="display:flex;gap:8px">
          <input id="ai-question" type="text" required placeholder="Nhập câu hỏi về quy định hoặc cách thực hiện báo cáo..." class="field-input" />
          <button id="ai-ask-btn" type="submit" class="btn btn-violet" style="white-space:nowrap">Hỏi AI</button>
        </div>
      </form>
      <div id="ai-answer-wrap" style="margin-top:12px"></div>
    </div>
  `);
}

function askPresetQuestion(text) {
  const input = document.getElementById('ai-question');
  if (!input) return;
  input.value = text;
  input.form.requestSubmit();
}

function scoreLocalKnowledge(query) {
  const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  const scoredItems = ITEMS.map(item => {
    const hay = `${item.title} ${item.code} ${item.legalCitations} ${item.summary} ${item.detail} ${item.target}`.toLowerCase();
    const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
    return { type: 'item', score, ref: item };
  }).filter(x => x.score > 0);

  const scoredKb = AI_KNOWLEDGE.map(kb => {
    const hay = `${kb.question} ${kb.answer} ${kb.sourceRef || ''}`.toLowerCase();
    const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1.5 : 0), 0);
    return { type: 'kb', score, ref: kb };
  }).filter(x => x.score > 0);

  return [...scoredKb, ...scoredItems].sort((a, b) => b.score - a.score).slice(0, 6);
}

async function handleAskAI(e) {
  e.preventDefault();
  const q = document.getElementById('ai-question').value.trim();
  const wrap = document.getElementById('ai-answer-wrap');
  const btn = document.getElementById('ai-ask-btn');
  const topMatches = scoreLocalKnowledge(q);

  if (!SITE_CONFIG.API_URL) {
    renderLocalAiFallback(wrap, q, topMatches, 'Chưa cấu hình API_URL — hiển thị kết quả tra cứu trực tiếp từ cổng:');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Đang phân tích...';
  wrap.innerHTML = `<div class="empty-box" style="padding:18px"><div class="spinner"></div>Đang tổng hợp từ văn bản của cổng...</div>`;

  try {
    const contextDocs = topMatches.map(m => m.type === 'kb'
      ? { id: m.ref.id, title: m.ref.question, detail: m.ref.answer, source: m.ref.sourceRef || 'FAQ' }
      : { id: m.ref.id, code: m.ref.code, title: m.ref.title, citations: m.ref.legalCitations, target: m.ref.target, detail: `${m.ref.summary}\n${m.ref.detail}` }
    );
    const data = await callApi({
      action: 'askAI',
      question: q,
      roleFilter: state.roleFilter,
      contextDocs,
      openPeriods: REPORT_PERIODS.filter(p => p.status !== 'closed').map(p => ({ title: p.title, deadline: p.deadline, frequency: p.frequency, dispatchCode: p.dispatchCode }))
    });

    if (data.fallback || !data.answer) {
      renderLocalAiFallback(wrap, q, topMatches, data.notice || 'Gemini API chưa được bật — hiển thị kết quả từ cổng:');
    } else {
      wrap.innerHTML = `
        <div class="ai-answer">${escapeHtml(data.answer)}</div>
        ${renderSourceLinksFromMatches(topMatches)}
      `;
    }
  } catch {
    renderLocalAiFallback(wrap, q, topMatches, 'Không kết nối được dịch vụ AI — hiển thị kết quả tra cứu trực tiếp:');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Hỏi AI';
  }
}

function renderLocalAiFallback(wrap, q, matches, notice) {
  if (!matches.length) {
    wrap.innerHTML = `<div class="ai-answer">${escapeHtml(notice)}\n\nChưa tìm thấy mục khớp với "${escapeHtml(q)}".</div>`;
    return;
  }
  const lines = matches.slice(0, 3).map((m, idx) => m.type === 'kb'
    ? `${idx + 1}. ${m.ref.question}\n   → ${m.ref.answer}`
    : `${idx + 1}. [${m.ref.code || 'Mục'}] ${m.ref.title}\n   → ${m.ref.summary || m.ref.detail.slice(0, 180)}`
  ).join('\n\n');

  wrap.innerHTML = `
    <div style="font-size:11.5px;color:var(--muted);margin-bottom:6px">${escapeHtml(notice)}</div>
    <div class="ai-answer">${escapeHtml(lines)}</div>
    ${renderSourceLinksFromMatches(matches)}
  `;
}

function renderSourceLinksFromMatches(matches) {
  const itemMatches = matches.filter(m => m.type === 'item').slice(0, 3);
  if (!itemMatches.length) return '';
  return `
    <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">
      ${itemMatches.map(m => `<button type="button" onclick="jumpToItem('${escapeHtml(m.ref.id)}')" class="btn btn-sm btn-outline">Xem: ${escapeHtml(m.ref.code || m.ref.title.slice(0, 28))}</button>`).join('')}
    </div>
  `;
}

function jumpToItem(itemId) {
  const item = ITEMS.find(x => x.id === itemId);
  if (!item) return;
  const tabObj = getVisibleTabs().find(t => (t.topics || []).some(tp => tp.id === item.topic));
  if (tabObj) state.activeTab = tabObj.id;
  state.activeTopic = item.topic;
  state.mobileStage = 'items';
  state.expandedItems[item.id] = true;
  closeModal();
  render();
}

// =========================================================================
// 8. QUẢN TRỊ: ĐĂNG NHẬP, CÀI ĐẶT GIAO DIỆN, TAB/DANH MỤC, GEMINI NĐ 30, BÁO CÁO
// =========================================================================
function openModal(html, large = false) {
  const root = document.getElementById('modal-root');
  if (large) html = html.replace('class="anim-in modal-card"', 'class="anim-in modal-card modal-lg"');
  root.innerHTML = html;
  root.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  const root = document.getElementById('modal-root');
  root.classList.add('hidden');
  root.innerHTML = '';
  document.body.style.overflow = '';
}

function openLoginModal() {
  openModal(`
    <div class="anim-in modal-card modal-sm">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Đăng nhập quản trị</h2>
          <p class="modal-sub">Kết nối tới dự án Apps Script <strong>QLD19_Backend</strong>.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <form onsubmit="handleLogin(event)" class="form-stack">
        ${!SITE_CONFIG.API_URL ? `
          <div class="ai-box" style="background:var(--amber-soft);border-color:#FCD34D;color:#92400E;font-size:11.5px;margin-bottom:0">
            <strong><code>config.json</code> trên GitHub chưa có URL</strong> (do chưa có thư mục <code>.github</code> hoặc chưa chạy đồng bộ). Dán URL <code>QLD19_Backend (.../exec)</code> bên dưới để đăng nhập ngay:
          </div>
          <div>
            <label class="field-label" for="login-api-url">URL QLD19_Backend (.../exec) *</label>
            <input id="login-api-url" type="url" required value="${escapeHtml(SITE_CONFIG.API_URL)}" placeholder="https://script.google.com/macros/s/.../exec" class="field-input" />
          </div>
          <div>
            <label class="field-label" for="login-rep-url">URL Hệ thống Báo cáo đang chạy (tùy chọn)</label>
            <input id="login-rep-url" type="url" value="${escapeHtml(SITE_CONFIG.REPORT_APP_URL)}" placeholder="https://script.google.com/macros/s/.../exec" class="field-input" />
          </div>
        ` : `
          <details>
            <summary style="font-size:11px;color:var(--muted);cursor:pointer">Đổi URL QLD19_Backend khác...</summary>
            <div style="margin-top:6px">
              <input id="login-api-url" type="url" value="${escapeHtml(SITE_CONFIG.API_URL)}" class="field-input" />
            </div>
          </details>
        `}
        <div>
          <label class="field-label" for="login-pass">Mật khẩu quản trị *</label>
          <input id="login-pass" type="password" required autofocus placeholder="Nhập mật khẩu..." class="field-input" />
        </div>
        <div class="modal-foot">
          <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
          <button id="login-btn" type="submit" class="btn btn-primary">Đăng nhập</button>
        </div>
      </form>
    </div>
  `);
}

async function handleLogin(e) {
  e.preventDefault();
  const apiInput = document.getElementById('login-api-url');
  const repInput = document.getElementById('login-rep-url');
  if (apiInput && apiInput.value.trim()) {
    const cleanApi = sanitizeUrl(apiInput.value);
    if (!cleanApi) {
      showToast('URL QLD19_Backend không hợp lệ');
      return;
    }
    SITE_CONFIG.API_URL = cleanApi;
    try { localStorage.setItem(OVERRIDE_API_KEY, cleanApi); } catch {}
  }
  if (repInput && repInput.value.trim()) {
    const cleanRep = sanitizeUrl(repInput.value);
    if (cleanRep) {
      SITE_CONFIG.REPORT_APP_URL = cleanRep;
      try { localStorage.setItem(OVERRIDE_REPORT_URL_KEY, cleanRep); } catch {}
    }
  }
  if (!SITE_CONFIG.API_URL) {
    showToast('Vui lòng nhập URL QLD19_Backend (.../exec)');
    return;
  }

  const pass = document.getElementById('login-pass').value;
  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.textContent = 'Đang xác thực...';

  try {
    const data = await callApi({ action: 'verify', password: pass });
    state.isAdmin = true;
    state.adminToken = data.token;
    state.adminFeatures = data.features || state.adminFeatures;
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: data.token,
        features: state.adminFeatures
      }));
    } catch {}
    closeModal();
    render();
    if (state.unsavedPostDraft) {
      const draft = state.unsavedPostDraft;
      state.unsavedPostDraft = null;
      openPostModal(draft.editId || '', draft);
      showToast('Đã đăng nhập lại và khôi phục bài viết đang soạn');
    } else {
      showToast('Đăng nhập quản trị thành công');
    }
  } catch (err) {
    showToast(err.message || 'Sai mật khẩu hoặc lỗi kết nối');
    btn.disabled = false;
    btn.textContent = 'Đăng nhập';
  }
}

function logoutAdmin(silent = false) {
  state.isAdmin = false;
  state.adminToken = '';
  state.adminFeatures = { ai: false, githubSync: false, driveUpload: false, reportFolderRead: false };
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  render();
  if (!silent) showToast('Đã đăng xuất');
}

function openReportAdminLauncher() {
  if (!SITE_CONFIG.REPORT_APP_URL) {
    showToast('Chưa cấu hình Secret/Variable REPORT_APP_URL (link hệ thống báo cáo của bạn)');
    return;
  }
  window.open(SITE_CONFIG.REPORT_APP_URL, '_blank', 'noopener,noreferrer');
}

// ---------- CÀI ĐẶT GIAO DIỆN & TIÊU ĐỀ (TÙY CHỈNH TOÀN BỘ) ----------
function openSiteSettingsModal() {
  const s = SITE_SETTINGS;
  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Cài đặt Tiêu đề &amp; Giao diện Website</h2>
          <p class="modal-sub">Tùy chỉnh toàn bộ tên đơn vị, tiêu đề, màu chủ đạo và thông báo nổi bật.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <form onsubmit="handleSaveSiteSettings(event)" class="form-stack">
        <div class="form-grid-2">
          <div>
            <label class="field-label">Cơ quan chủ quản (dòng nhỏ phía trên)</label>
            <input id="ss-org" type="text" value="${escapeHtml(s.orgParent)}" class="field-input" />
          </div>
          <div>
            <label class="field-label">Chữ viết tắt logo (2–4 ký tự)</label>
            <input id="ss-logo" type="text" maxlength="5" value="${escapeHtml(s.logoShort)}" class="field-input" />
          </div>
        </div>
        <div>
          <label class="field-label">Tiêu đề chính Website *</label>
          <input id="ss-title" type="text" required value="${escapeHtml(s.siteTitle)}" class="field-input" />
        </div>
        <div>
          <label class="field-label">Mô tả ngắn dưới tiêu đề</label>
          <input id="ss-sub" type="text" value="${escapeHtml(s.siteSubtitle)}" class="field-input" />
        </div>
        <div class="form-grid-2">
          <div>
            <label class="field-label">Màu chủ đạo (Hex)</label>
            <input id="ss-color" type="color" value="${escapeHtml(sanitizeColor(s.themeColor, '#005C9C'))}" class="field-input" style="height:38px;padding:3px" />
          </div>
          <div>
            <label class="field-label">Thông tin liên hệ / Chân trang phụ</label>
            <input id="ss-contact" type="text" value="${escapeHtml(s.contactInfo)}" class="field-input" />
          </div>
        </div>
        <div>
          <label class="field-label">Chữ bản quyền chân trang</label>
          <input id="ss-footer" type="text" value="${escapeHtml(s.footerText)}" class="field-input" />
        </div>
        <div class="links-editor-box">
          <label class="check-pill" style="margin-bottom:8px;background:#FFF">
            <input id="ss-notice-on" type="checkbox" ${s.noticeEnabled ? 'checked' : ''} />
            <span>Bật dải thông báo đôn đốc phía trên nội dung</span>
          </label>
          <div class="form-grid-2">
            <div>
              <label class="field-label">Nhãn thông báo</label>
              <input id="ss-notice-title" type="text" value="${escapeHtml(s.noticeTitle)}" class="field-input" style="background:#FFF" />
            </div>
            <div>
              <label class="field-label">Nội dung thông báo</label>
              <input id="ss-notice-text" type="text" value="${escapeHtml(s.noticeText)}" class="field-input" style="background:#FFF" />
            </div>
          </div>
        </div>
        <div class="links-editor-box">
          <div class="links-editor-head">
            <span class="field-label" style="margin:0">Kết nối config.json (Đồng bộ trực tiếp lên GitHub)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" onclick="copyConfigJsonFromAdmin()" class="btn btn-sm btn-outline">📋 Copy config.json</button>
              <button type="button" onclick="syncConfigToGitHubFromAdmin()" class="btn btn-sm btn-emerald">⚡ Đồng bộ config.json lên GitHub</button>
            </div>
          </div>
          <div class="form-grid-2">
            <div>
              <label class="field-label">URL QLD19_Backend (.../exec)</label>
              <input id="ss-api-url" type="url" value="${escapeHtml(SITE_CONFIG.API_URL)}" placeholder="https://script.google.com/macros/s/.../exec" class="field-input" style="background:#FFF" />
            </div>
            <div>
              <label class="field-label">URL Hệ thống Báo cáo đang chạy</label>
              <input id="ss-rep-url" type="url" value="${escapeHtml(SITE_CONFIG.REPORT_APP_URL)}" placeholder="https://script.google.com/macros/s/.../exec" class="field-input" style="background:#FFF" />
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
          <button id="ss-save-btn" type="submit" class="btn btn-primary">Lưu cài đặt</button>
        </div>
      </form>
    </div>
  `);
}

function copyConfigJsonFromAdmin() {
  const apiUrl = sanitizeUrl(document.getElementById('ss-api-url')?.value || SITE_CONFIG.API_URL);
  const reportAppUrl = sanitizeUrl(document.getElementById('ss-rep-url')?.value || SITE_CONFIG.REPORT_APP_URL);
  const txt = JSON.stringify({ apiUrl, reportAppUrl }, null, 2);
  copyTextWithToast(txt, 'Đã copy nội dung config.json — dán vào GitHub để lưu');
}

async function syncConfigToGitHubFromAdmin() {
  const apiUrl = sanitizeUrl(document.getElementById('ss-api-url')?.value || SITE_CONFIG.API_URL);
  const reportAppUrl = sanitizeUrl(document.getElementById('ss-rep-url')?.value || SITE_CONFIG.REPORT_APP_URL);
  if (apiUrl) {
    SITE_CONFIG.API_URL = apiUrl;
    try { localStorage.setItem(OVERRIDE_API_KEY, apiUrl); } catch {}
  }
  if (reportAppUrl) {
    SITE_CONFIG.REPORT_APP_URL = reportAppUrl;
    try { localStorage.setItem(OVERRIDE_REPORT_URL_KEY, reportAppUrl); } catch {}
  }
  try {
    const data = await callApi({
      action: 'syncConfigGitHub',
      token: state.adminToken,
      apiUrl: SITE_CONFIG.API_URL,
      reportAppUrl: SITE_CONFIG.REPORT_APP_URL
    });
    if (data.githubSynced) {
      showToast('Đã đẩy config.json lên GitHub! Mọi thiết bị sẽ tự nhận kết nối.');
    } else {
      alert(data.githubError || 'Chưa đẩy được lên GitHub. Hãy kiểm tra GITHUB_TOKEN trong QLD19_Backend hoặc bấm "Copy config.json" để dán trực tiếp lên GitHub.');
    }
  } catch (err) {
    showToast(err.message || 'Lỗi đồng bộ config.json');
  }
}

async function handleSaveSiteSettings(e) {
  e.preventDefault();
  const nextSettings = {
    orgParent: document.getElementById('ss-org').value.trim(),
    logoShort: document.getElementById('ss-logo').value.trim() || 'NVD',
    siteTitle: document.getElementById('ss-title').value.trim(),
    siteSubtitle: document.getElementById('ss-sub').value.trim(),
    themeColor: sanitizeColor(document.getElementById('ss-color').value, '#005C9C'),
    contactInfo: document.getElementById('ss-contact').value.trim(),
    footerText: document.getElementById('ss-footer').value.trim(),
    noticeEnabled: document.getElementById('ss-notice-on').checked,
    noticeTitle: document.getElementById('ss-notice-title').value.trim(),
    noticeText: document.getElementById('ss-notice-text').value.trim()
  };
  const btn = document.getElementById('ss-save-btn');
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try {
    await callApi({ action: 'saveSiteSettings', token: state.adminToken, siteSettings: nextSettings });
    SITE_SETTINGS = nextSettings;
    saveLocalDataCache(true);
    closeModal();
    render();
    showToast('Đã cập nhật giao diện & đồng bộ Drive/GitHub');
  } catch (err) {
    showToast(err.message || 'Không lưu được cài đặt');
    btn.disabled = false;
    btn.textContent = 'Lưu cài đặt';
  }
}

// ---------- QUẢN LÝ TAB & DANH MỤC (THÊM, BỚT, SẮP XẾP ĐỘNG) ----------
let draftTabs = [];

function openStructureManagerModal() {
  draftTabs = structuredCloneSafe(TABS).sort((a, b) => (a.order || 99) - (b.order || 99));
  renderStructureModalBody();
}

function renderStructureModalBody() {
  openModal(`
    <div class="anim-in modal-card modal-lg">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Quản lý Tab &amp; Danh mục (Sơ đồ cổng thông tin)</h2>
          <p class="modal-sub">Thêm, sửa, ẩn/hiện, sắp xếp Tab và Danh mục. Khi lưu sẽ tự cập nhật sơ đồ vào Google Sheet &amp; .xlsx trên Drive.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <span style="font-size:12px;color:var(--muted)">Hiện có ${draftTabs.length} Tab chính</span>
        <button type="button" onclick="addDraftTab()" class="btn btn-sm btn-primary">+ Thêm Tab mới</button>
      </div>
      <div id="struct-tabs-wrap" style="max-height:420px;overflow-y:auto;padding-right:4px">
        ${draftTabs.map((t, ti) => `
          <div class="struct-tab-card">
            <div class="form-grid-3" style="align-items:end">
              <div>
                <label class="field-label">Tên Tab * (Mã: ${escapeHtml(t.id)})</label>
                <input type="text" value="${escapeHtml(t.label)}" onchange="draftTabs[${ti}].label=this.value.trim()" class="field-input" style="background:#FFF" />
              </div>
              <div style="display:flex;gap:6px">
                <div style="flex:1">
                  <label class="field-label">Icon</label>
                  <select onchange="draftTabs[${ti}].iconKey=this.value" class="field-select" style="background:#FFF">
                    ${ICON_OPTIONS.map(ic => `<option value="${ic.key}" ${t.iconKey === ic.key ? 'selected' : ''}>${ic.label}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="field-label">Màu</label>
                  <input type="color" value="${escapeHtml(sanitizeColor(t.color, '#005C9C'))}" onchange="draftTabs[${ti}].color=this.value" class="field-input" style="width:46px;height:36px;padding:2px;background:#FFF" />
                </div>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
                <label class="check-pill" style="background:#FFF">
                  <input type="checkbox" ${t.visible !== false ? 'checked' : ''} onchange="draftTabs[${ti}].visible=this.checked" />
                  <span>Hiện</span>
                </label>
                <button type="button" onclick="moveDraftTab(${ti}, -1)" class="btn btn-sm btn-outline" title="Lên">↑</button>
                <button type="button" onclick="moveDraftTab(${ti}, 1)" class="btn btn-sm btn-outline" title="Xuống">↓</button>
                <button type="button" onclick="removeDraftTab(${ti})" class="btn btn-sm btn-danger-soft">Xóa Tab</button>
              </div>
            </div>
            <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border)">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="field-label" style="margin:0">Danh mục trong "${escapeHtml(t.label)}" (${t.topics.length})</span>
                <button type="button" onclick="addDraftTopic(${ti})" class="link-add-btn">+ Thêm danh mục</button>
              </div>
              ${t.topics.map((tp, pi) => {
                const usedCount = ITEMS.filter(x => x.topic === tp.id).length;
                return `
                  <div class="struct-topic-row">
                    <input type="text" value="${escapeHtml(tp.title)}" placeholder="Tên danh mục *" onchange="draftTabs[${ti}].topics[${pi}].title=this.value.trim()" class="field-input" />
                    <input type="text" value="${escapeHtml(tp.desc)}" placeholder="Mô tả ngắn..." onchange="draftTabs[${ti}].topics[${pi}].desc=this.value.trim()" class="field-input" />
                    <div style="display:flex;gap:4px;align-items:center">
                      <span class="count-pill" title="Số bài hiện có">${usedCount} bài</span>
                      <button type="button" onclick="moveDraftTopic(${ti}, ${pi}, -1)" class="btn btn-sm btn-outline">↑</button>
                      <button type="button" onclick="moveDraftTopic(${ti}, ${pi}, 1)" class="btn btn-sm btn-outline">↓</button>
                      <button type="button" onclick="removeDraftTopic(${ti}, ${pi})" class="btn btn-sm btn-danger-soft">&times;</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
      <div class="modal-foot">
        <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
        <button id="struct-save-btn" type="button" onclick="saveDraftStructure()" class="btn btn-primary">Lưu sơ đồ Tab &amp; Danh mục</button>
      </div>
    </div>
  `, true);
}

function addDraftTab() {
  const name = prompt('Nhập tên Tab mới (VD: Thanh tra / Dược liệu):');
  if (!name || !name.trim()) return;
  const id = slugifyId(name) || `tab_${Date.now()}`;
  draftTabs.push({
    id: draftTabs.some(t => t.id === id) ? `${id}_${Date.now().toString().slice(-3)}` : id,
    label: name.trim(),
    color: '#005C9C',
    iconKey: 'book',
    order: draftTabs.length + 1,
    visible: true,
    topics: [{ id: `dm_${Date.now()}`, title: 'Nội dung chung', desc: '' }]
  });
  renderStructureModalBody();
}

function moveDraftTab(idx, delta) {
  const next = idx + delta;
  if (next < 0 || next >= draftTabs.length) return;
  [draftTabs[idx], draftTabs[next]] = [draftTabs[next], draftTabs[idx]];
  renderStructureModalBody();
}

function removeDraftTab(idx) {
  const tab = draftTabs[idx];
  const topicIds = new Set((tab.topics || []).map(tp => tp.id));
  const used = ITEMS.filter(x => topicIds.has(x.topic)).length;
  if (used > 0) {
    showToast(`Tab "${tab.label}" đang có ${used} bài đăng. Hãy xóa/chuyển bài trước hoặc bỏ chọn "Hiện" để ẩn.`);
    return;
  }
  if (!confirm(`Xóa Tab "${tab.label}"?`)) return;
  draftTabs.splice(idx, 1);
  renderStructureModalBody();
}

function addDraftTopic(tabIdx) {
  const title = prompt('Nhập tên Danh mục mới:');
  if (!title || !title.trim()) return;
  const baseId = slugifyId(title) || `tp_${Date.now()}`;
  const existingIds = new Set(draftTabs.flatMap(t => t.topics.map(tp => tp.id)));
  const id = existingIds.has(baseId) ? `${baseId}_${Date.now().toString().slice(-3)}` : baseId;
  draftTabs[tabIdx].topics.push({ id, title: title.trim(), desc: '' });
  renderStructureModalBody();
}

function moveDraftTopic(tabIdx, topicIdx, delta) {
  const arr = draftTabs[tabIdx].topics;
  const next = topicIdx + delta;
  if (next < 0 || next >= arr.length) return;
  [arr[topicIdx], arr[next]] = [arr[next], arr[topicIdx]];
  renderStructureModalBody();
}

function removeDraftTopic(tabIdx, topicIdx) {
  const tp = draftTabs[tabIdx].topics[topicIdx];
  const used = ITEMS.filter(x => x.topic === tp.id).length;
  if (used > 0) {
    showToast(`Danh mục "${tp.title}" đang có ${used} bài viết. Hãy chuyển bài sang danh mục khác trước khi xóa.`);
    return;
  }
  draftTabs[tabIdx].topics.splice(topicIdx, 1);
  renderStructureModalBody();
}

async function saveDraftStructure() {
  draftTabs.forEach((t, i) => { t.order = i + 1; });
  const btn = document.getElementById('struct-save-btn');
  btn.disabled = true;
  btn.textContent = 'Đang lưu & cập nhật sơ đồ...';
  try {
    await callApi({ action: 'saveStructure', token: state.adminToken, tabs: draftTabs });
    TABS = normalizeTabs(draftTabs);
    saveLocalDataCache(true);
    closeModal();
    render();
    showToast('Đã lưu Tab/Danh mục & đồng bộ Sơ đồ Drive');
  } catch (err) {
    showToast(err.message || 'Không lưu được cấu trúc Tab');
    btn.disabled = false;
    btn.textContent = 'Lưu sơ đồ Tab & Danh mục';
  }
}

// ---------- ĐĂNG BÀI + GEMINI TRÍCH XUẤT CHUẨN NĐ 30/2020/NĐ-CP ----------
function openPostModal(editId = '', draftOverride = null) {
  const existing = draftOverride || (editId ? ITEMS.find(x => x.id === editId) : null);
  const visibleTabs = getVisibleTabs();
  const initTabId = existing
    ? (existing.tabId || visibleTabs.find(t => (t.topics || []).some(tp => tp.id === existing.topic))?.id || state.activeTab)
    : state.activeTab;
  const initTopicId = existing ? existing.topic : state.activeTopic;
  const initLinks = existing && existing.links.length ? existing.links : [{ label: '', url: '' }];
  const initTargets = existing ? (existing.targetCodes || []) : [];
  state.lastAiReportReq = null;

  openModal(`
    <div class="anim-in modal-card modal-lg">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">${existing ? 'Cập nhật bài đăng' : 'Đăng văn bản / thông tin mới'}</h2>
          <p class="modal-sub">Gửi Link hoặc Văn bản gốc hoặc PDF công văn để Gemini trích xuất chuẩn thể thức &amp; viện dẫn NĐ 30/2020/NĐ-CP.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>

      <div class="ai-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <span class="field-label" style="margin:0;color:#5B21B6">✨ Gemini AI · Trích xuất văn bản theo Nghị định 30/2020/NĐ-CP</span>
          <button type="button" id="ai-extract-btn" onclick="handleAiExtractPost()" class="btn btn-sm btn-violet">Phân tích &amp; điền tự động</button>
        </div>
        <div class="form-grid-2" style="margin-bottom:8px">
          <div>
            <input id="ai-source-url" type="url" placeholder="Dán Link văn bản (Google Drive / Docs / PDF / Website)..." class="field-input" style="background:#FFF" />
          </div>
          <div>
            <input id="ai-source-file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" class="field-input" style="background:#FFF;padding:5px 8px" title="Hoặc tải PDF/Ảnh để Gemini đọc" />
          </div>
        </div>
        <textarea id="ai-raw-text" rows="2" placeholder="Hoặc dán toàn văn / trích yếu văn bản gốc vào đây..." class="field-textarea" style="background:#FFF"></textarea>
        <div id="ai-report-hint" class="hidden" style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:12px"></div>
      </div>

      <form onsubmit="handleSavePost(event, '${escapeHtml(editId)}')" class="form-stack">
        <div class="form-grid-2">
          <div>
            <label class="field-label">Tab chính</label>
            <select id="pf-tab" onchange="updatePostTopicOptions()" class="field-select">
              ${visibleTabs.map(t => `<option value="${escapeHtml(t.id)}" ${t.id === initTabId ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">Danh mục *</label>
            <select id="pf-topic" required class="field-select"></select>
          </div>
        </div>

        <div>
          <label class="field-label">Trích yếu / Tiêu đề văn bản *</label>
          <input id="pf-title" type="text" required value="${escapeHtml(existing?.title || '')}" placeholder="Về việc..." class="field-input" />
        </div>

        <div class="form-grid-3">
          <div>
            <label class="field-label">Loại văn bản (NĐ 30)</label>
            <input id="pf-doc-type" type="text" value="${escapeHtml(existing?.docType || '')}" placeholder="VD: Thông tư / Công văn / QĐ" class="field-input" />
          </div>
          <div>
            <label class="field-label">Số, ký hiệu (NĐ 30)</label>
            <input id="pf-code" type="text" value="${escapeHtml(existing?.code || '')}" placeholder="VD: 123/SYT-NVD" class="field-input" />
          </div>
          <div>
            <label class="field-label">Cơ quan ban hành</label>
            <input id="pf-issuer" type="text" value="${escapeHtml(existing?.issuer || '')}" placeholder="VD: Sở Y tế Thái Nguyên" class="field-input" />
          </div>
        </div>

        <div class="form-grid-3">
          <div>
            <label class="field-label">Ngày ban hành</label>
            <input id="pf-issued-date" type="text" value="${escapeHtml(existing?.issuedDate || '')}" placeholder="dd/mm/yyyy" class="field-input" />
          </div>
          <div>
            <label class="field-label">Hiệu lực / Mốc hạn</label>
            <input id="pf-date" type="text" value="${escapeHtml(existing?.date || '')}" placeholder="VD: Từ 15/01/2027" class="field-input" />
          </div>
          <div>
            <label class="field-label">Nhãn ngắn &amp; Slug URL</label>
            <div style="display:flex;gap:6px">
              <input id="pf-tag" type="text" value="${escapeHtml(existing?.tag || '')}" placeholder="Nhãn" class="field-input" style="width:45%" />
              <input id="pf-slug" type="text" value="${escapeHtml(existing?.slug || '')}" placeholder="slug-ngan" class="field-input" style="width:55%" />
            </div>
          </div>
        </div>

        <div>
          <label class="field-label">Viện dẫn văn bản / Căn cứ pháp lý (theo NĐ 30)</label>
          <textarea id="pf-citations" rows="2" placeholder="Căn cứ Luật Dược...; Nghị định...; Thông tư..." class="field-textarea">${escapeHtml(existing?.legalCitations || '')}</textarea>
        </div>

        <div>
          <label class="field-label">Đối tượng áp dụng / Nơi nhận</label>
          <input id="pf-target" type="text" value="${escapeHtml(existing?.target || '')}" placeholder="VD: Nhà thuốc, CSKBCB, Cơ sở mỹ phẩm" class="field-input" />
        </div>

        <div>
          <label class="field-label">Gắn nhóm lọc đối tượng</label>
          <div class="checkbox-grid">
            ${ROLE_OPTIONS.filter(r => r.id !== 'all').map(r => `
              <label class="check-pill">
                <input type="checkbox" name="pf-tc" value="${r.id}" ${initTargets.includes(r.id) ? 'checked' : ''} />
                <span>${escapeHtml(r.label)}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <div>
          <label class="field-label">Tóm tắt ngắn</label>
          <textarea id="pf-summary" rows="2" class="field-textarea">${escapeHtml(existing?.summary || '')}</textarea>
        </div>

        <div>
          <label class="field-label">Nội dung trọng tâm / Yêu cầu thực hiện</label>
          <textarea id="pf-detail" rows="3" class="field-textarea">${escapeHtml(existing?.detail || '')}</textarea>
        </div>

        <div class="links-editor-box">
          <div class="links-editor-head">
            <span class="field-label" style="margin:0">Link tài liệu (Google Drive / Website)</span>
            <div style="display:flex;gap:10px;align-items:center">
              <label class="link-add-btn" style="cursor:pointer">
                📎 Tải file lên Drive
                <input type="file" id="pf-upload-doc" class="hidden" onchange="handleUploadPublicDoc(this)" />
              </label>
              <button type="button" onclick="addLinkRow()" class="link-add-btn">+ Thêm link</button>
            </div>
          </div>
          <div id="pf-links-wrap"></div>
        </div>

        <div class="modal-foot">
          <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
          <button id="pf-save-btn" type="submit" class="btn btn-primary">${existing ? 'Lưu cập nhật' : 'Đăng bài'}</button>
        </div>
      </form>
    </div>
  `, true);

  updatePostTopicOptions(initTopicId);
  initLinks.forEach(l => addLinkRow(l.label, l.url));
}

function updatePostTopicOptions(selectedTopicId = '') {
  const tabId = document.getElementById('pf-tab').value;
  const tabObj = getVisibleTabs().find(t => t.id === tabId) || getVisibleTabs()[0];
  document.getElementById('pf-topic').innerHTML = (tabObj?.topics || []).map(tp =>
    `<option value="${escapeHtml(tp.id)}" ${tp.id === selectedTopicId ? 'selected' : ''}>${escapeHtml(tp.title)}</option>`
  ).join('');
}

function addLinkRow(label = '', url = '') {
  const wrap = document.getElementById('pf-links-wrap');
  const div = document.createElement('div');
  div.className = 'link-row';
  div.innerHTML = `
    <input type="text" data-lf="label" value="${escapeHtml(label)}" placeholder="Tên nút (VD: PDF Công văn)" class="field-input" style="background:#FFF" />
    <input type="url" data-lf="url" value="${escapeHtml(url)}" placeholder="https://..." class="field-input" style="background:#FFF" />
    <button type="button" onclick="this.parentElement.remove()" class="link-del-btn" title="Xóa dòng">&times;</button>
  `;
  wrap.appendChild(div);
}

async function handleAiExtractPost() {
  const sourceUrl = document.getElementById('ai-source-url').value.trim();
  const rawText = document.getElementById('ai-raw-text').value.trim();
  const fileInput = document.getElementById('ai-source-file');
  const file = fileInput?.files?.[0] || null;

  if (!sourceUrl && !rawText && !file) {
    showToast('Hãy dán Link, dán Văn bản gốc hoặc chọn file PDF/Ảnh trước');
    return;
  }

  const btn = document.getElementById('ai-extract-btn');
  btn.disabled = true;
  btn.textContent = 'Đang đọc & trích xuất...';

  try {
    let fileBase64 = '';
    let fileMime = '';
    let fileName = '';
    if (file) {
      if (file.size > SITE_CONFIG.MAX_UPLOAD_MB * 1024 * 1024) {
        throw new Error(`Tệp vượt quá ${SITE_CONFIG.MAX_UPLOAD_MB} MB`);
      }
      fileBase64 = await readFileAsBase64(file);
      fileMime = file.type || 'application/pdf';
      fileName = file.name;
    }

    const availableTopics = getVisibleTabs().flatMap(t =>
      (t.topics || []).map(tp => ({ tabId: t.id, topicId: tp.id, tabLabel: t.label, topicTitle: tp.title }))
    );

    const data = await callApi({
      action: 'aiExtractPost',
      token: state.adminToken,
      sourceUrl,
      rawText,
      fileBase64,
      fileMime,
      fileName,
      availableTopics
    });

    const ex = data.extracted || {};
    if (ex.tabId && getVisibleTabs().some(t => t.id === ex.tabId)) {
      document.getElementById('pf-tab').value = ex.tabId;
      updatePostTopicOptions(ex.topicId || '');
    }
    if (ex.title) document.getElementById('pf-title').value = ex.title;
    if (ex.docType) document.getElementById('pf-doc-type').value = ex.docType;
    if (ex.code) document.getElementById('pf-code').value = ex.code;
    if (ex.issuer) document.getElementById('pf-issuer').value = ex.issuer;
    if (ex.issuedDate) document.getElementById('pf-issued-date').value = ex.issuedDate;
    if (ex.effectiveDate || ex.date) document.getElementById('pf-date').value = ex.effectiveDate || ex.date;
    if (ex.tag) document.getElementById('pf-tag').value = ex.tag;
    if (ex.legalCitations) document.getElementById('pf-citations').value = ex.legalCitations;
    if (ex.target) document.getElementById('pf-target').value = ex.target;
    if (ex.summary) document.getElementById('pf-summary').value = ex.summary;
    if (ex.detail) document.getElementById('pf-detail').value = ex.detail;
    if (ex.slug || ex.title) document.getElementById('pf-slug').value = slugifySlug(ex.slug || ex.code || ex.title);
    if (Array.isArray(ex.targetCodes)) {
      document.querySelectorAll('input[name="pf-tc"]').forEach(cb => {
        cb.checked = ex.targetCodes.includes(cb.value);
      });
    }
    if (sourceUrl) {
      const firstUrlInput = document.querySelector('#pf-links-wrap [data-lf="url"]');
      if (firstUrlInput && !firstUrlInput.value) {
        firstUrlInput.value = sourceUrl;
        const firstLbl = document.querySelector('#pf-links-wrap [data-lf="label"]');
        if (firstLbl && !firstLbl.value) firstLbl.value = ex.code ? `Văn bản ${ex.code}` : 'Văn bản gốc';
      }
    }

    const hintBox = document.getElementById('ai-report-hint');
    if (ex.reportRequirement && ex.reportRequirement.hasRequirement) {
      state.lastAiReportReq = ex.reportRequirement;
      hintBox.classList.remove('hidden');
      hintBox.innerHTML = `
        <strong>Phát hiện yêu cầu báo cáo trong văn bản:</strong>
        Tần suất: ${escapeHtml(ex.reportRequirement.frequency || 'Theo đợt')} ·
        Hạn nộp: ${escapeHtml(ex.reportRequirement.deadline || 'Chưa rõ')}
        <div style="margin-top:4px">${escapeHtml(ex.reportRequirement.instructions || '')}</div>
        <div style="margin-top:4px;font-style:italic">Sau khi bấm Lưu bài đăng, bạn có thể nhấn "+ Đợt báo cáo" để ghép nhanh thông tin này.</div>
      `;
    } else {
      state.lastAiReportReq = null;
      hintBox.classList.add('hidden');
    }

    showToast('AI đã trích xuất chuẩn NĐ 30, vui lòng rà soát trước khi lưu');
  } catch (err) {
    showToast(err.message || 'Không trích xuất được văn bản');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Phân tích & điền tự động';
  }
}

async function handleUploadPublicDoc(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > SITE_CONFIG.MAX_UPLOAD_MB * 1024 * 1024) {
    showToast(`File vượt quá ${SITE_CONFIG.MAX_UPLOAD_MB} MB`);
    input.value = '';
    return;
  }
  showToast('Đang tải tài liệu lên Google Drive...');
  try {
    const base64Data = await readFileAsBase64(file);
    const data = await callApi({
      action: 'uploadPublicDoc',
      token: state.adminToken,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileBase64: base64Data
    });
    const cleanBase = file.name.replace(/\.[^.]+$/, '');
    addLinkRow(cleanBase, data.url);
    const titleInput = document.getElementById('pf-title');
    if (titleInput && !titleInput.value.trim()) {
      titleInput.value = cleanBase.replace(/[_-]+/g, ' ').trim();
    }
    showToast('Đã tải lên Drive & gắn link vào bài');
  } catch (err) {
    showToast(err.message || 'Lỗi tải tài liệu lên Drive');
  } finally {
    input.value = '';
  }
}

async function handleSavePost(e, editId) {
  e.preventDefault();
  const links = [];
  for (const row of document.querySelectorAll('#pf-links-wrap .link-row')) {
    const label = row.querySelector('[data-lf="label"]').value.trim();
    const rawUrl = row.querySelector('[data-lf="url"]').value.trim();
    if (!rawUrl) continue;
    const cleanUrl = sanitizeUrl(rawUrl);
    if (!cleanUrl) {
      showToast('Link tài liệu phải hợp lệ (https://, http:// hoặc ./docs/...)');
      return;
    }
    links.push({ label: label || 'Mở tài liệu', url: cleanUrl });
  }

  const titleVal = document.getElementById('pf-title').value.trim();
  const topicVal = document.getElementById('pf-topic').value;
  if (!titleVal || !topicVal) {
    showToast('Vui lòng nhập Tiêu đề và chọn Danh mục');
    return;
  }
  const rawSlug = document.getElementById('pf-slug').value.trim();
  const targetCodes = Array.from(document.querySelectorAll('input[name="pf-tc"]:checked')).map(cb => cb.value);

  const item = {
    id: editId || `p_${Date.now()}`,
    slug: slugifySlug(rawSlug || titleVal),
    topic: topicVal,
    docType: document.getElementById('pf-doc-type').value.trim(),
    code: document.getElementById('pf-code').value.trim(),
    issuer: document.getElementById('pf-issuer').value.trim(),
    issuedDate: document.getElementById('pf-issued-date').value.trim(),
    date: document.getElementById('pf-date').value.trim(),
    tag: document.getElementById('pf-tag').value.trim(),
    title: titleVal,
    legalCitations: document.getElementById('pf-citations').value.trim(),
    target: document.getElementById('pf-target').value.trim(),
    targetCodes,
    summary: document.getElementById('pf-summary').value.trim(),
    detail: document.getElementById('pf-detail').value.trim(),
    links
  };

  const btn = document.getElementById('pf-save-btn');
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try {
    const data = await callApi({ action: 'upsert', token: state.adminToken, item });
    const idx = ITEMS.findIndex(x => x.id === item.id);
    if (idx >= 0) ITEMS[idx] = item;
    else ITEMS.unshift(item);
    saveLocalDataCache(true);

    state.activeTab = document.getElementById('pf-tab').value;
    state.activeTopic = item.topic;
    state.expandedItems[item.id] = true;
    closeModal();
    render();
    if (data.githubSynced) {
      showToast('Đã lưu & đồng bộ data.json lên GitHub');
    } else if (data.githubError) {
      showToast(`Đã lưu lên Google Sheets (GitHub chưa đồng bộ: ${data.githubError})`);
    } else {
      showToast('Đã lưu bài đăng lên Google Sheets');
    }
  } catch (err) {
    showToast(err.message || 'Không thể lưu bài đăng');
    btn.disabled = false;
    btn.textContent = editId ? 'Lưu cập nhật' : 'Đăng bài';
  }
}

async function deletePost(itemId) {
  if (!confirm('Xóa bài đăng này khỏi hệ thống?')) return;
  try {
    await callApi({ action: 'delete', token: state.adminToken, id: itemId });
    ITEMS = ITEMS.filter(x => x.id !== itemId);
    saveLocalDataCache(true);
    render();
    showToast('Đã xóa bài đăng');
  } catch (err) {
    showToast(err.message || 'Không thể xóa bài đăng');
  }
}

// ---------- QUẢN LÝ ĐỢT BÁO CÁO & QUÉT TỰ ĐỘNG TỪ HỆ THỐNG ĐÃ TRIỂN KHAI ----------
function openPeriodModal(editId = '') {
  const existing = editId ? REPORT_PERIODS.find(p => p.id === editId) : null;
  const initTypes = existing ? existing.targetTypes : ['nha_thuoc'];
  const postOptions = `<option value="">-- Không liên kết bài viết --</option>` +
    ITEMS.map(it => `<option value="${escapeHtml(it.id)}" ${existing?.linkedPostId === it.id ? 'selected' : ''}>${escapeHtml(it.code ? `[${it.code}] ` : '')}${escapeHtml(it.title.slice(0, 75))}</option>`).join('');

  openModal(`
    <div class="anim-in modal-card modal-lg">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">${existing ? 'Cập nhật đợt báo cáo & văn bản đôn đốc' : 'Thêm / Ghép đợt báo cáo lên Website'}</h2>
          <p class="modal-sub">Tự động quét các đợt đã tạo trên hệ thống báo cáo của bạn (Google Drive) hoặc nhập thủ công.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>

      <div class="ai-box" style="background:var(--amber-soft);border-color:#FCD34D">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span class="field-label" style="margin:0;color:#92400E">Kết nối tự động với Hệ thống Báo cáo đã triển khai (cùng tài khoản Google Drive)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" id="discover-btn" onclick="handleDiscoverReportCycles()" class="btn btn-sm btn-amber">🔍 Quét các đợt từ Drive</button>
            <button type="button" onclick="handleRefreshAllStats()" class="btn btn-sm btn-outline">🔄 Cập nhật tiến độ</button>
          </div>
        </div>
        <div id="discover-list" style="margin-top:8px"></div>
      </div>

      <form onsubmit="handleSavePeriod(event, '${escapeHtml(editId)}')" class="form-stack">
        <div class="form-grid-2">
          <div>
            <label class="field-label">Tên đợt báo cáo *</label>
            <input id="pr-title" type="text" required value="${escapeHtml(existing?.title || '')}" placeholder="VD: Báo cáo Mỹ phẩm năm 2026" class="field-input" />
          </div>
          <div>
            <label class="field-label">Đường dẫn ngắn (Slug: /baocao/...) *</label>
            <input id="pr-slug" type="text" required value="${escapeHtml(existing?.slug || '')}" placeholder="VD: myphamnam2026" class="field-input" />
          </div>
        </div>

        <div class="form-grid-3">
          <div>
            <label class="field-label">Tần suất</label>
            <input id="pr-freq" type="text" value="${escapeHtml(existing?.frequency || 'Hằng năm')}" placeholder="Tháng / Quý / Năm / Đột xuất" class="field-input" />
          </div>
          <div>
            <label class="field-label">Hạn nộp (YYYY-MM-DD)</label>
            <input id="pr-deadline" type="date" value="${escapeHtml(existing?.deadline || '')}" class="field-input" />
          </div>
          <div>
            <label class="field-label">Trạng thái</label>
            <select id="pr-status" class="field-select">
              <option value="open" ${existing?.status !== 'closed' ? 'selected' : ''}>Đang mở</option>
              <option value="closed" ${existing?.status === 'closed' ? 'selected' : ''}>Đã đóng</option>
            </select>
          </div>
        </div>

        <div>
          <label class="field-label">Đối tượng thực hiện</label>
          <div class="checkbox-grid">
            ${ROLE_OPTIONS.filter(r => r.id !== 'all' && r.id !== 'qlnn').map(r => `
              <label class="check-pill">
                <input type="checkbox" name="pr-tt" value="${r.id}" ${initTypes.includes(r.id) ? 'checked' : ''} />
                <span>${escapeHtml(r.label)}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="links-editor-box">
          <div class="field-label" style="margin-bottom:8px">Văn bản đôn đốc thực hiện đợt báo cáo</div>
          <div class="form-grid-3">
            <div>
              <label class="field-label">Số hiệu công văn đôn đốc</label>
              <input id="pr-disp-code" type="text" value="${escapeHtml(existing?.dispatchCode || '')}" placeholder="VD: 120/SYT-NVD" class="field-input" style="background:#FFF" />
            </div>
            <div>
              <label class="field-label">Trích yếu công văn đôn đốc</label>
              <input id="pr-disp-title" type="text" value="${escapeHtml(existing?.dispatchTitle || '')}" placeholder="V/v đôn đốc báo cáo..." class="field-input" style="background:#FFF" />
            </div>
            <div>
              <label class="field-label">Liên kết bài văn bản đã đăng</label>
              <select id="pr-linked-post" class="field-select" style="background:#FFF">${postOptions}</select>
            </div>
          </div>
          <div style="margin-top:8px">
            <label class="field-label">Link xem/tải Công văn đôn đốc (Drive / PDF)</label>
            <input id="pr-disp-url" type="url" value="${escapeHtml(existing?.dispatchUrl || '')}" placeholder="https://drive.google.com/..." class="field-input" style="background:#FFF" />
          </div>
        </div>

        <div class="form-grid-2">
          <div>
            <label class="field-label">ID Sheet "Theo dõi tiến độ" (Hệ thống BC)</label>
            <input id="pr-sheet-id" type="text" value="${escapeHtml(existing?.reportSheetId || '')}" placeholder="Tự điền khi quét Drive..." class="field-input" />
          </div>
          <div>
            <label class="field-label">Link đăng ký đợt (?isReporter=true&amp;sheetId=...)</label>
            <input id="pr-reporter-url" type="url" value="${escapeHtml(existing?.reporterUrl || '')}" placeholder="https://script.google.com/macros/s/.../exec?isReporter=true&sheetId=..." class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">Hướng dẫn thực hiện (hiển thị trên thẻ)</label>
          <textarea id="pr-inst" rows="3" class="field-textarea">${escapeHtml(existing?.instructions || '')}</textarea>
        </div>

        <div class="modal-foot">
          ${existing ? `<button type="button" onclick="deletePeriod('${escapeHtml(existing.id)}')" class="btn btn-danger-soft" style="margin-right:auto">Xóa đợt này</button>` : ''}
          <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
          <button id="pr-save-btn" type="submit" class="btn btn-amber">${existing ? 'Lưu cập nhật' : 'Lưu đợt báo cáo'}</button>
        </div>
      </form>
    </div>
  `, true);
}

let discoveredCyclesCache = [];

async function handleDiscoverReportCycles() {
  const listEl = document.getElementById('discover-list');
  const btn = document.getElementById('discover-btn');
  btn.disabled = true;
  btn.textContent = 'Đang quét Drive...';
  listEl.innerHTML = `<div style="font-size:12px;color:var(--muted)">Đang đọc các thư mục đợt báo cáo trong REPORT_PARENT_FOLDER_ID...</div>`;

  try {
    const data = await callApi({ action: 'discoverReportCycles', token: state.adminToken });
    discoveredCyclesCache = data.cycles || [];
    if (!discoveredCyclesCache.length) {
      listEl.innerHTML = `<div style="font-size:12px;color:var(--muted)">Chưa tìm thấy bảng "Theo dõi tiến độ" nào trong thư mục gốc.</div>`;
      return;
    }
    listEl.innerHTML = `
      <div class="table-wrap" style="max-height:180px;overflow-y:auto;background:#FFF">
        <table class="data-table">
          <thead><tr><th>Tên đợt báo cáo (từ Drive)</th><th>Trạng thái</th><th>Tiến độ</th><th></th></tr></thead>
          <tbody>
            ${discoveredCyclesCache.map((c, idx) => `
              <tr>
                <td><strong>${escapeHtml(c.reportName)}</strong><br><small style="color:var(--muted)">${escapeHtml(c.folderName)}</small></td>
                <td><span class="badge ${c.isLocked ? 'badge-due-urgent' : 'badge-due-ok'}">${c.isLocked ? 'ĐÃ KHÓA' : 'Đang mở'}</span></td>
                <td class="tabular">${c.registered} ĐK / ${c.completed} xong</td>
                <td><button type="button" onclick="pickDiscoveredCycle(${idx})" class="btn btn-sm btn-primary">Chọn ghép</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    listEl.innerHTML = `<div style="font-size:12px;color:var(--danger)">${escapeHtml(err.message || 'Không quét được thư mục báo cáo')}</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = '🔍 Quét các đợt từ Drive';
  }
}

function pickDiscoveredCycle(idx) {
  const c = discoveredCyclesCache[idx];
  if (!c) return;
  document.getElementById('pr-title').value = c.reportName || '';
  if (!document.getElementById('pr-slug').value.trim()) {
    document.getElementById('pr-slug').value = slugifySlug(c.reportName).replace(/-/g, '').slice(0, 24);
  }
  document.getElementById('pr-status').value = c.isLocked ? 'closed' : 'open';
  document.getElementById('pr-sheet-id').value = c.sheetId || '';
  document.getElementById('pr-reporter-url').value = c.reporterUrl || '';
  if (c.requestDocUrl && !document.getElementById('pr-disp-url').value.trim()) {
    document.getElementById('pr-disp-url').value = c.requestDocUrl;
  }
  if (c.instructions && !document.getElementById('pr-inst').value.trim()) {
    document.getElementById('pr-inst').value = c.instructions;
  }
  showToast('Đã điền thông tin từ đợt báo cáo trên Drive');
}

async function handleRefreshAllStats() {
  try {
    const data = await callApi({ action: 'refreshReportStats', token: state.adminToken });
    if (Array.isArray(data.reportPeriods)) {
      REPORT_PERIODS = normalizePeriods(data.reportPeriods);
      saveLocalDataCache();
      render();
    }
    showToast('Đã cập nhật số liệu tiến độ mới nhất từ Drive');
  } catch (err) {
    showToast(err.message || 'Không cập nhật được tiến độ');
  }
}

async function handleSavePeriod(e, editId) {
  e.preventDefault();
  const targetTypes = Array.from(document.querySelectorAll('input[name="pr-tt"]:checked')).map(cb => cb.value);
  const title = document.getElementById('pr-title').value.trim();
  const slug = slugifySlug(document.getElementById('pr-slug').value.trim() || title).replace(/-/g, '');
  const existing = editId ? REPORT_PERIODS.find(p => p.id === editId) : null;

  const period = {
    id: editId || `bc_${Date.now()}`,
    slug: slug || `dot${Date.now()}`,
    title,
    frequency: document.getElementById('pr-freq').value.trim() || 'Định kỳ',
    deadline: document.getElementById('pr-deadline').value,
    status: document.getElementById('pr-status').value,
    targetTypes,
    dispatchCode: document.getElementById('pr-disp-code').value.trim(),
    dispatchTitle: document.getElementById('pr-disp-title').value.trim(),
    dispatchUrl: sanitizeUrl(document.getElementById('pr-disp-url').value),
    linkedPostId: document.getElementById('pr-linked-post').value,
    reportSheetId: document.getElementById('pr-sheet-id').value.trim(),
    reporterUrl: sanitizeUrl(document.getElementById('pr-reporter-url').value),
    instructions: document.getElementById('pr-inst').value.trim(),
    stats: existing?.stats || { registered: 0, completed: 0 }
  };

  const btn = document.getElementById('pr-save-btn');
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try {
    await callApi({ action: 'upsertPeriod', token: state.adminToken, period });
    const idx = REPORT_PERIODS.findIndex(p => p.id === period.id);
    if (idx >= 0) REPORT_PERIODS[idx] = period;
    else REPORT_PERIODS.unshift(period);
    saveLocalDataCache(true);
    state.activeTab = 'baocao';
    closeModal();
    render();
    showToast(`Đã lưu đợt báo cáo · Link ngắn: /baocao/${period.slug}`);
  } catch (err) {
    showToast(err.message || 'Không lưu được đợt báo cáo');
    btn.disabled = false;
    btn.textContent = editId ? 'Lưu cập nhật' : 'Lưu đợt báo cáo';
  }
}

async function deletePeriod(periodId) {
  if (!confirm('Xóa đợt báo cáo này khỏi trang web (không xóa dữ liệu trên Drive)?')) return;
  try {
    await callApi({ action: 'deletePeriod', token: state.adminToken, id: periodId });
    REPORT_PERIODS = REPORT_PERIODS.filter(p => p.id !== periodId);
    saveLocalDataCache(true);
    closeModal();
    render();
    showToast('Đã xóa đợt báo cáo khỏi trang');
  } catch (err) {
    showToast(err.message || 'Lỗi xóa đợt báo cáo');
  }
}

// ---------- LƯU TRỮ SƠ ĐỒ LÊN GOOGLE SHEET & XLSX TRÊN DRIVE ----------
async function triggerArchiveDiagram() {
  if (!SITE_CONFIG.API_URL) {
    showToast('Chưa cấu hình API_URL');
    return;
  }
  showToast('Đang tổng hợp sơ đồ & xuất bản .xlsx lên Drive...');
  try {
    const data = await callApi({ action: 'archiveDiagram', token: state.adminToken });
    openModal(`
      <div class="anim-in modal-card modal-sm">
        <div class="modal-head">
          <div>
            <h2 class="modal-title">Đã lưu trữ sơ đồ lên Google Drive</h2>
            <p class="modal-sub">Tạo bản sao .xlsx theo ngày giờ thành công.</p>
          </div>
          <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
        </div>
        <div class="form-stack">
          ${data.sheetUrl ? `<a href="${escapeHtml(data.sheetUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Mở Google Sheet sơ đồ</a>` : ''}
          ${data.xlsxUrl ? `<a href="${escapeHtml(data.xlsxUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-emerald">Mở tệp .xlsx (${escapeHtml(data.xlsxName || '')})</a>` : ''}
          ${data.folderUrl ? `<a href="${escapeHtml(data.folderUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Mở thư mục lưu trữ trên Drive</a>` : ''}
        </div>
      </div>
    `);
  } catch (err) {
    showToast(err.message || 'Lỗi lưu sơ đồ lên Drive');
  }
}

function exportDataJsonFile() {
  const payload = {
    version: '3.0',
    updatedAt: new Date().toISOString(),
    siteSettings: SITE_SETTINGS,
    tabs: TABS,
    items: ITEMS,
    reportPeriods: REPORT_PERIODS,
    aiKnowledge: AI_KNOWLEDGE
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'data.json';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Đã xuất tệp data.json');
}

// =========================================================================
// 9. TIỆN ÍCH CHUNG
// =========================================================================
async function callApi(payload) {
  if (!SITE_CONFIG.API_URL) throw new Error('Chưa cấu hình API_URL');
  const res = await fetch(SITE_CONFIG.API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!data.ok) {
    if (data.errorCode === 'UNAUTHORIZED') {
      if (payload && payload.action === 'upsert' && payload.item) {
        state.unsavedPostDraft = {
          ...payload.item,
          editId: document.getElementById('pf-save-btn')?.textContent === 'Lưu cập nhật' ? payload.item.id : '',
          tabId: document.getElementById('pf-tab')?.value || ''
        };
      }
      logoutAdmin(true);
      openLoginModal();
    }
    throw new Error(data.error || 'Yêu cầu thất bại');
  }
  return data;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Không đọc được tệp đã chọn'));
    reader.readAsDataURL(file);
  });
}

function copyTextWithToast(text, msg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => prompt('Sao chép đường dẫn:', text));
  } else {
    prompt('Sao chép đường dẫn:', text);
  }
}

function formatDateVN(isoDate) {
  const parts = String(isoDate || '').split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
}

function sanitizeUrl(url) {
  const s = String(url || '').trim();
  if (/^https?:\/\/.+/i.test(s)) return s;
  if (/^\.?\/docs\/[^\s<>"'`]+$/i.test(s)) return s;
  return '';
}

function sanitizeColor(hex, fallback = '#005C9C') {
  const s = String(hex || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

function shadeHex(hex, percent) {
  const num = parseInt(hex.slice(1), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000FF) + amt));
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
}

function slugifyId(str) {
  return String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
}

function slugifySlug(str) {
  return String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

function structuredCloneSafe(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val || '';
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function showToast(msg) {
  const box = document.getElementById('toast-box');
  const el = document.createElement('div');
  el.className = 'toast anim-in';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

// =========================================================================
// 10. KHỞI TẠO ỨNG DỤNG
// =========================================================================
document.addEventListener('DOMContentLoaded', async () => {
  captureIncomingRoute();
  await loadRuntimeConfig();

  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (saved && saved.token && SITE_CONFIG.API_URL) {
      state.isAdmin = true;
      state.adminToken = saved.token;
      state.adminFeatures = saved.features || state.adminFeatures;
    }
  } catch {}

  render();
  await loadData(false);

  const params = new URLSearchParams(window.location.search);
  if (params.get('admin') === '1' && !state.isAdmin) {
    openLoginModal();
  }

  window.addEventListener('hashchange', () => {
    state.pendingRoute = window.location.hash;
    applyIncomingRoute();
    render();
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('search-input')?.focus();
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      if (!state.isAdmin) openLoginModal();
    }
    if (e.key === 'Escape') closeModal();
  });
});
