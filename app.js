// =========================================================================
// 1. CẤU HÌNH NỀN TẢNG (TỰ ĐỌC TỪ 1 FILE config.json DUY NHẤT)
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

const CACHE_KEY = 'web_portal_cache_v1';
const SESSION_KEY = 'web_portal_session_v1';
const OVERRIDE_API_KEY = 'web_portal_ep_v1';
const SPA_ROUTE_KEY = 'app_spa_route';
const LEGACY_STORAGE_KEYS = [
  'portal_qld_tn_cache_v5',
  'portal_qld_tn_cache_v6',
  'portal_qld_tn_admin_v5',
  'portal_qld_tn_override_api_v1',
  'portal_qld_tn_override_rep_v1'
];

const EP_XOR_KEY = [0x5A, 0x3F, 0x71, 0x2C];
const EP_GAS_PREFIX = 'https://script.google.com/macros/s/';
const EP_GAS_SUFFIX = '/exec';

function encodeEndpointKey(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (u.startsWith('ep1_')) return u;
  const compact = (u.startsWith(EP_GAS_PREFIX) && u.endsWith(EP_GAS_SUFFIX))
    ? 'g:' + u.slice(EP_GAS_PREFIX.length, u.length - EP_GAS_SUFFIX.length)
    : 'u:' + u;
  const raw = new TextEncoder().encode(compact);
  let bin = '';
  for (let i = 0; i < raw.length; i++) {
    bin += String.fromCharCode(raw[i] ^ EP_XOR_KEY[i % EP_XOR_KEY.length]);
  }
  return 'ep1_' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeEndpointKey(token) {
  const t = String(token || '').trim();
  if (!t.startsWith('ep1_')) return '';
  try {
    let b64 = t.slice(4).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i) ^ EP_XOR_KEY[i % EP_XOR_KEY.length];
    }
    const decoded = new TextDecoder().decode(bytes);
    if (decoded.startsWith('g:')) return sanitizeUrl(EP_GAS_PREFIX + decoded.slice(2) + EP_GAS_SUFFIX);
    if (decoded.startsWith('u:')) return sanitizeUrl(decoded.slice(2));
  } catch {}
  return '';
}

// =========================================================================
// 2. THƯ VIỆN ICON & CẤU HÌNH MẶC ĐỊNH TRUNG TÍNH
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
  { key: 'pill', label: 'Biểu tượng chuyên mục' },
  { key: 'sparkle', label: 'Biểu tượng nổi bật' },
  { key: 'chart', label: 'Báo cáo' },
  { key: 'book', label: 'Văn bản' },
  { key: 'shield', label: 'Thanh tra / Quản lý' },
  { key: 'clipboard', label: 'Hồ sơ / Thủ tục' },
  { key: 'building', label: 'Cơ sở / Đơn vị' },
  { key: 'bell', label: 'Thông báo' }
];

const DEFAULT_SETTINGS = {
  orgParent: 'SỞ Y TẾ TỈNH THÁI NGUYÊN',
  siteTitle: 'Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên',
  siteSubtitle: 'Cổng thông tin điều hành chuyên môn và điều phối báo cáo trực tuyến',
  logoShort: 'NVD',
  themeColor: '#005C9C',
  contactInfo: '',
  noticeEnabled: false,
  noticeTitle: '',
  noticeText: '',
  footerText: 'Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên'
};

const DEFAULT_TABS = [];

// =========================================================================
// 3. TRẠNG THÁI ỨNG DỤNG & ĐỊNH TUYẾN LINK NGẮN (/baocao/slug)
// =========================================================================
let SITE_SETTINGS = { ...DEFAULT_SETTINGS };
let TABS = [];
let ITEMS = [];
let REPORT_PERIODS = [];
let AI_KNOWLEDGE = [];

const state = {
  activeTab: '',
  activeTopic: '',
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
  periodAdminMap: {},
  adminFeatures: { ai: false, aiKeyCount: 0, driveUpload: false, reportFolderRead: false },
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
      route = sessionStorage.getItem(SPA_ROUTE_KEY) || '';
      sessionStorage.removeItem(SPA_ROUTE_KEY);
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

  // Khớp Tab theo cả đường dẫn tạo từ tên mới (slug) lẫn id cũ
  const tabObj = visibleTabs.find(t =>
    slugifySlug(t.label) === first || t.id.toLowerCase() === first
  );
  if (tabObj) {
    state.activeTab = tabObj.id;
    if (second) {
      const topicObj = (tabObj.topics || []).find(tp =>
        slugifySlug(tp.title) === second || tp.id.toLowerCase() === second
      );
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
          ensureItemVisibleInTopic(itemMatch);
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
    ensureItemVisibleInTopic(directItem);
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
    const tabObj = getVisibleTabs().find(t => t.id === state.activeTab);
    const topicObj = tabObj ? (tabObj.topics || []).find(tp => tp.id === state.activeTopic) : null;
    const tabSlug = tabObj ? slugifySlug(tabObj.label) : state.activeTab;
    const topicSlug = topicObj ? slugifySlug(topicObj.title) : state.activeTopic;
    const nextHash = `#${tabSlug}${topicSlug ? '/' + topicSlug : ''}`;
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
function hasBackendEndpoint() {
  return Boolean(SITE_CONFIG.API_URL);
}

async function loadRuntimeConfig() {
  let localOverrideUrl = '';
  try {
    const ovRaw = localStorage.getItem(OVERRIDE_API_KEY) || '';
    if (ovRaw) {
      localOverrideUrl = ovRaw.startsWith('ep1_') ? decodeEndpointKey(ovRaw) : sanitizeUrl(ovRaw);
    }
  } catch {}

  if (window.location.protocol === 'file:') {
    if (localOverrideUrl) SITE_CONFIG.API_URL = localOverrideUrl;
    return;
  }

  try {
    const boot = window.__PORTAL_BOOT__;
    const cfg = (boot && boot.configPromise)
      ? await boot.configPromise
      : await fetch(SITE_CONFIG.CONFIG_URL, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null));
    if (cfg && typeof cfg.apiUrl === 'string' && cfg.apiUrl.trim()) {
      SITE_CONFIG.API_URL = sanitizeUrl(cfg.apiUrl);
    } else if (cfg && typeof cfg.endpointKey === 'string' && cfg.endpointKey.trim()) {
      const decoded = decodeEndpointKey(cfg.endpointKey);
      if (decoded) SITE_CONFIG.API_URL = decoded;
    }
    if (cfg && typeof cfg.reportAppUrl === 'string' && cfg.reportAppUrl.trim() && !SITE_CONFIG.REPORT_APP_URL) {
      SITE_CONFIG.REPORT_APP_URL = sanitizeUrl(cfg.reportAppUrl);
    }
  } catch {}

  if (!SITE_CONFIG.API_URL && localOverrideUrl) {
    SITE_CONFIG.API_URL = localOverrideUrl;
  }
}

async function loadData(forceFresh = false) {
  let cachedObj = null;
  try {
    cachedObj = JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {}

  const hadLocalCache = Boolean(!forceFresh && cachedObj && Array.isArray(cachedObj.tabs) && cachedObj.tabs.length);
  if (hadLocalCache) {
    applyPayloadToMemory(cachedObj);
    state.loading = false;
    applyIncomingRoute();
    render();
  } else if (forceFresh) {
    state.loading = true;
    renderWorkspace();
  } else {
    // Tải song song bản snapshot data.json (nếu Admin đã xuất lên web) để hiện tức thì trước khi GAS phản hồi
    const boot = window.__PORTAL_BOOT__;
    const staticPromise = (boot && boot.staticDataPromise)
      ? boot.staticDataPromise
      : fetch(SITE_CONFIG.DATA_URL, { cache: 'no-store' });
    if (boot) boot.staticDataPromise = null;
    Promise.resolve(staticPromise)
      .then(r => (r && r.ok ? r.json() : null))
      .then(snap => {
        if (snap && Array.isArray(snap.tabs) && snap.tabs.length && !TABS.length) {
          applyPayloadToMemory(snap);
          state.loading = false;
          applyIncomingRoute();
          render();
        }
      })
      .catch(() => {});
  }

  if (window.location.protocol === 'file:' && !SITE_CONFIG.DATA_URL.startsWith('http')) {
    state.loading = false;
    if (!TABS.length && !ITEMS.length) {
      state.loadError = 'Trình duyệt chặn đọc file cục bộ (file://). Hãy nháy đúp file CHAY_WEB_NOI_BO.bat trong thư mục dự án để mở web nội bộ (http://localhost:8000).';
    }
    render();
    return;
  }

  // Nếu chưa cấu hình API_URL -> đọc thuần file data.json
  if (!hasBackendEndpoint()) {
    try {
      const res = await fetch(SITE_CONFIG.DATA_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const trimmed = text.trim();
      let payload = {};
      if (trimmed.startsWith('{')) payload = JSON.parse(trimmed);
      else if (trimmed.startsWith('[')) payload = { items: JSON.parse(trimmed) };
      else payload = { items: parseCSVToItems(text) };

      applyPayloadToMemory(payload);
      state.loadError = '';
      state.loading = false;
      saveLocalDataCache(false);
      applyIncomingRoute();
      render();
      if (forceFresh) showToast(`Đã tải ${ITEMS.length} nội dung & ${REPORT_PERIODS.length} đợt báo cáo từ data.json`);
    } catch (err) {
      state.loading = false;
      if (!TABS.length && !ITEMS.length) {
        state.loadError = 'Không thể tải dữ liệu từ file data.json và chưa cấu hình kết nối máy chủ.';
      }
      render();
      if (forceFresh) showToast('Không thể tải dữ liệu từ data.json');
    }
    return;
  }

  const dataEndpoint = `${SITE_CONFIG.API_URL}?action=data`;

  try {
    let preFetch = null;
    const boot = window.__PORTAL_BOOT__;
    if (!forceFresh && boot && boot.dataPromise && boot.apiUrl === SITE_CONFIG.API_URL) {
      preFetch = boot.dataPromise;
      boot.dataPromise = null;
    }
    const res = preFetch ? await preFetch : await fetch(dataEndpoint, { cache: 'no-store' });
    const payload = await res.json().catch(() => null);
    if (!res.ok) throw new Error((payload && payload.error) || `HTTP ${res.status}`);
    if (!payload || payload.error) {
      throw new Error((payload && payload.error) || 'Máy chủ dữ liệu trả dữ liệu không hợp lệ');
    }

    applyPayloadToMemory(payload);
    state.loadError = '';
    state.loading = false;
    saveLocalDataCache(false);
    applyIncomingRoute();
    render();
    if (forceFresh) showToast(`Đã đồng bộ ${ITEMS.length} nội dung & ${REPORT_PERIODS.length} đợt báo cáo`);
  } catch (err) {
    if (!TABS.length && !ITEMS.length) {
      state.loadError = `Không kết nối được Máy chủ dữ liệu (${err.message || 'Lỗi mạng'}).`;
    }
    state.loading = false;
    render();
    if (forceFresh) showToast('Không thể kết nối Máy chủ dữ liệu');
  }
}

function applyPayloadToMemory(payload) {
  SITE_SETTINGS = { ...DEFAULT_SETTINGS, ...(payload.siteSettings || payload.meta || {}) };
  if (Array.isArray(payload.tabs) && payload.tabs.length) {
    TABS = normalizeTabs(payload.tabs);
  }
  ITEMS = sortItemsByPriority(normalizeItems(payload.items || []));
  REPORT_PERIODS = normalizePeriods(payload.reportPeriods || []).map(p => {
    const adm = state.periodAdminMap && state.periodAdminMap[p.id];
    return {
      ...p,
      hasTrackingSheet: Boolean(p.hasTrackingSheet || p.reportSheetId || (adm && adm.reportSheetId)),
      reportSheetId: (adm && adm.reportSheetId) || p.reportSheetId || '',
      reporterUrl: p.reporterUrl || (adm && adm.reporterUrl) || ''
    };
  });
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

function orderTopicsByTree(rawTopics) {
  const list = (rawTopics || []).map(tp => ({
    id: slugifyId(tp && tp.id),
    title: String((tp && tp.title) || '').trim(),
    desc: String((tp && tp.desc) || '').trim(),
    parentId: tp && tp.parentId ? slugifyId(tp.parentId) : ''
  })).filter(tp => tp.id && tp.title);

  const rootIds = new Set(list.filter(tp => !tp.parentId).map(tp => tp.id));
  list.forEach(tp => {
    if (tp.parentId && (!rootIds.has(tp.parentId) || tp.parentId === tp.id)) {
      tp.parentId = '';
    }
  });

  const childrenMap = {};
  const roots = [];
  list.forEach(tp => {
    if (tp.parentId) {
      if (!childrenMap[tp.parentId]) childrenMap[tp.parentId] = [];
      childrenMap[tp.parentId].push(tp);
    } else {
      roots.push(tp);
    }
  });

  const ordered = [];
  roots.forEach(r => {
    ordered.push(r);
    (childrenMap[r.id] || []).forEach(c => ordered.push(c));
  });
  return ordered;
}

function normalizeTabs(rawTabs) {
  return (rawTabs || []).filter(t => t && t.id && t.label).map((t, idx) => ({
    id: slugifyId(t.id),
    label: String(t.label).trim(),
    color: sanitizeColor(t.color, '#005C9C'),
    iconKey: ICON_LIBRARY[t.iconKey] ? t.iconKey : 'book',
    order: Number(t.order) || (idx + 1),
    visible: t.visible !== false,
    topics: Array.isArray(t.topics) ? orderTopicsByTree(t.topics) : []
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
    createdAt: String(x.createdAt || x.postedAt || x.publishedAt || x.postDate || x.createdDate || '').trim(),
    updatedAt: String(x.updatedAt || x.modifiedAt || '').trim(),
    tag: String(x.tag || '').trim(),
    title: String(x.title || '').trim(),
    legalCitations: String(x.legalCitations || '').trim(),
    summary: String(x.summary || '').trim(),
    target: String(x.target || '').trim(),
    targetCodes: [],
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
    hasTrackingSheet: Boolean(p.hasTrackingSheet || p.reportSheetId),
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
  const orgEl = document.getElementById('brand-org-parent');
  if (orgEl) {
    orgEl.textContent = s.orgParent || '';
    orgEl.classList.toggle('hidden', !String(s.orgParent || '').trim());
  }
  setText('brand-site-title', s.siteTitle || DEFAULT_SETTINGS.siteTitle);
  const subEl = document.getElementById('brand-site-subtitle');
  if (subEl) {
    subEl.textContent = s.siteSubtitle || '';
    subEl.classList.toggle('hidden', !String(s.siteSubtitle || '').trim());
  }
  const logoEl = document.getElementById('brand-logo-badge');
  if (logoEl) {
    const logoText = String(s.logoShort || '').trim();
    logoEl.textContent = logoText;
    logoEl.classList.toggle('hidden', !logoText);
  }
  const extraFooterEl = document.getElementById('footer-title');
  if (extraFooterEl) {
    const ft = String(s.footerText || '').trim();
    const showFt = Boolean(ft && ft !== (s.siteTitle || DEFAULT_SETTINGS.siteTitle));
    extraFooterEl.textContent = showFt ? ft : '';
    extraFooterEl.classList.toggle('hidden', !showFt);
  }
  const contactEl = document.getElementById('footer-contact');
  if (contactEl) {
    contactEl.textContent = s.contactInfo || '';
    contactEl.classList.toggle('hidden', !String(s.contactInfo || '').trim());
  }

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
          <button type="button" onclick="selectTab('baocao')" class="btn btn-sm btn-amber">Xem đợt báo cáo</button>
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
    if (hasBackendEndpoint()) flags.push('Máy chủ dữ liệu');
    if (SITE_CONFIG.REPORT_APP_URL) flags.push('Hệ thống báo cáo');
    if (state.adminFeatures.ai) {
      flags.push(state.adminFeatures.aiKeyCount > 1 ? `Gemini AI (${state.adminFeatures.aiKeyCount} key)` : 'Gemini AI');
    }
    if (state.adminFeatures.driveUpload) flags.push('Drive');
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

function matchesRole() {
  return true;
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
  if (!shownPeriods.length && !state.isAdmin && !isFocusedMode) return '';

  const showAdminBar = isFocusedMode || state.isAdmin;

  return `
    <section class="report-hub ${isFocusedMode ? 'is-focused' : ''}">
      ${showAdminBar ? `
        <div class="report-hub-head" style="padding:8px 14px">
          <div>
            ${isFocusedMode ? `<h2 class="report-hub-title">${escapeHtml(periods[0].title)}</h2>` : ''}
          </div>
          <div class="report-hub-actions">
            ${isFocusedMode ? `<button type="button" onclick="clearFocusedPeriod()" class="btn btn-sm btn-outline">Xem tất cả</button>` : ''}
            ${state.isAdmin ? `<button type="button" onclick="openPeriodModal()" class="btn btn-sm btn-amber">+ Ghép đợt</button>` : ''}
            ${state.isAdmin && SITE_CONFIG.REPORT_APP_URL ? `<a href="${escapeHtml(SITE_CONFIG.REPORT_APP_URL)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">Mở Hệ thống báo cáo</a>` : ''}
          </div>
        </div>
      ` : ''}

      ${(shownPeriods.length ? `
        <div class="period-acc-list">
          ${shownPeriods.map(p => {
            const badge = getDueBadge(p);
            const isOpen = !!state.expandedPeriods[p.id];
            const reporterHref = resolvePeriodReporterUrl(p);
            const shortUrl = buildShortShareUrl(`/baocao/${p.slug || p.id}`);
            const hasStats = p.stats && (p.stats.registered > 0 || p.stats.completed > 0);
            const hasTrack = Boolean(p.hasTrackingSheet || p.reportSheetId);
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
                      ${(hasStats || hasTrack) ? `
                        <div class="period-stats">
                          ${hasStats ? `<span>Tiến độ: <strong>${p.stats.registered}</strong> đã đăng ký · <strong style="color:var(--emerald)">${p.stats.completed}</strong> đã nộp bản ký</span>` : ''}
                          ${hasTrack ? `<button type="button" onclick="openUnitStatusModal('${escapeHtml(p.id)}')" class="link-add-btn">Kiểm tra đơn vị đã nộp chưa</button>` : ''}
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
      ` : `<div class="empty-box" style="padding:14px">Chưa có đợt báo cáo.</div>`)}
    </section>
  `;
}

const NON_DOCUMENT_TYPES_RE = /^(tin\s*t[ứu]c|b[àa]i\s*vi[ếe]t|b[ảa]n\s*tin|s[ựụ]\s*ki[ệe]n|bi[ểe]u\s*m[ẫa]u|s[ổo]\s*tay|t[àa]i\s*li[ệe]u\s*tham\s*kh[ảa]o|h[ỏo]i\s*[đd][áa]p|faq|kh[áa]c)$/i;
const NON_DOCUMENT_CODES_RE = /^(bi[ểe]u\s*m[ẫa]u|s[ổo]\s*tay|tham\s*kh[ảa]o|tin\s*t[ứu]c|b[àa]i\s*vi[ếe]t|h[ướu]ng\s*d[ẫa]n|m[ẫa]u|faq)$/i;
const NON_POST_DATE_PREFIX_RE = /^(t[ừu]|hi[ệe]u\s*l[ựụ]c|[áa]p\s*d[ụu]ng|[đd][ếe]n|h[ạa]n|tr[ướu][ớo]c)/i;
const VN_TZ_OFFSET_MS = 7 * 3600 * 1000;

function isValidCalendarDate(year, month, day) {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) return false;
  const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= maxDay;
}

function vnMidnightMs(year, month, day) {
  return Date.UTC(year, month - 1, day) - VN_TZ_OFFSET_MS;
}

function formatTimestampToVNKey(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const d = new Date(ms + VN_TZ_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatVNKeyToDisplay(key) {
  const m = String(key || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  if (m[2] === '00') return m[1];
  if (m[3] === '00') return `${m[2]}/${m[1]}`;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function parseDateValue(raw, opts = {}) {
  if (raw == null) return null;
  if (raw instanceof Date) {
    const ms = raw.getTime();
    if (!Number.isFinite(ms)) return null;
    const key = formatTimestampToVNKey(ms);
    return { key, precision: 3, ms, display: formatVNKeyToDisplay(key) };
  }
  const s = String(raw).trim();
  if (!s) return null;

  // 1. ISO timestamp đầy đủ có giờ/múi giờ (ví dụ 2026-12-30T05:00:45.000Z)
  if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(s)) {
    const ms = Date.parse(s);
    if (Number.isFinite(ms)) {
      const key = formatTimestampToVNKey(ms);
      return { key, precision: 3, ms, display: formatVNKeyToDisplay(key) };
    }
  }

  // 2. Định dạng năm trước: YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD
  const ymd = s.match(/(?:^|[^\d])((?:19|20|21)\d{2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?!\d)/);
  if (ymd) {
    const year = Number(ymd[1]), month = Number(ymd[2]), day = Number(ymd[3]);
    if (isValidCalendarDate(year, month, day)) {
      const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { key, precision: 3, ms: vnMidnightMs(year, month, day), display: formatVNKeyToDisplay(key) };
    }
  }

  // 3. Định dạng Việt Nam: DD/MM/YYYY, D/M/YYYY, DD-MM-YYYY, DD.MM.YYYY
  const dmy = s.match(/(?:^|[^\d])(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*((?:19|20|21)\d{2})(?!\d)/);
  if (dmy) {
    const day = Number(dmy[1]), month = Number(dmy[2]), year = Number(dmy[3]);
    if (isValidCalendarDate(year, month, day)) {
      const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { key, precision: 3, ms: vnMidnightMs(year, month, day), display: formatVNKeyToDisplay(key) };
    }
  }

  // 4. Định dạng chữ tiếng Việt: ngày 15 tháng 3 năm 2026
  const vnText = s.match(/(?:ng[àa]y\s*)?(\d{1,2})\s+th[áa]ng\s*(\d{1,2})(?:\s*,?\s*n[ăa]m\s*|\s*[\/.-]\s*)((?:19|20|21)\d{2})(?!\d)/i);
  if (vnText) {
    const day = Number(vnText[1]), month = Number(vnText[2]), year = Number(vnText[3]);
    if (isValidCalendarDate(year, month, day)) {
      const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { key, precision: 3, ms: vnMidnightMs(year, month, day), display: formatVNKeyToDisplay(key) };
    }
  }

  // 5. Định dạng năm 2 chữ số gọn: DD/MM/YY
  const dmyShort = s.match(/^(?:ng[àa]y\s*)?(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{2})$/i);
  if (dmyShort) {
    const day = Number(dmyShort[1]), month = Number(dmyShort[2]), yy = Number(dmyShort[3]);
    const year = yy >= 70 ? 1900 + yy : 2000 + yy;
    if (isValidCalendarDate(year, month, day)) {
      const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { key, precision: 3, ms: vnMidnightMs(year, month, day), display: formatVNKeyToDisplay(key) };
    }
  }

  // 6. Tháng/Năm: tháng 3 năm 2026, 03/2026, 2026-03
  if (opts.allowPartial !== false) {
    const mText = s.match(/th[áa]ng\s*(\d{1,2})(?:\s*,?\s*n[ăa]m\s*|\s*[\/.-]\s*)((?:19|20|21)\d{2})(?!\d)/i);
    if (mText) {
      const month = Number(mText[1]), year = Number(mText[2]);
      if (month >= 1 && month <= 12) {
        const key = `${year}-${String(month).padStart(2, '0')}-00`;
        return { key, precision: 2, ms: vnMidnightMs(year, month, 1), display: formatVNKeyToDisplay(key) };
      }
    }
    const my = s.match(/(?:^|[^\d\/])(\d{1,2})\s*[\/.-]\s*((?:19|20|21)\d{2})(?!\s*[\/.\d])/);
    if (my) {
      const month = Number(my[1]), year = Number(my[2]);
      if (month >= 1 && month <= 12) {
        const key = `${year}-${String(month).padStart(2, '0')}-00`;
        return { key, precision: 2, ms: vnMidnightMs(year, month, 1), display: formatVNKeyToDisplay(key) };
      }
    }
    const ym = s.match(/^((?:19|20|21)\d{2})\s*[\/.-]\s*(\d{1,2})$/);
    if (ym) {
      const year = Number(ym[1]), month = Number(ym[2]);
      if (month >= 1 && month <= 12) {
        const key = `${year}-${String(month).padStart(2, '0')}-00`;
        return { key, precision: 2, ms: vnMidnightMs(year, month, 1), display: formatVNKeyToDisplay(key) };
      }
    }
  }

  // 7. Chỉ có năm: 2026 hoặc năm 2026
  if (opts.allowYearOnly !== false) {
    const yOnly = s.match(/^(?:n[ăa]m\s*)?((?:19|20|21)\d{2})$/i);
    if (yOnly) {
      const year = Number(yOnly[1]);
      const key = `${year}-00-00`;
      return { key, precision: 1, ms: vnMidnightMs(year, 1, 1), display: String(year) };
    }
  }

  return null;
}

function formatIssuedDateDisplay(raw, parsed = null) {
  const s = String(raw || '').trim();
  if (!s) return parsed ? parsed.display : '';
  // Chuẩn hóa nếu Google Sheets trả về định dạng ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}(?:[T\s].*)?$/.test(s)) {
    const p = parsed || parseDateValue(s);
    if (p && p.display) return p.display;
  }
  return s;
}

function extractTimestampFromId(id) {
  const s = String(id || '').trim();
  const m13 = s.match(/(?:^|[_-])(\d{13})$/);
  if (m13) {
    const ms = Number(m13[1]);
    if (ms >= 946684800000 && ms <= 4102444800000) return ms;
  }
  const m10 = s.match(/(?:^|[_-])(\d{10})$/);
  if (m10) {
    const ms = Number(m10[1]) * 1000;
    if (ms >= 946684800000 && ms <= 4102444800000) return ms;
  }
  return 0;
}

function extractIssueDateFromTitle(title) {
  const s = String(title || '').trim();
  if (!s) return null;
  const patterns = [
    /(?:ban\s+h[àa]nh|k[ýy])\s+ng[àa]y\s+([^,.;()]{6,35})/i,
    /\b\d+(?:\/[A-Za-zÀ-ỹ0-9-]+)+\s+ng[àa]y\s+([^,.;()]{6,35})/i,
    /\bs[ốo]\s+\d+(?:\/[A-Za-zÀ-ỹ0-9-]+)*\s+ng[àa]y\s+([^,.;()]{6,35})/i
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m && m[1]) {
      const parsed = parseDateValue(m[1], { allowYearOnly: false });
      if (parsed) return parsed;
    }
  }
  return null;
}

function isDocumentItem(item) {
  if (!item) return false;
  const docType = String(item.docType || '').trim();
  const code = String(item.code || '').trim();
  const issuer = String(item.issuer || '').trim();
  const issuedDate = String(item.issuedDate || '').trim();

  if (docType && NON_DOCUMENT_TYPES_RE.test(docType) && !issuer && (!code || NON_DOCUMENT_CODES_RE.test(code))) {
    return false;
  }
  if (issuedDate && parseDateValue(issuedDate)) return true;
  if (docType && !NON_DOCUMENT_TYPES_RE.test(docType)) return true;
  if (code && !NON_DOCUMENT_CODES_RE.test(code)) return true;
  if (issuer) return true;
  return false;
}

function getItemPostDateInfo(item) {
  if (!item) return null;
  const explicitRaw = String(item.createdAt || item.postedAt || item.publishedAt || item.postDate || '').trim();
  if (explicitRaw) {
    const parsed = parseDateValue(explicitRaw);
    if (parsed) return { ...parsed, source: 'posted' };
  }
  const idMs = extractTimestampFromId(item.id);
  if (idMs) {
    const key = formatTimestampToVNKey(idMs);
    return {
      key,
      precision: 3,
      ms: idMs,
      display: formatVNKeyToDisplay(key),
      source: 'posted'
    };
  }
  const updatedRaw = String(item.updatedAt || '').trim();
  if (updatedRaw) {
    const parsed = parseDateValue(updatedRaw);
    if (parsed) return { ...parsed, source: 'posted' };
  }
  return null;
}

function computeItemSortMeta(item) {
  const isDoc = isDocumentItem(item);
  const postInfo = getItemPostDateInfo(item);
  const postMs = postInfo ? postInfo.ms : 0;
  const postDisplay = postInfo ? postInfo.display : '';

  if (isDoc) {
    // Ưu tiên 1: Ngày ban hành văn bản (trường issuedDate)
    const issuedParsed = parseDateValue(item.issuedDate);
    if (issuedParsed) {
      return {
        isDoc: true,
        source: 'issued',
        key: issuedParsed.key,
        precision: issuedParsed.precision,
        ms: issuedParsed.ms,
        postMs,
        postDisplay,
        display: formatIssuedDateDisplay(item.issuedDate, issuedParsed)
      };
    }

    // Ưu tiên 2: Nếu văn bản quên điền ô ngày ban hành nhưng trích yếu có số hiệu + ngày ban hành
    const titleIssued = extractIssueDateFromTitle(item.title);
    if (titleIssued) {
      return {
        isDoc: true,
        source: 'issued',
        key: titleIssued.key,
        precision: titleIssued.precision,
        ms: titleIssued.ms,
        postMs,
        postDisplay,
        display: titleIssued.display
      };
    }

    // Văn bản hoàn toàn không có ngày ban hành -> dự phòng theo ngày đăng bài
    if (postInfo) {
      return {
        isDoc: true,
        source: 'posted',
        key: postInfo.key,
        precision: postInfo.precision,
        ms: postInfo.ms,
        postMs,
        postDisplay,
        display: ''
      };
    }
  } else {
    // Không phải là văn bản -> lấy theo ngày đăng bài
    if (postInfo) {
      return {
        isDoc: false,
        source: 'posted',
        key: postInfo.key,
        precision: postInfo.precision,
        ms: postInfo.ms,
        postMs,
        postDisplay,
        display: postDisplay
      };
    }

    // Dự phòng cuối nếu bài không phải văn bản cũng không có ngày đăng bài
    const rawDate = String(item.date || '').trim();
    if (rawDate && !NON_POST_DATE_PREFIX_RE.test(rawDate)) {
      const parsedDate = parseDateValue(rawDate);
      if (parsedDate) {
        return {
          isDoc: false,
          source: 'date',
          key: parsedDate.key,
          precision: parsedDate.precision,
          ms: parsedDate.ms,
          postMs: 0,
          postDisplay: '',
          display: formatIssuedDateDisplay(rawDate, parsedDate)
        };
      }
    }
  }

  return {
    isDoc,
    source: 'none',
    key: '',
    precision: 0,
    ms: 0,
    postMs,
    postDisplay,
    display: ''
  };
}

function getItemSortMeta(item) {
  if (!item) return computeItemSortMeta(item);
  if (item._sortMeta) return item._sortMeta;
  const meta = computeItemSortMeta(item);
  try {
    Object.defineProperty(item, '_sortMeta', { value: meta, enumerable: false, configurable: true });
  } catch {}
  return meta;
}

function getItemSortDate(item) {
  return getItemSortMeta(item).key;
}

function sortItemsByPriority(list) {
  const sourceRank = { issued: 3, posted: 2, date: 1, none: 0 };
  return (list || [])
    .map((item, idx) => {
      const meta = computeItemSortMeta(item);
      try {
        Object.defineProperty(item, '_sortMeta', { value: meta, enumerable: false, configurable: true });
      } catch {}
      return { item, idx, meta };
    })
    .sort((a, b) => {
      const ma = a.meta;
      const mb = b.meta;

      // 1. Có mốc ngày hợp lệ luôn xếp trước bài không có mốc ngày
      if (ma.key && !mb.key) return -1;
      if (!ma.key && mb.key) return 1;

      // 2. Xếp giảm dần theo ngày (mới nhất lên đầu)
      if (ma.key && mb.key && ma.key !== mb.key) {
        return mb.key.localeCompare(ma.key);
      }

      // 3. Cùng ngày: ưu tiên ngày ban hành văn bản trước ngày đăng bài
      if (ma.source !== mb.source) {
        const diff = (sourceRank[mb.source] || 0) - (sourceRank[ma.source] || 0);
        if (diff !== 0) return diff;
      }

      // 4. Cùng ngày & cùng nguồn: bài đăng mới hơn xếp trước
      if (ma.postMs !== mb.postMs) {
        return mb.postMs - ma.postMs;
      }

      // 5. Giữ ổn định thứ tự gốc
      return a.idx - b.idx;
    })
    .map(x => x.item);
}

function getItemBadgeDateInfo(item) {
  const meta = getItemSortMeta(item);
  if (meta.source === 'issued' && meta.display) {
    return { text: meta.display, title: 'Ngày ban hành văn bản' };
  }
  if (!meta.isDoc && meta.source === 'posted' && meta.postDisplay) {
    return { text: `Đăng ${meta.postDisplay}`, title: 'Ngày đăng bài' };
  }
  if (item.issuedDate) {
    return { text: formatIssuedDateDisplay(item.issuedDate), title: 'Ngày ban hành văn bản' };
  }
  if (item.date) {
    return { text: item.date, title: 'Hiệu lực / Mốc thời gian' };
  }
  if (meta.postDisplay) {
    return { text: `Đăng ${meta.postDisplay}`, title: 'Ngày đăng bài' };
  }
  return null;
}

function ensureItemVisibleInTopic(item) {
  if (!item || !item.topic) return;
  const ownerTab = getVisibleTabs().find(t => (t.topics || []).some(tp => tp.id === item.topic));
  const topics = ownerTab ? (ownerTab.topics || []) : [];
  const scope = new Set([item.topic, ...topics.filter(tp => tp.parentId === item.topic).map(c => c.id)]);
  const topicItems = ITEMS.filter(x => scope.has(x.topic) && matchesRole(x.targetCodes));
  if (topicItems.findIndex(x => x.id === item.id) >= 12) {
    state.showAllTopic[item.topic] = true;
  }
}

function renderLatestPostsStrip(tabObj) {
  if (!tabObj) return '';
  const topicIds = new Set((tabObj.topics || []).map(tp => tp.id));
  const topicLabelMap = {};
  (tabObj.topics || []).forEach(tp => { topicLabelMap[tp.id] = tp.title; });

  // ITEMS đã được xếp sẵn theo ưu tiên ngày ban hành văn bản -> ngày đăng bài
  const tabItems = ITEMS
    .filter(it => topicIds.has(it.topic) && matchesRole(it.targetCodes))
    .slice(0, 3);

  if (!tabItems.length) return '';

  const tabColor = sanitizeColor(tabObj.color, '#005C9C');
  return `
    <section class="report-hub" style="border-color:${tabColor};border-top-color:${tabColor}">
      <div class="period-acc-list">
        ${tabItems.map(item => {
          const badgeDate = getItemBadgeDateInfo(item);
          return `
          <article class="period-acc-row">
            <div class="period-acc-summary">
              <div class="period-acc-left">
                <div class="period-acc-meta">
                  ${item.code ? `<span class="badge badge-code">${escapeHtml(item.code)}</span>` : ''}
                  ${topicLabelMap[item.topic] ? `<span class="badge badge-tag">${escapeHtml(topicLabelMap[item.topic])}</span>` : ''}
                  ${badgeDate ? `<span class="item-date tabular" title="${escapeHtml(badgeDate.title)}">${escapeHtml(badgeDate.text)}</span>` : ''}
                </div>
                <h3 class="period-acc-title">${escapeHtml(item.title)}</h3>
              </div>
              <div class="period-acc-right">
                <button type="button" onclick="jumpToItem('${escapeHtml(item.id)}')" class="btn btn-sm btn-outline">Chi tiết ▾</button>
              </div>
            </div>
          </article>
          `;
        }).join('')}
      </div>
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

  if (state.loading && !TABS.length && !ITEMS.length) {
    root.innerHTML = `<div class="panel-box empty-box"><div class="spinner"></div>Đang tải thông tin...</div>`;
    return;
  }

  if (state.loadError && !TABS.length && !ITEMS.length) {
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
  const topics = orderTopicsByTree(tabObj.topics || []);
  const activeTopicObj = topics.find(tp => tp.id === state.activeTopic) || topics[0] || { id: '', title: tabObj.label, desc: '', parentId: '' };
  const childTopicsOfActive = topics.filter(tp => tp.parentId === activeTopicObj.id);
  const activeTopicScope = new Set([activeTopicObj.id, ...childTopicsOfActive.map(c => c.id)]);
  const topicTitleMap = {};
  topics.forEach(tp => { topicTitleMap[tp.id] = tp.title; });
  const activeParentObj = activeTopicObj.parentId ? topics.find(tp => tp.id === activeTopicObj.parentId) : null;

  const all = ITEMS.filter(x => activeTopicScope.has(x.topic) && matchesRole(x.targetCodes));
  const isExpanded = !!state.showAllTopic[activeTopicObj.id];
  const shown = isExpanded ? all : all.slice(0, 12);
  const topStripHtml = tabObj.id === 'baocao' ? renderReportHub() : renderLatestPostsStrip(tabObj);

  const rootCountMap = {};
  topics.forEach(tp => {
    const own = ITEMS.filter(x => x.topic === tp.id && matchesRole(x.targetCodes)).length;
    if (!tp.parentId) {
      rootCountMap[tp.id] = (rootCountMap[tp.id] || 0) + own;
    } else {
      rootCountMap[tp.parentId] = (rootCountMap[tp.parentId] || 0) + own;
    }
  });
  let rootOrder = 0;

  root.innerHTML = `
    <div class="anim-in">
      ${topStripHtml}
      <div class="workspace-grid">
        <!-- CỘT TRÁI: DANH MỤC & MỤC NHỎ -->
        <aside class="panel-box ${state.mobileStage === 'items' ? 'mobile-hidden' : ''}">
          <div class="panel-head" style="border-top-color:${tabColor}">
            <div>
              <h2 class="panel-head-title">Danh mục · ${escapeHtml(tabObj.label)}</h2>
            </div>
            <span class="panel-count tabular">${topics.length} mục</span>
          </div>
          <div class="card-list">
            ${topics.length ? topics.map(tp => {
              const isSel = tp.id === activeTopicObj.id;
              const isSub = Boolean(tp.parentId);
              if (!isSub) rootOrder++;
              const count = isSub
                ? ITEMS.filter(x => x.topic === tp.id && matchesRole(x.targetCodes)).length
                : (rootCountMap[tp.id] || 0);
              return `
                <button type="button" onclick="selectTopic('${escapeHtml(tp.id)}')" class="topic-btn ${isSub ? 'is-subtopic' : ''} ${isSel ? 'is-active' : ''}" style="${isSel ? `border-left-color:${tabColor};` : ''}">
                  <div class="topic-main">
                    <div class="topic-head">
                      ${isSub
                        ? `<span class="topic-sub-arrow" style="${isSel ? `color:${tabColor}` : ''}">↳</span>`
                        : `<span class="topic-num tabular" style="${isSel ? `color:${tabColor}` : ''}">${rootOrder < 10 ? '0' + rootOrder : rootOrder}</span>`
                      }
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
                <h2 class="panel-head-title" style="font-size:15px">${activeParentObj ? `<span style="color:var(--muted);font-weight:600">${escapeHtml(activeParentObj.title)} › </span>` : ''}${escapeHtml(activeTopicObj.title)}</h2>
                ${activeTopicObj.desc ? `<p class="panel-head-sub">${escapeHtml(activeTopicObj.desc)}</p>` : ''}
              </div>
              <span class="panel-count tabular">Hiển thị ${shown.length}/${all.length}</span>
            </div>

            <div class="card-list">
              ${shown.length ? shown.map(item => renderItemRow(item, tabObj.id, item.topic !== activeTopicObj.id ? topicTitleMap[item.topic] : '')).join('') : `<div class="empty-box">Chưa có bài viết.</div>`}
            </div>

            ${all.length > 12 ? `
              <div class="show-more-wrap">
                <button type="button" onclick="toggleShowAll('${escapeHtml(activeTopicObj.id)}')" class="show-more-btn">
                  ${isExpanded ? 'Thu gọn còn 12 nội dung mới nhất' : `Xem thêm ${all.length - 12} nội dung khác`}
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

function renderItemRow(item, tabIdHint = '', subTopicLabel = '') {
  const open = !!state.expandedItems[item.id];
  const ownerTab = tabIdHint || getVisibleTabs().find(t => (t.topics || []).some(tp => tp.id === item.topic))?.id || state.activeTab;
  const shortLink = buildShortShareUrl(`/${ownerTab}/${item.slug || item.id}`);
  const sortMeta = getItemSortMeta(item);
  const badgeDate = getItemBadgeDateInfo(item);
  const issuedDisplay = item.issuedDate ? formatIssuedDateDisplay(item.issuedDate) : '';
  const postDisplay = (!issuedDisplay && sortMeta.postDisplay) ? sortMeta.postDisplay : '';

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
            ${subTopicLabel ? `<span class="badge badge-tag">${escapeHtml(subTopicLabel)}</span>` : ''}
            ${item.docType ? `<span class="badge badge-tag">${escapeHtml(item.docType)}</span>` : ''}
            ${item.tag ? `<span class="badge badge-tag">${escapeHtml(item.tag)}</span>` : ''}
            ${item.links.length ? `<span class="badge badge-link">${item.links.length} tài liệu</span>` : ''}
            ${badgeDate ? `<span class="item-date tabular" title="${escapeHtml(badgeDate.title)}">${escapeHtml(badgeDate.text)}</span>` : ''}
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
            ${(item.issuer || item.date || issuedDisplay || postDisplay) ? `
              <div class="detail-meta">
                ${item.issuer ? `<span><strong>Cơ quan ban hành:</strong> ${escapeHtml(item.issuer)}</span>` : ''}
                ${issuedDisplay ? `<span><strong>Ngày ban hành:</strong> ${escapeHtml(issuedDisplay)}</span>` : ''}
                ${postDisplay ? `<span><strong>Ngày đăng bài:</strong> ${escapeHtml(postDisplay)}</span>` : ''}
                ${item.date ? `<span><strong>Hiệu lực / Mốc thời gian:</strong> <span style="color:var(--brand-hover);font-weight:700">${escapeHtml(item.date)}</span></span>` : ''}
              </div>
            ` : ''}
            ${item.legalCitations ? `<div class="detail-citations"><strong>Văn bản liên quan:</strong> ${escapeHtml(item.legalCitations)}</div>` : ''}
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
      <form onsubmit="handleCheckUnitStatus(event, '${escapeHtml(period.id)}')" class="form-stack">
        <div style="display:flex;gap:8px">
          <input id="chk-org-q" type="text" required minlength="3" placeholder="Nhập tên đơn vị cần tra cứu..." class="field-input" />
          <button id="chk-org-btn" type="submit" class="btn btn-primary" style="white-space:nowrap">Kiểm tra</button>
        </div>
      </form>
      <div id="chk-org-result" style="margin-top:12px">
        <div class="empty-box" style="padding:18px">Nhập tên đơn vị để tra cứu.</div>
      </div>
    </div>
  `);
}

async function handleCheckUnitStatus(e, periodId) {
  e.preventDefault();
  const q = document.getElementById('chk-org-q').value.trim();
  const box = document.getElementById('chk-org-result');
  const btn = document.getElementById('chk-org-btn');
  if (!hasBackendEndpoint()) {
    showToast('Chưa cấu hình kết nối máy chủ trong config.json');
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Đang tìm...';
  try {
    const data = await callApi({ action: 'checkReportUnitStatus', periodId, query: q });
    const rows = data.results || [];
    if (!rows.length) {
      box.innerHTML = `<div class="empty-box" style="padding:16px">Chưa thấy tên đơn vị khớp "${escapeHtml(q)}" đăng ký trong đợt báo cáo này.</div>`;
    } else {
      box.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Đơn vị</th><th>Thời gian đăng ký</th><th>Trạng thái</th><th>Thời gian nộp bản ký</th></tr></thead>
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
// 7. ĐIỀU HƯỚNG NHANH ĐẾN BÀI VIẾT
// =========================================================================
function jumpToItem(itemId) {
  const item = ITEMS.find(x => x.id === itemId);
  if (!item) return;
  const tabObj = getVisibleTabs().find(t => (t.topics || []).some(tp => tp.id === item.topic));
  if (tabObj) state.activeTab = tabObj.id;
  state.activeTopic = item.topic;
  state.mobileStage = 'items';
  state.expandedItems[item.id] = true;
  ensureItemVisibleInTopic(item);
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
  const needDirectUrl = !SITE_CONFIG.API_URL;
  openModal(`
    <div class="anim-in modal-card modal-sm">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Đăng nhập quản trị</h2>
          <p class="modal-sub">Kết nối tới <strong>Máy chủ dữ liệu</strong>.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <form onsubmit="handleLogin(event)" class="form-stack">
        ${needDirectUrl ? `
          <div class="ai-box" style="background:var(--amber-soft);border-color:#FCD34D;color:#92400E;font-size:11.5px;margin-bottom:0">
            <strong>Chưa có địa chỉ kết nối cục bộ.</strong> Dán URL ứng dụng web hoặc mã <code>ep1_...</code> bên dưới để đăng nhập:
          </div>
          <div>
            <label class="field-label" for="login-api-url">URL hoặc mã kết nối Máy chủ dữ liệu *</label>
            <input id="login-api-url" type="text" required value="" placeholder="https://script.google.com/macros/s/.../exec hoặc ep1_..." class="field-input" />
          </div>
        ` : `
          <details>
            <summary style="font-size:11px;color:var(--muted);cursor:pointer">Đổi địa chỉ Máy chủ dữ liệu khác...</summary>
            <div style="margin-top:6px">
              <input id="login-api-url" type="text" value="${escapeHtml(SITE_CONFIG.API_URL)}" placeholder="https://script.google.com/macros/s/.../exec hoặc ep1_..." class="field-input" />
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
  if (apiInput && apiInput.value.trim()) {
    const rawVal = apiInput.value.trim();
    const cleanApi = rawVal.startsWith('ep1_') ? decodeEndpointKey(rawVal) : sanitizeUrl(rawVal);
    if (!cleanApi) {
      showToast('Địa chỉ hoặc mã kết nối Máy chủ dữ liệu không hợp lệ');
      return;
    }
    SITE_CONFIG.API_URL = cleanApi;
    try { localStorage.setItem(OVERRIDE_API_KEY, encodeEndpointKey(cleanApi)); } catch {}
  }
  if (!hasBackendEndpoint()) {
    showToast('Chưa có địa chỉ kết nối Máy chủ dữ liệu');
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
    SITE_CONFIG.REPORT_APP_URL = data.reportAppUrl || '';
    state.periodAdminMap = data.periodAdminMap || {};
    REPORT_PERIODS = REPORT_PERIODS.map(p => {
      const adm = state.periodAdminMap[p.id];
      if (!adm) return p;
      return {
        ...p,
        hasTrackingSheet: Boolean(p.hasTrackingSheet || adm.reportSheetId),
        reportSheetId: adm.reportSheetId || p.reportSheetId || '',
        reporterUrl: p.reporterUrl || adm.reporterUrl || ''
      };
    });
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: data.token,
        features: state.adminFeatures,
        reportAppUrl: SITE_CONFIG.REPORT_APP_URL,
        periodAdminMap: state.periodAdminMap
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
  state.periodAdminMap = {};
  SITE_CONFIG.REPORT_APP_URL = '';
  state.adminFeatures = { ai: false, aiKeyCount: 0, driveUpload: false, reportFolderRead: false };
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  render();
  if (!silent) showToast('Đã đăng xuất');
}

function openReportAdminLauncher() {
  if (!SITE_CONFIG.REPORT_APP_URL) {
    showToast('Chưa cấu hình URL Hệ thống báo cáo trong Cài đặt giao diện (lưu trên Máy chủ dữ liệu)');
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
        <div>
          <label class="field-label">Đường dẫn Hệ thống báo cáo (Web App báo cáo .../exec)</label>
          <input id="ss-rep-url" type="url" value="${escapeHtml(SITE_CONFIG.REPORT_APP_URL)}" placeholder="https://script.google.com/macros/s/.../exec" class="field-input" />
        </div>
        <div class="links-editor-box">
          <div class="links-editor-head">
            <span class="field-label" style="margin:0">Cấu hình kết nối: config.json (dạng rõ dễ chỉnh sửa)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" onclick="saveLocalConfigFromModal()" class="btn btn-sm btn-emerald">✓ Áp dụng ngay</button>
              <button type="button" onclick="downloadConfigJsonFile()" class="btn btn-sm btn-outline">⬇ Tải config.json</button>
              <button type="button" onclick="copyConfigJsonFromAdmin()" class="btn btn-sm btn-outline">📋 Copy config.json</button>
            </div>
          </div>
          <div>
            <label class="field-label">Đường dẫn Máy chủ dữ liệu (.../exec)</label>
            <input id="ss-api-url" type="text" value="${escapeHtml(SITE_CONFIG.API_URL)}" placeholder="https://script.google.com/macros/s/.../exec" class="field-input" style="background:#FFF" />
          </div>
          <p style="font-size:11px;color:var(--muted);margin:6px 0 0">Khi tải hoặc sao chép <code>config.json</code>, tệp sẽ ghi trực tiếp <code>apiUrl</code> và <code>reportAppUrl</code> dạng chuẩn.</p>
        </div>
        <div class="modal-foot">
          <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
          <button id="ss-save-btn" type="submit" class="btn btn-primary">Lưu cài đặt</button>
        </div>
      </form>
    </div>
  `);
}

function readConfigInputsFromModal() {
  const rawApi = (document.getElementById('ss-api-url')?.value || SITE_CONFIG.API_URL || '').trim();
  const rawRep = (document.getElementById('ss-rep-url')?.value || SITE_CONFIG.REPORT_APP_URL || '').trim();
  const apiUrl = rawApi.startsWith('ep1_') ? decodeEndpointKey(rawApi) : sanitizeUrl(rawApi);
  const reportAppUrl = rawRep ? sanitizeUrl(rawRep) : '';
  return { apiUrl, reportAppUrl, endpointKey: encodeEndpointKey(apiUrl) };
}

function saveLocalConfigFromModal() {
  const { apiUrl, reportAppUrl, endpointKey } = readConfigInputsFromModal();
  SITE_CONFIG.API_URL = apiUrl;
  if (reportAppUrl) SITE_CONFIG.REPORT_APP_URL = reportAppUrl;
  try {
    if (endpointKey) localStorage.setItem(OVERRIDE_API_KEY, endpointKey);
    else localStorage.removeItem(OVERRIDE_API_KEY);
  } catch {}
  updateChrome();
  showToast('Đã lưu cấu hình kết nối trên trình duyệt này.');
}

function copyConfigJsonFromAdmin() {
  const { apiUrl, reportAppUrl } = readConfigInputsFromModal();
  const cfg = reportAppUrl ? { apiUrl, reportAppUrl } : { apiUrl };
  const txt = JSON.stringify(cfg, null, 2);
  copyTextWithToast(txt, 'Đã sao chép nội dung config.json — dán vào file config.json trong thư mục gốc của web');
}

function downloadConfigJsonFile() {
  const { apiUrl, reportAppUrl } = readConfigInputsFromModal();
  const cfg = reportAppUrl ? { apiUrl, reportAppUrl } : { apiUrl };
  const txt = JSON.stringify(cfg, null, 2) + '\n';
  const blob = new Blob([txt], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'config.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
  showToast('Đã tải file config.json — chép đè vào thư mục gốc của web');
}

async function handleSaveSiteSettings(e) {
  e.preventDefault();
  const nextSettings = {
    orgParent: document.getElementById('ss-org').value.trim(),
    logoShort: document.getElementById('ss-logo').value.trim(),
    siteTitle: document.getElementById('ss-title').value.trim(),
    siteSubtitle: document.getElementById('ss-sub').value.trim(),
    themeColor: sanitizeColor(document.getElementById('ss-color').value, '#005C9C'),
    contactInfo: document.getElementById('ss-contact').value.trim(),
    footerText: document.getElementById('ss-footer').value.trim(),
    noticeEnabled: document.getElementById('ss-notice-on').checked,
    noticeTitle: document.getElementById('ss-notice-title').value.trim(),
    noticeText: document.getElementById('ss-notice-text').value.trim()
  };
  const repInputVal = (document.getElementById('ss-rep-url')?.value || '').trim();
  const nextRepUrl = repInputVal ? sanitizeUrl(repInputVal) : '';
  const btn = document.getElementById('ss-save-btn');
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try {
    await callApi({ action: 'saveSiteSettings', token: state.adminToken, siteSettings: nextSettings, reportAppUrl: nextRepUrl });
    SITE_SETTINGS = nextSettings;
    SITE_CONFIG.REPORT_APP_URL = nextRepUrl;
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: state.adminToken,
        features: state.adminFeatures,
        reportAppUrl: SITE_CONFIG.REPORT_APP_URL,
        periodAdminMap: state.periodAdminMap
      }));
    } catch {}
    saveLocalDataCache(true);
    closeModal();
    render();
    showToast('Đã cập nhật giao diện & lưu lên Máy chủ dữ liệu');
  } catch (err) {
    showToast(err.message || 'Không lưu được cài đặt');
    btn.disabled = false;
    btn.textContent = 'Lưu cài đặt';
  }
}

// ---------- QUẢN LÝ TAB & DANH MỤC (THÊM, BỚT, SẮP XẾP ĐỘNG) ----------
let draftTabs = [];

function openStructureManagerModal() {
  draftTabs = structuredCloneSafe(TABS)
    .sort((a, b) => (a.order || 99) - (b.order || 99))
    .map(t => ({ ...t, topics: orderTopicsByTree(t.topics || []) }));
  renderStructureModalBody();
}

function renderStructureModalBody() {
  openModal(`
    <div class="anim-in modal-card modal-lg">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Quản lý Mục chính, Danh mục &amp; Mục nhỏ</h2>
          <p class="modal-sub">Thêm, sửa, ẩn/hiện, tạo mục nhỏ bên trong danh mục và sắp xếp thứ tự. Khi lưu sẽ tự cập nhật sơ đồ lên Google Drive.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
        <span style="font-size:12px;color:var(--muted)">Hiện có ${draftTabs.length} Mục chính</span>
        <button type="button" onclick="addDraftTab()" class="btn btn-sm btn-primary">+ Thêm Mục chính</button>
      </div>
      <div id="struct-tabs-wrap" style="max-height:420px;overflow-y:auto;padding-right:4px">
        ${draftTabs.map((t, ti) => {
          t.topics = orderTopicsByTree(t.topics || []);
          return `
          <div class="struct-tab-card">
            <div class="form-grid-3" style="align-items:end">
              <div>
                <label class="field-label">Tên Mục chính * (Mã: ${escapeHtml(t.id)})</label>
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
                <button type="button" onclick="removeDraftTab(${ti})" class="btn btn-sm btn-danger-soft">Xóa</button>
              </div>
            </div>
            <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border)">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="field-label" style="margin:0">Danh mục &amp; Mục nhỏ trong "${escapeHtml(t.label)}" (${t.topics.length})</span>
                <button type="button" onclick="addDraftTopic(${ti})" class="link-add-btn">+ Thêm danh mục</button>
              </div>
              ${t.topics.map((tp, pi) => {
                const usedCount = ITEMS.filter(x => x.topic === tp.id).length;
                const isSub = Boolean(tp.parentId);
                return `
                  <div class="struct-topic-row ${isSub ? 'is-sub' : ''}">
                    <input type="text" value="${escapeHtml(tp.title)}" placeholder="${isSub ? '↳ Tên mục nhỏ *' : 'Tên danh mục *'}" onchange="draftTabs[${ti}].topics[${pi}].title=this.value.trim()" class="field-input" />
                    <input type="text" value="${escapeHtml(tp.desc)}" placeholder="Mô tả ngắn..." onchange="draftTabs[${ti}].topics[${pi}].desc=this.value.trim()" class="field-input" />
                    <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
                      <span class="count-pill" title="Số bài hiện có">${usedCount} bài</span>
                      ${!isSub ? `<button type="button" onclick="addDraftSubtopic(${ti}, '${escapeHtml(tp.id)}')" class="btn btn-sm btn-outline" title="Thêm mục nhỏ bên trong danh mục này">+ Mục nhỏ</button>` : ''}
                      <button type="button" onclick="moveDraftTopic(${ti}, ${pi}, -1)" class="btn btn-sm btn-outline">↑</button>
                      <button type="button" onclick="moveDraftTopic(${ti}, ${pi}, 1)" class="btn btn-sm btn-outline">↓</button>
                      <button type="button" onclick="removeDraftTopic(${ti}, ${pi})" class="btn btn-sm btn-danger-soft">&times;</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          `;
        }).join('')}
      </div>
      <div class="modal-foot">
        <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
        <button id="struct-save-btn" type="button" onclick="saveDraftStructure()" class="btn btn-primary">Lưu sơ đồ Tab &amp; Danh mục</button>
      </div>
    </div>
  `, true);
}

function addDraftTab() {
  const name = prompt('Nhập tên mục chính mới (Ví dụ: Chuyên mục mới):');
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

function createDraftTopicEntry(title, parentId = '') {
  const baseId = slugifyId(title) || `tp_${Date.now()}`;
  const existingIds = new Set(draftTabs.flatMap(t => t.topics.map(tp => tp.id)));
  const id = existingIds.has(baseId) ? `${baseId}_${Date.now().toString().slice(-3)}` : baseId;
  return { id, title: title.trim(), desc: '', parentId };
}

function addDraftTopic(tabIdx) {
  const title = prompt('Nhập tên Danh mục mới:');
  if (!title || !title.trim()) return;
  draftTabs[tabIdx].topics.push(createDraftTopicEntry(title, ''));
  draftTabs[tabIdx].topics = orderTopicsByTree(draftTabs[tabIdx].topics);
  renderStructureModalBody();
}

function addDraftSubtopic(tabIdx, parentId) {
  const title = prompt('Nhập tên Mục nhỏ mới:');
  if (!title || !title.trim()) return;
  draftTabs[tabIdx].topics.push(createDraftTopicEntry(title, parentId));
  draftTabs[tabIdx].topics = orderTopicsByTree(draftTabs[tabIdx].topics);
  renderStructureModalBody();
}

function moveDraftTopic(tabIdx, topicIdx, delta) {
  const arr = draftTabs[tabIdx].topics;
  const item = arr[topicIdx];
  if (!item) return;
  const siblingIndices = arr
    .map((x, idx) => ((x.parentId || '') === (item.parentId || '') ? idx : -1))
    .filter(idx => idx !== -1);
  const pos = siblingIndices.indexOf(topicIdx);
  const targetSiblingIdx = siblingIndices[pos + delta];
  if (targetSiblingIdx === undefined) return;
  [arr[topicIdx], arr[targetSiblingIdx]] = [arr[targetSiblingIdx], arr[topicIdx]];
  draftTabs[tabIdx].topics = orderTopicsByTree(arr);
  renderStructureModalBody();
}

function removeDraftTopic(tabIdx, topicIdx) {
  const arr = draftTabs[tabIdx].topics;
  const tp = arr[topicIdx];
  if (!tp) return;
  if (arr.some(x => x.parentId === tp.id)) {
    showToast(`Danh mục "${tp.title}" đang có Mục nhỏ bên trong. Hãy xóa các mục nhỏ trước.`);
    return;
  }
  const used = ITEMS.filter(x => x.topic === tp.id).length;
  if (used > 0) {
    showToast(`Danh mục "${tp.title}" đang có ${used} bài viết. Hãy chuyển bài sang danh mục khác trước khi xóa.`);
    return;
  }
  arr.splice(topicIdx, 1);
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
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>

      <div class="ai-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <span class="field-label" style="margin:0;color:#5B21B6">✨ Trích xuất tự động từ văn bản gốc</span>
          <button type="button" id="ai-extract-btn" onclick="handleAiExtractPost()" class="btn btn-sm btn-violet">Phân tích &amp; điền tự động</button>
        </div>
        <div class="form-grid-2" style="margin-bottom:8px">
          <div>
            <input id="ai-source-url" type="url" placeholder="Dán đường dẫn văn bản (Google Drive / Trang thông tin điện tử)..." class="field-input" style="background:#FFF" />
          </div>
          <div>
            <input id="ai-source-file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" class="field-input" style="background:#FFF;padding:5px 8px" title="Hoặc chọn tệp văn bản hoặc hình ảnh" />
          </div>
        </div>
        <textarea id="ai-raw-text" rows="2" placeholder="Hoặc dán toàn văn / trích yếu văn bản gốc vào đây..." class="field-textarea" style="background:#FFF"></textarea>
        <div id="ai-report-hint" class="hidden" style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;font-size:12px"></div>
      </div>

      <form onsubmit="handleSavePost(event, '${escapeHtml(editId)}')" class="form-stack">
        <div class="form-grid-2">
          <div>
            <label class="field-label">Mục chính</label>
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
            <label class="field-label">Loại văn bản</label>
            <input id="pf-doc-type" type="text" value="${escapeHtml(existing?.docType || '')}" placeholder="Ví dụ: Thông tư / Công văn / Quyết định" class="field-input" />
          </div>
          <div>
            <label class="field-label">Số, ký hiệu</label>
            <input id="pf-code" type="text" value="${escapeHtml(existing?.code || '')}" placeholder="Ví dụ: 123/CV-CQ" class="field-input" />
          </div>
          <div>
            <label class="field-label">Cơ quan ban hành</label>
            <input id="pf-issuer" type="text" value="${escapeHtml(existing?.issuer || '')}" placeholder="Ví dụ: Cơ quan ban hành" class="field-input" />
          </div>
        </div>

        <div class="form-grid-3">
          <div>
            <label class="field-label">Ngày ban hành</label>
            <input id="pf-issued-date" type="text" value="${escapeHtml(existing?.issuedDate ? formatIssuedDateDisplay(existing.issuedDate) : '')}" placeholder="ngày/tháng/năm" class="field-input" />
          </div>
          <div>
            <label class="field-label">Hiệu lực / Mốc thời gian</label>
            <input id="pf-date" type="text" value="${escapeHtml(existing?.date || '')}" placeholder="Ví dụ: Từ 15/01/2027" class="field-input" />
          </div>
          <div>
            <label class="field-label">Nhãn ngắn &amp; Đường dẫn ngắn</label>
            <div style="display:flex;gap:6px">
              <input id="pf-tag" type="text" value="${escapeHtml(existing?.tag || '')}" placeholder="Nhãn" class="field-input" style="width:45%" />
              <input id="pf-slug" type="text" value="${escapeHtml(existing?.slug || '')}" placeholder="duong-dan-ngan" class="field-input" style="width:55%" />
            </div>
          </div>
        </div>

        <div>
          <label class="field-label">Văn bản liên quan</label>
          <textarea id="pf-citations" rows="2" placeholder="Chỉ lấy đúng các văn bản liên quan có trong văn bản gốc (để trống nếu không có)" class="field-textarea">${escapeHtml(existing?.legalCitations || '')}</textarea>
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
  const ordered = orderTopicsByTree(tabObj?.topics || []);
  document.getElementById('pf-topic').innerHTML = ordered.map(tp =>
    `<option value="${escapeHtml(tp.id)}" ${tp.id === selectedTopicId ? 'selected' : ''}>${tp.parentId ? '↳ ' : ''}${escapeHtml(tp.title)}</option>`
  ).join('');
}

function addLinkRow(label = '', url = '') {
  const wrap = document.getElementById('pf-links-wrap');
  const div = document.createElement('div');
  div.className = 'link-row';
  div.innerHTML = `
    <input type="text" data-lf="label" value="${escapeHtml(label)}" placeholder="Tên nút (Ví dụ: Tệp văn bản)" class="field-input" style="background:#FFF" />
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

    const availableTopics = getVisibleTabs().flatMap(t => {
      const byId = {};
      (t.topics || []).forEach(tp => { byId[tp.id] = tp; });
      return orderTopicsByTree(t.topics || []).map(tp => ({
        tabId: t.id,
        topicId: tp.id,
        tabLabel: t.label,
        topicTitle: tp.parentId && byId[tp.parentId] ? `${byId[tp.parentId].title} > ${tp.title}` : tp.title
      }));
    });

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
    document.getElementById('pf-title').value = ex.title || '';
    document.getElementById('pf-doc-type').value = ex.docType || '';
    document.getElementById('pf-code').value = ex.code || '';
    document.getElementById('pf-issuer').value = ex.issuer || '';
    document.getElementById('pf-issued-date').value = ex.issuedDate || '';
    document.getElementById('pf-date').value = ex.effectiveDate || ex.date || '';
    document.getElementById('pf-tag').value = ex.tag || '';
    document.getElementById('pf-citations').value = ex.legalCitations || '';
    document.getElementById('pf-summary').value = ex.summary || '';
    document.getElementById('pf-detail').value = ex.detail || '';
    document.getElementById('pf-slug').value = (ex.slug || ex.code || ex.title) ? slugifySlug(ex.slug || ex.code || ex.title) : '';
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

    showToast('Đã trích xuất nội dung văn bản, vui lòng rà soát trước khi lưu');
  } catch (err) {
    showToast(err.message || 'Không trích xuất được văn bản');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Phân tích & điền tự động';
  }
}

async function uploadFileViaResumableDrive(file, onProgress) {
  const initData = await callApi({
    action: 'initResumableUpload',
    token: state.adminToken,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    fileSize: file.size,
    origin: window.location.origin
  });

  const uploadUrl = initData.uploadUrl;
  const mimeType = file.type || 'application/octet-stream';
  const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB (bội số của 256 KB theo chuẩn Google Drive)
  const total = file.size;

  if (total === 0) {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': mimeType },
      body: file
    });
    if (!res.ok) throw new Error(`Lỗi tải lên Drive (HTTP ${res.status})`);
    const created = await res.json();
    return callApi({ action: 'finalizeResumableUpload', token: state.adminToken, fileId: created.id, fileName: file.name });
  }

  let offset = 0;
  let createdMeta = null;
  while (offset < total) {
    const end = Math.min(offset + CHUNK_SIZE, total);
    const chunk = file.slice(offset, end);
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType,
        'Content-Range': `bytes ${offset}-${end - 1}/${total}`
      },
      body: chunk
    });
    if (res.status === 308) {
      const rangeHdr = res.headers.get('Range');
      if (rangeHdr) {
        const m = rangeHdr.match(/bytes=0-(\d+)/);
        offset = m ? (Number(m[1]) + 1) : end;
      } else {
        offset = end;
      }
      if (onProgress) onProgress(Math.min(99, Math.round((offset / total) * 100)));
      continue;
    }
    if (res.status === 200 || res.status === 201) {
      createdMeta = await res.json();
      if (onProgress) onProgress(100);
      break;
    }
    throw new Error(`Lỗi tải đoạn dữ liệu lên Google Drive (HTTP ${res.status})`);
  }

  if (!createdMeta || !createdMeta.id) {
    throw new Error('Không nhận được mã tệp sau khi tải lên Google Drive.');
  }
  return callApi({
    action: 'finalizeResumableUpload',
    token: state.adminToken,
    fileId: createdMeta.id,
    fileName: file.name
  });
}

async function handleUploadPublicDoc(input) {
  const file = input.files && input.files[0];
  if (!file) return;

  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  const statusBtn = document.querySelector('label[for="pf-upload-doc"]') || input.parentElement;
  const origLabel = statusBtn ? statusBtn.childNodes[0]?.textContent : '';
  const setLabelProgress = (pct) => {
    if (statusBtn && statusBtn.childNodes[0] && statusBtn.childNodes[0].nodeType === 3) {
      statusBtn.childNodes[0].textContent = pct >= 100 ? 'Đang hoàn tất...' : `Đang tải ${pct}%...`;
    }
  };

  showToast(`Đang tải "${file.name}" (${sizeMb} MB) trực tiếp lên Google Drive...`);
  try {
    let data;
    try {
      data = await uploadFileViaResumableDrive(file, setLabelProgress);
    } catch (resumableErr) {
      // Dự phòng qua Apps Script nếu mạng chặn PUT trực tiếp và tệp <= 12 MB
      if (file.size <= SITE_CONFIG.MAX_UPLOAD_MB * 1024 * 1024) {
        const base64Data = await readFileAsBase64(file);
        data = await callApi({
          action: 'uploadPublicDoc',
          token: state.adminToken,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileBase64: base64Data
        });
      } else {
        throw resumableErr;
      }
    }

    const cleanBase = file.name.replace(/\.[^.]+$/, '');
    addLinkRow(cleanBase, data.url);
    const titleInput = document.getElementById('pf-title');
    if (titleInput && !titleInput.value.trim()) {
      titleInput.value = cleanBase.replace(/[_-]+/g, ' ').trim();
    }
    if (data.sharingWarning) {
      showToast(data.sharingWarning);
    } else {
      showToast(`Đã tải "${file.name}" (${sizeMb} MB) lên Drive & gắn link vào bài`);
    }
  } catch (err) {
    showToast(err.message || 'Lỗi tải tài liệu lên Google Drive');
  } finally {
    if (statusBtn && origLabel && statusBtn.childNodes[0] && statusBtn.childNodes[0].nodeType === 3) {
      statusBtn.childNodes[0].textContent = origLabel;
    }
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

  const existing = editId ? ITEMS.find(x => x.id === editId) : null;
  const nowIso = new Date().toISOString();

  const item = {
    id: editId || `p_${Date.now()}`,
    slug: slugifySlug(rawSlug || titleVal),
    topic: topicVal,
    docType: document.getElementById('pf-doc-type').value.trim(),
    code: document.getElementById('pf-code').value.trim(),
    issuer: document.getElementById('pf-issuer').value.trim(),
    issuedDate: document.getElementById('pf-issued-date').value.trim(),
    date: document.getElementById('pf-date').value.trim(),
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    tag: document.getElementById('pf-tag').value.trim(),
    title: titleVal,
    legalCitations: document.getElementById('pf-citations').value.trim(),
    target: '',
    targetCodes: [],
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
    ITEMS = sortItemsByPriority(ITEMS);
    saveLocalDataCache(true);

    state.activeTab = document.getElementById('pf-tab').value;
    state.activeTopic = item.topic;
    state.expandedItems[item.id] = true;
    ensureItemVisibleInTopic(item);
    closeModal();
    render();
    showToast('Đã lưu bài đăng trực tiếp vào Máy chủ dữ liệu');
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
            <input id="pr-title" type="text" required value="${escapeHtml(existing?.title || '')}" placeholder="Ví dụ: Báo cáo định kỳ năm 2026" class="field-input" />
          </div>
          <div>
            <label class="field-label">Đường dẫn ngắn *</label>
            <input id="pr-slug" type="text" required value="${escapeHtml(existing?.slug || '')}" placeholder="Ví dụ: baocaonam2026" class="field-input" />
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

        <div class="links-editor-box">
          <div class="field-label" style="margin-bottom:8px">Văn bản đôn đốc thực hiện đợt báo cáo</div>
          <div class="form-grid-3">
            <div>
              <label class="field-label">Số hiệu công văn đôn đốc</label>
              <input id="pr-disp-code" type="text" value="${escapeHtml(existing?.dispatchCode || '')}" placeholder="Ví dụ: 120/CV-CQ" class="field-input" style="background:#FFF" />
            </div>
            <div>
              <label class="field-label">Trích yếu công văn đôn đốc</label>
              <input id="pr-disp-title" type="text" value="${escapeHtml(existing?.dispatchTitle || '')}" placeholder="Về việc đôn đốc báo cáo..." class="field-input" style="background:#FFF" />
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
            <label class="field-label">Mã trang tính "Theo dõi tiến độ" (Hệ thống báo cáo)</label>
            <input id="pr-sheet-id" type="text" value="${escapeHtml(existing?.reportSheetId || '')}" placeholder="${existing?.hasTrackingSheet && !existing?.reportSheetId ? 'Đang giữ mã trang tính trên máy chủ (nhập mới nếu muốn thay đổi)' : 'Tự điền khi quét Drive...'}" class="field-input" />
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
                <td class="tabular">${c.registered} đăng ký / ${c.completed} hoàn thành</td>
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
  const title = document.getElementById('pr-title').value.trim();
  const slug = slugifySlug(document.getElementById('pr-slug').value.trim() || title).replace(/-/g, '');
  const existing = editId ? REPORT_PERIODS.find(p => p.id === editId) : null;
  const sheetIdInput = document.getElementById('pr-sheet-id').value.trim();
  const preserveExistingSheetId = Boolean(existing?.hasTrackingSheet && !sheetIdInput);

  const period = {
    id: editId || `bc_${Date.now()}`,
    slug: slug || `dot${Date.now()}`,
    title,
    frequency: document.getElementById('pr-freq').value.trim() || 'Định kỳ',
    deadline: document.getElementById('pr-deadline').value,
    status: document.getElementById('pr-status').value,
    targetTypes: existing?.targetTypes || [],
    dispatchCode: document.getElementById('pr-disp-code').value.trim(),
    dispatchTitle: document.getElementById('pr-disp-title').value.trim(),
    dispatchUrl: sanitizeUrl(document.getElementById('pr-disp-url').value),
    linkedPostId: document.getElementById('pr-linked-post').value,
    reportSheetId: sheetIdInput,
    preserveExistingSheetId,
    reporterUrl: sanitizeUrl(document.getElementById('pr-reporter-url').value),
    instructions: document.getElementById('pr-inst').value.trim(),
    stats: existing?.stats || { registered: 0, completed: 0 }
  };

  const btn = document.getElementById('pr-save-btn');
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try {
    await callApi({ action: 'upsertPeriod', token: state.adminToken, period });
    const savedPeriod = {
      ...period,
      hasTrackingSheet: Boolean(sheetIdInput || preserveExistingSheetId)
    };
    if (sheetIdInput || savedPeriod.reporterUrl) {
      state.periodAdminMap[savedPeriod.id] = {
        reportSheetId: sheetIdInput || state.periodAdminMap[savedPeriod.id]?.reportSheetId || '',
        reporterUrl: savedPeriod.reporterUrl || state.periodAdminMap[savedPeriod.id]?.reporterUrl || ''
      };
    }
    const idx = REPORT_PERIODS.findIndex(p => p.id === savedPeriod.id);
    if (idx >= 0) REPORT_PERIODS[idx] = savedPeriod;
    else REPORT_PERIODS.unshift(savedPeriod);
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
  if (!hasBackendEndpoint()) {
    showToast('Chưa cấu hình kết nối máy chủ');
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
    version: '3.2',
    updatedAt: new Date().toISOString(),
    siteSettings: SITE_SETTINGS,
    tabs: TABS,
    items: sortItemsByPriority(ITEMS),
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
  if (!hasBackendEndpoint()) throw new Error('Chưa cấu hình kết nối máy chủ');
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
    LEGACY_STORAGE_KEYS.forEach(k => {
      try { localStorage.removeItem(k); } catch {}
      try { sessionStorage.removeItem(k); } catch {}
    });
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (saved && saved.token && hasBackendEndpoint()) {
      state.isAdmin = true;
      state.adminToken = saved.token;
      state.adminFeatures = saved.features || state.adminFeatures;
      SITE_CONFIG.REPORT_APP_URL = saved.reportAppUrl || '';
      state.periodAdminMap = saved.periodAdminMap || {};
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
