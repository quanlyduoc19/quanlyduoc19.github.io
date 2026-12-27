// =========================================================================
// 1. CẤU HÌNH KẾT NỐI WEBSITE
// =========================================================================
const SITE_CONFIG = {
  // Mặc định './data.json' trên GitHub Pages để tải trang tức thì (< 0.3s).
  // Có thể đổi thành URL Apps Script Web App (.../exec?action=data) nếu không dùng auto-sync data.json.
  DATA_URL: './data.json',

  // Dán URL Google Apps Script Web App (.../exec) sau khi triển khai Code.gs.
  // Dùng cho: Đăng nhập quản trị, Nộp báo cáo lên Drive, Tra cứu biên nhận, Đối soát, Gemini AI.
  API_URL: 'https://script.google.com/macros/s/AKfycbzgrkrm9uSnKR1NNcw56WksD389ce9EA_4VqRY8NA334W1KGHd92sGYm58Wf0hGmWo0Lw/exec',

  // Hiển thị nút "Quản trị" dưới chân trang (vẫn có thể mở bằng ?admin=1 hoặc Ctrl+Shift+L)
  SHOW_FOOTER_LOGIN: true,

  // Giới hạn dung lượng file upload qua Apps Script (MB)
  MAX_UPLOAD_MB: 12
};

const CACHE_KEY = 'portal_dmp_cache_v4';
const SESSION_KEY = 'portal_dmp_admin_session_v4';
const RECEIPTS_KEY = 'portal_dmp_my_receipts_v1';

// =========================================================================
// 2. DANH MỤC TAB, ĐỀ MỤC & ĐỐI TƯỢNG ÁP DỤNG
// =========================================================================
const ROLE_OPTIONS = [
  { id: 'all', label: 'Tất cả đối tượng' },
  { id: 'nha_thuoc', label: 'Nhà thuốc / Quầy thuốc' },
  { id: 'ban_buon', label: 'Cơ sở bán buôn (GDP)' },
  { id: 'cskbcb', label: 'Bệnh viện / CSKBCB' },
  { id: 'my_pham', label: 'Cơ sở Mỹ phẩm' },
  { id: 'qlnn', label: 'Quản lý nhà nước' }
];

const TABS = [
  {
    id: 'duoc',
    label: 'Dược',
    activeCls: 'active-duoc',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>`,
    topics: [
      { id: 'd_hanh_nghe', title: 'Hành nghề & Kinh doanh dược', desc: 'CCHND, GPP/GDP, Chuỗi nhà thuốc, Kệ thuốc, Người giới thiệu thuốc' },
      { id: 'd_ksdb', title: 'Thuốc kiểm soát đặc biệt', desc: 'Gây nghiện, hướng thần, tiền chất, Etomidate, thuốc độc, chất cấm' },
      { id: 'd_chat_luong', title: 'Chất lượng, Kiểm nghiệm & Thu hồi', desc: 'Quy trình 24h–48h, phân loại mức độ vi phạm, hủy thuốc & vắc xin' },
      { id: 'd_dau_thau', title: 'Đấu thầu & Dược liệu / YHCT', desc: 'Thầu thuốc, MSTT quốc gia, GACP dược liệu, bào chế YHCT' },
      { id: 'd_ke_don', title: 'Kê đơn, Dược lâm sàng & Hỗ trợ thuốc', desc: 'Đơn thuốc điện tử, đơn N/H, kê đơn YHCT, cảnh giác dược ADR' }
    ]
  },
  {
    id: 'mypham',
    label: 'Mỹ phẩm',
    activeCls: 'active-mypham',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9.9 15.5a2 2 0 0 0-1.4-1.4l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0Z"/></svg>`,
    topics: [
      { id: 'mp_cong_bo', title: 'Công bố sản phẩm & Hồ sơ PIF', desc: 'Phiếu công bố, tính năng công dụng (PL 03-MP), lưu hồ sơ PIF' },
      { id: 'mp_san_xuat', title: 'Sản xuất & CGMP-ASEAN', desc: 'Điều kiện cấp GCN sản xuất, tiêu chuẩn CGMP, duy trì điều kiện' },
      { id: 'mp_thanh_phan', title: 'Thành phần & Phụ lục ASEAN', desc: 'Chất cấm (Annex II), chất hạn chế (Annex III), kim loại nặng & vi sinh' },
      { id: 'mp_hau_kiem', title: 'Hậu kiểm, Thu hồi & Xử phạt', desc: 'Lấy mẫu hậu kiểm, đình chỉ lưu hành, quảng cáo & khung phạt mới' }
    ]
  },
  {
    id: 'baocao',
    label: 'Báo cáo',
    activeCls: 'active-baocao',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
    topics: [
      { id: 'bc_dinh_ky', title: 'Chế độ báo cáo định kỳ', desc: 'Hạn nộp tháng, quý, 6 tháng và hằng năm theo từng biểu mẫu' },
      { id: 'bc_dot_xuat', title: 'Báo cáo đột xuất & Theo sự kiện', desc: 'Các mốc xử lý khẩn 24h, 48h, 01–07 ngày làm việc, 15 ngày' },
      { id: 'bc_bieu_mau', title: 'Biểu mẫu & Cổng nộp trực tuyến', desc: 'Liên kết tải biểu mẫu trên Google Drive và hướng dẫn nộp trực tuyến' }
    ]
  },
  {
    id: 'vanban',
    label: 'Văn bản',
    activeCls: 'active-vanban',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/></svg>`,
    topics: [
      { id: 'vb_luat_nd', title: 'Luật & Nghị định', desc: 'Hệ thống Luật Dược, Luật Đấu thầu, Nghị định chuyên ngành mới' },
      { id: 'vb_thong_tu', title: 'Thông tư chuyên ngành', desc: 'Thông tư về KSĐB, chất lượng, GPP/GDP, đấu thầu, dược liệu, mỹ phẩm' },
      { id: 'vb_quyet_dinh', title: 'Quyết định & Sổ tay hướng dẫn', desc: 'Danh mục chất cấm, công văn chỉ đạo, sổ tay thực hành' }
    ]
  }
];

// =========================================================================
// 3. TRẠNG THÁI ỨNG DỤNG & ĐỊNH TUYẾN HASH
// =========================================================================
let ITEMS = [];
let REPORT_PERIODS = [];
let AI_KNOWLEDGE = [];
let SITE_META = {};

const state = {
  activeTab: 'duoc',
  activeTopic: 'd_hanh_nghe',
  roleFilter: 'all',
  mobileStage: 'topics',
  expandedItems: {},
  showAllTopic: {},
  searchQuery: '',
  loading: true,
  loadError: '',
  isAdmin: false,
  adminToken: '',
  adminFeatures: { ai: false, githubSync: false, driveUpload: false }
};

function applyRouteFromHash() {
  const hash = location.hash.replace(/^#\/?/, '').trim();
  if (!hash) return;
  const [tabId, topicId, itemId] = hash.split('/');
  const tabObj = TABS.find(t => t.id === tabId);
  if (!tabObj) return;
  state.activeTab = tabObj.id;
  const topicObj = tabObj.topics.find(tp => tp.id === topicId);
  if (topicObj) {
    state.activeTopic = topicObj.id;
    state.mobileStage = 'items';
  } else {
    state.activeTopic = tabObj.topics[0].id;
  }
  if (itemId) state.expandedItems[itemId] = true;
}

function syncHash(itemId = '') {
  const nextHash = itemId
    ? `#${state.activeTab}/${state.activeTopic}/${itemId}`
    : `#${state.activeTab}/${state.activeTopic}`;
  if (location.hash !== nextHash) {
    history.replaceState(null, '', nextHash);
  }
}

// =========================================================================
// 4. TẢI DỮ LIỆU & CHUẨN HÓA
// =========================================================================
async function loadData(forceFresh = false) {
  if (!forceFresh) {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (cached && Array.isArray(cached.items) && cached.items.length) {
        ITEMS = normalizeItems(cached.items);
        REPORT_PERIODS = normalizePeriods(cached.reportPeriods || []);
        AI_KNOWLEDGE = Array.isArray(cached.aiKnowledge) ? cached.aiKnowledge : [];
        SITE_META = cached.meta || {};
        state.loading = false;
        render();
      }
    } catch {}
  } else {
    state.loading = true;
    renderWorkspace();
  }

  if (location.protocol === 'file:' && !SITE_CONFIG.DATA_URL.startsWith('http')) {
    state.loading = false;
    if (!ITEMS.length) {
      state.loadError = 'Trình duyệt chặn đọc file cục bộ (file://). Hãy mở qua GitHub Pages hoặc chạy lệnh: py -m http.server 8000 tại thư mục dự án rồi vào http://localhost:8000';
    }
    render();
    return;
  }

  const url = (SITE_CONFIG.DATA_URL || '').trim();
  if (!url) {
    state.loading = false;
    state.loadError = 'Chưa cấu hình đường dẫn DATA_URL trong app.js.';
    render();
    return;
  }

  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const trimmed = text.trim();

    let rawItems = [];
    let rawPeriods = [];
    let rawKnowledge = [];
    let rawMeta = {};

    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      const json = JSON.parse(trimmed);
      if (Array.isArray(json)) {
        rawItems = json;
      } else {
        rawItems = Array.isArray(json.items) ? json.items : [];
        rawPeriods = Array.isArray(json.reportPeriods) ? json.reportPeriods : [];
        rawKnowledge = Array.isArray(json.aiKnowledge) ? json.aiKnowledge : [];
        rawMeta = json.meta || {};
      }
    } else {
      rawItems = parseCSVToItems(text);
    }

    ITEMS = normalizeItems(rawItems);
    REPORT_PERIODS = normalizePeriods(rawPeriods);
    AI_KNOWLEDGE = rawKnowledge;
    SITE_META = rawMeta;
    state.loadError = '';
    state.loading = false;
    saveLocalDataCache();
    render();
    if (forceFresh) showToast(`Đã đồng bộ ${ITEMS.length} nội dung & ${REPORT_PERIODS.length} kỳ báo cáo`);
  } catch (err) {
    state.loading = false;
    if (!ITEMS.length) {
      state.loadError = 'Không thể tải dữ liệu từ nguồn DATA_URL. Vui lòng kiểm tra file data.json hoặc kết nối mạng.';
    }
    render();
    if (forceFresh) showToast('Không thể kết nối nguồn dữ liệu');
  }
}

function saveLocalDataCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      ts: Date.now(),
      meta: SITE_META,
      items: ITEMS,
      reportPeriods: REPORT_PERIODS,
      aiKnowledge: AI_KNOWLEDGE
    }));
  } catch {}
}

function refreshFromSource() {
  loadData(true);
}

function normalizeItems(rawList) {
  return (rawList || []).filter(x => x && x.title && x.topic).map((x, idx) => ({
    id: String(x.id || `item_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    topic: String(x.topic || '').trim(),
    code: String(x.code || '').trim(),
    date: String(x.date || '').trim(),
    tag: String(x.tag || '').trim(),
    title: String(x.title || '').trim(),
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
    title: String(p.title || '').trim(),
    frequency: String(p.frequency || 'Định kỳ').trim(),
    targetTypes: Array.isArray(p.targetTypes)
      ? p.targetTypes.map(x => String(x).trim()).filter(Boolean)
      : String(p.targetTypes || '').split(',').map(s => s.trim()).filter(Boolean),
    deadline: String(p.deadline || '').trim(),
    legalRef: String(p.legalRef || '').trim(),
    templateUrl: sanitizeUrl(p.templateUrl || ''),
    description: String(p.description || '').trim(),
    status: String(p.status || 'open').trim()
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
  if (/quản lý|cơ quan/.test(t)) out.push('qlnn');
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
// 5. LỌC ĐỐI TƯỢNG & ĐIỀU HƯỚNG HIỂN THỊ
// =========================================================================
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
  const tabObj = TABS.find(t => t.id === tabId) || TABS[0];
  state.activeTab = tabObj.id;
  state.activeTopic = tabObj.topics[0].id;
  state.mobileStage = 'topics';
  state.searchQuery = '';
  syncSearchInputs('');
  syncHash();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function selectTopic(topicId) {
  state.activeTopic = topicId;
  state.mobileStage = 'items';
  syncHash();
  renderWorkspace();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function backToTopicsMobile() {
  state.mobileStage = 'topics';
  renderWorkspace();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleItem(itemId) {
  const next = !state.expandedItems[itemId];
  state.expandedItems[itemId] = next;
  const body = document.getElementById(`acc-${itemId}`);
  const chev = document.getElementById(`chev-${itemId}`);
  if (body) body.classList.toggle('is-open', next);
  if (chev) chev.classList.toggle('is-open', next);
  if (next && !state.searchQuery.trim()) syncHash(itemId);
}

function toggleShowAll(topicId) {
  state.showAllTopic[topicId] = !state.showAllTopic[topicId];
  renderWorkspace();
}

function syncSearchInputs(val) {
  const d = document.getElementById('search-desktop');
  const m = document.getElementById('search-mobile');
  if (d && d.value !== val) d.value = val;
  if (m && m.value !== val) m.value = val;
}

function onSearchInput(val) {
  state.searchQuery = val;
  syncSearchInputs(val);
  renderWorkspace();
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
    if (SITE_CONFIG.API_URL) flags.push('Drive/Sheets');
    if (state.adminFeatures.githubSync) flags.push('Auto-Sync GitHub');
    if (state.adminFeatures.ai) flags.push('Gemini AI');
    badge.textContent = flags.length ? `Kết nối: ${flags.join(' · ')}` : 'Phiên quản trị';
  } else {
    bar.classList.add('hidden');
    header.style.top = '0px';
    loginBtn.classList.toggle('hidden', !SITE_CONFIG.SHOW_FOOTER_LOGIN);
  }
}

function render() {
  updateChrome();
  renderTopTabs();
  renderRoleBar();
  renderWorkspace();
}

function renderTopTabs() {
  const bar = document.getElementById('top-tabs-bar');
  bar.innerHTML = TABS.map(t => `
    <button type="button" onclick="selectTab('${t.id}')" class="tab-btn ${t.id === state.activeTab ? t.activeCls : ''}">
      ${t.icon}
      <span>${escapeHtml(t.label)}</span>
    </button>
  `).join('');
}

function renderRoleBar() {
  const bar = document.getElementById('role-filter-bar');
  bar.innerHTML = `<span class="role-label">Đối tượng:</span>` + ROLE_OPTIONS.map(r => `
    <button type="button" onclick="selectRoleFilter('${r.id}')" class="role-chip ${state.roleFilter === r.id ? 'is-active' : ''}">
      ${escapeHtml(r.label)}
    </button>
  `).join('');
}

function getDueBadge(deadlineStr, frequency) {
  if (!deadlineStr) return { cls: 'badge-due-ok', text: frequency || 'Đang mở' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${deadlineStr}T00:00:00`);
  if (Number.isNaN(due.getTime())) return { cls: 'badge-due-ok', text: deadlineStr };
  const diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);
  if (/đột xuất/i.test(frequency)) return { cls: 'badge-due-urgent', text: 'Theo sự kiện / Khẩn' };
  if (diffDays < 0) return { cls: 'badge-due-urgent', text: `Quá hạn ${Math.abs(diffDays)} ngày` };
  if (diffDays === 0) return { cls: 'badge-due-urgent', text: 'Hết hạn hôm nay' };
  if (diffDays <= 7) return { cls: 'badge-due-soon', text: `Còn ${diffDays} ngày (${formatDateVN(deadlineStr)})` };
  return { cls: 'badge-due-ok', text: `Hạn ${formatDateVN(deadlineStr)} (còn ${diffDays} ngày)` };
}

function renderReportHub() {
  const openPeriods = REPORT_PERIODS
    .filter(p => p.status !== 'closed' && matchesRole(p.targetTypes))
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));

  return `
    <section class="report-hub">
      <div class="report-hub-head">
        <div>
          <h2 class="report-hub-title">Cổng Nộp Báo Cáo Trực Tuyến</h2>
          <p class="report-hub-sub">Chọn kỳ báo cáo bên dưới để tải biểu mẫu, đính kèm file đã ký/Excel và nhận ngay Mã biên nhận điện tử.</p>
        </div>
        <div class="report-hub-actions">
          <button type="button" onclick="openSubmitReportModal()" class="btn btn-sm btn-amber">+ Nộp báo cáo ngay</button>
          <button type="button" onclick="openLookupModal()" class="btn btn-sm btn-outline">Tra cứu biên nhận</button>
        </div>
      </div>

      ${openPeriods.length ? `
        <div class="periods-grid">
          ${openPeriods.map(p => {
            const badge = getDueBadge(p.deadline, p.frequency);
            const targetLabels = p.targetTypes
              .map(id => ROLE_OPTIONS.find(r => r.id === id)?.label || id)
              .join(', ');
            return `
              <article class="period-card">
                <div>
                  <div class="period-badges">
                    <span class="badge ${badge.cls}">${escapeHtml(badge.text)}</span>
                    <span class="badge badge-tag">${escapeHtml(p.frequency)}</span>
                  </div>
                  <h3 class="period-title">${escapeHtml(p.title)}</h3>
                  ${p.description ? `<p class="period-desc">${escapeHtml(p.description)}</p>` : ''}
                </div>
                <div class="period-foot">
                  <span style="font-size:11px;color:var(--muted)">${escapeHtml(targetLabels || 'Mọi cơ sở phù hợp')}</span>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${p.templateUrl ? `<a href="${escapeHtml(p.templateUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline">Tải mẫu</a>` : ''}
                    <button type="button" onclick="openSubmitReportModal('${p.id}')" class="btn btn-sm btn-primary">Nộp báo cáo</button>
                    ${state.isAdmin ? `<button type="button" onclick="openPeriodModal('${p.id}')" class="btn btn-sm btn-outline">Sửa</button>` : ''}
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      ` : `<div class="empty-box" style="padding:18px">Không có kỳ báo cáo nào khớp bộ lọc đối tượng hiện tại.</div>`}
    </section>
  `;
}

function renderWorkspace() {
  const root = document.getElementById('app-workspace');

  if (state.loading && !ITEMS.length) {
    root.innerHTML = `<div class="empty-box"><div class="spinner"></div>Đang tải thông tin...</div>`;
    return;
  }

  if (state.loadError && !ITEMS.length) {
    root.innerHTML = `
      <div class="card-list empty-box">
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
        i.summary.toLowerCase().includes(q) ||
        i.detail.toLowerCase().includes(q) ||
        i.tag.toLowerCase().includes(q) ||
        i.target.toLowerCase().includes(q)
      )
    );
    root.innerHTML = `
      <div class="anim-in">
        <div class="content-head">
          <h2 class="content-title" style="font-size:15px">Kết quả tìm kiếm (${matched.length})</h2>
          <button type="button" onclick="onSearchInput('')" class="link-add-btn">Xóa tìm kiếm</button>
        </div>
        <div class="card-list">
          ${matched.length ? matched.map(renderItemRow).join('') : `<div class="empty-box">Không tìm thấy nội dung phù hợp với "${escapeHtml(state.searchQuery)}".</div>`}
        </div>
      </div>
    `;
    return;
  }

  const tabObj = TABS.find(t => t.id === state.activeTab) || TABS[0];
  const activeTopicObj = tabObj.topics.find(tp => tp.id === state.activeTopic) || tabObj.topics[0];
  const all = ITEMS.filter(x => x.topic === activeTopicObj.id && matchesRole(x.targetCodes));
  const isExpanded = !!state.showAllTopic[activeTopicObj.id];
  const shown = isExpanded ? all : all.slice(0, 8);

  const reportHubHtml = state.activeTab === 'baocao' ? renderReportHub() : '';

  root.innerHTML = `
    <div class="anim-in">
      ${reportHubHtml}
      <div class="workspace-grid">
        <!-- CỘT TRÁI: DANH SÁCH ĐỀ MỤC -->
        <section class="${state.mobileStage === 'items' ? 'mobile-hidden' : ''}">
          <div class="section-meta">
            <span class="section-label">Đề mục · ${escapeHtml(tabObj.label)}</span>
            <span class="section-count">${tabObj.topics.length} mục</span>
          </div>
          <div class="card-list">
            ${tabObj.topics.map((tp, idx) => {
              const isSel = tp.id === activeTopicObj.id;
              const count = ITEMS.filter(x => x.topic === tp.id && matchesRole(x.targetCodes)).length;
              return `
                <button type="button" onclick="selectTopic('${tp.id}')" class="topic-btn ${isSel ? 'is-active' : ''}">
                  <div class="topic-main">
                    <div class="topic-head">
                      <span class="topic-num tabular">0${idx + 1}</span>
                      <strong class="topic-title">${escapeHtml(tp.title)}</strong>
                    </div>
                    <p class="topic-desc">${escapeHtml(tp.desc)}</p>
                  </div>
                  <div class="topic-right">
                    <span class="count-pill tabular">${count}</span>
                    <svg class="chev-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m9 18 6-6-6-6"/></svg>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <!-- CỘT PHẢI: DANH SÁCH NỘI DUNG -->
        <section class="${state.mobileStage === 'topics' ? 'mobile-hidden' : ''}" style="min-width:0">
          <div class="mobile-only mobile-back-bar">
            <button type="button" onclick="backToTopicsMobile()" class="back-btn">
              <svg style="width:14px;height:14px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m15 18-6-6 6-6"/></svg>
              <span>Đề mục ${escapeHtml(tabObj.label)}</span>
            </button>
            <span class="back-title">${escapeHtml(activeTopicObj.title)}</span>
          </div>

          <div class="content-head">
            <div>
              <h1 class="content-title">${escapeHtml(activeTopicObj.title)}</h1>
              <p class="content-desc">${escapeHtml(activeTopicObj.desc)}</p>
            </div>
            <span class="content-count tabular">Hiển thị ${shown.length}/${all.length}</span>
          </div>

          <div class="card-list">
            ${shown.length ? shown.map(renderItemRow).join('') : `<div class="empty-box">Chưa có nội dung phù hợp với bộ lọc hiện tại.</div>`}
          </div>

          ${all.length > 8 ? `
            <div class="show-more-wrap">
              <button type="button" onclick="toggleShowAll('${activeTopicObj.id}')" class="show-more-btn">
                ${isExpanded ? 'Thu gọn còn 8 nội dung mới nhất' : `Xem thêm ${all.length - 8} nội dung khác`}
              </button>
            </div>
          ` : ''}
        </section>
      </div>
    </div>
  `;
}

function renderItemRow(item) {
  const open = !!state.expandedItems[item.id];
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

  const adminHtml = state.isAdmin ? `
    <div class="item-admin-row">
      <button type="button" onclick="openPostModal('${item.id}')" class="btn btn-sm btn-outline">Sửa</button>
      <button type="button" onclick="deletePost('${item.id}')" class="btn btn-sm btn-danger-soft">Xóa</button>
    </div>
  ` : '';

  return `
    <article class="item-row">
      <button type="button" onclick="toggleItem('${item.id}')" class="item-trigger">
        <div class="item-body-head">
          <div class="badge-row">
            ${item.code ? `<span class="badge badge-code">${escapeHtml(item.code)}</span>` : ''}
            ${item.tag ? `<span class="badge badge-tag">${escapeHtml(item.tag)}</span>` : ''}
            ${item.links.length ? `<span class="badge badge-link">${item.links.length} tài liệu</span>` : ''}
            ${item.date ? `<span class="item-date tabular">${escapeHtml(item.date)}</span>` : ''}
          </div>
          <h3 class="item-title">${escapeHtml(item.title)}</h3>
          ${item.summary ? `<p class="item-summary">${escapeHtml(item.summary)}</p>` : ''}
        </div>
        <span id="chev-${item.id}" class="item-chev ${open ? 'is-open' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m6 9 6 6 6-6"/></svg>
        </span>
      </button>

      <div id="acc-${item.id}" class="acc-body ${open ? 'is-open' : ''}">
        <div class="acc-inner">
          <div class="detail-box">
            ${(item.target || item.date) ? `
              <div class="detail-meta">
                ${item.target ? `<span><strong>Đối tượng:</strong> ${escapeHtml(item.target)}</span>` : ''}
                ${item.date ? `<span><strong>Mốc / Hiệu lực:</strong> <span style="color:var(--brand-hover);font-weight:600">${escapeHtml(item.date)}</span></span>` : ''}
              </div>
            ` : ''}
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
// 6. CỔNG NỘP BÁO CÁO & TRA CỨU BIÊN NHẬN CHO CƠ SỞ
// =========================================================================
function openSubmitReportModal(preselectedPeriodId = '') {
  const openPeriods = REPORT_PERIODS.filter(p => p.status !== 'closed');
  if (!openPeriods.length) {
    showToast('Hiện chưa có kỳ báo cáo nào đang mở');
    return;
  }
  const activePid = preselectedPeriodId || openPeriods[0].id;

  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Nộp báo cáo trực tuyến</h2>
          <p class="modal-sub">Tệp báo cáo được lưu riêng tư vào Google Drive cơ quan quản lý và cấp ngay Mã biên nhận.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      ${!SITE_CONFIG.API_URL ? `
        <div class="ai-box" style="border-color:var(--amber-border);background:var(--amber-soft);color:#92400E;font-size:12px">
          <strong>Lưu ý cấu hình:</strong> Chưa gắn <code>API_URL</code> (Google Apps Script) trong <code>app.js</code>. Vui lòng xem hướng dẫn triển khai <code>gas/Code.gs</code> để kích hoạt tiếp nhận báo cáo trực tuyến.
        </div>
      ` : ''}
      <form id="report-submit-form" onsubmit="handleSubmitReport(event)" class="form-stack">
        <div>
          <label class="field-label">Kỳ báo cáo *</label>
          <select id="rp-period" required class="field-select">
            ${openPeriods.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === activePid ? 'selected' : ''}>${escapeHtml(p.title)} (${escapeHtml(p.frequency)})</option>`).join('')}
          </select>
        </div>

        <div class="form-grid-2">
          <div>
            <label class="field-label">Mã cơ sở / Số GCN ĐĐKKDD *</label>
            <input id="rp-entity-id" type="text" required placeholder="VD: NT-001 hoặc số GCN..." class="field-input" />
          </div>
          <div>
            <label class="field-label">Loại hình cơ sở *</label>
            <select id="rp-entity-type" required class="field-select">
              ${ROLE_OPTIONS.filter(r => r.id !== 'all' && r.id !== 'qlnn').map(r => `<option value="${r.id}">${escapeHtml(r.label)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div>
          <label class="field-label">Tên cơ sở / Doanh nghiệp *</label>
          <input id="rp-entity-name" type="text" required placeholder="VD: Nhà thuốc Minh Tâm" class="field-input" />
        </div>

        <div class="form-grid-3">
          <div>
            <label class="field-label">Người lập báo cáo *</label>
            <input id="rp-contact" type="text" required placeholder="Họ và tên" class="field-input" />
          </div>
          <div>
            <label class="field-label">Số điện thoại *</label>
            <input id="rp-phone" type="tel" required placeholder="09xx..." class="field-input" />
          </div>
          <div>
            <label class="field-label">Email nhận biên nhận</label>
            <input id="rp-email" type="email" placeholder="coso@email.com" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">Số liệu tóm tắt / Ghi chú gửi kèm</label>
          <textarea id="rp-note" rows="2" placeholder="VD: Tồn đầu kỳ..., Nhập trong kỳ..., Xuất..., Tồn cuối kỳ... (hoặc ghi chú bổ sung)" class="field-textarea"></textarea>
        </div>

        <div>
          <label class="field-label">Đính kèm file báo cáo (PDF / Excel / Word / Ảnh &le; ${SITE_CONFIG.MAX_UPLOAD_MB} MB) *</label>
          <input id="rp-file" type="file" required accept=".pdf,.xlsx,.xls,.doc,.docx,.csv,.jpg,.jpeg,.png" class="field-input" />
        </div>

        <div id="rp-result-box" class="hidden"></div>

        <div class="modal-foot">
          <button type="button" onclick="closeModal()" class="btn btn-outline">Đóng</button>
          <button id="rp-submit-btn" type="submit" class="btn btn-amber">Gửi báo cáo</button>
        </div>
      </form>
    </div>
  `);
}

async function handleSubmitReport(e) {
  e.preventDefault();
  if (!SITE_CONFIG.API_URL) {
    showToast('Chưa cấu hình API_URL (Google Apps Script)');
    return;
  }

  const fileInput = document.getElementById('rp-file');
  const file = fileInput.files && fileInput.files[0];
  if (!file) {
    showToast('Vui lòng chọn tệp báo cáo đính kèm');
    return;
  }
  if (file.size > SITE_CONFIG.MAX_UPLOAD_MB * 1024 * 1024) {
    showToast(`Tệp vượt quá giới hạn ${SITE_CONFIG.MAX_UPLOAD_MB} MB`);
    return;
  }

  const btn = document.getElementById('rp-submit-btn');
  btn.disabled = true;
  btn.textContent = 'Đang tải tệp & gửi...';

  try {
    const base64Data = await readFileAsBase64(file);
    const periodId = document.getElementById('rp-period').value;
    const periodObj = REPORT_PERIODS.find(p => p.id === periodId);

    const payload = {
      action: 'submitReport',
      report: {
        periodId,
        periodTitle: periodObj ? periodObj.title : periodId,
        entityId: document.getElementById('rp-entity-id').value.trim(),
        entityType: document.getElementById('rp-entity-type').value,
        entityName: document.getElementById('rp-entity-name').value.trim(),
        contactName: document.getElementById('rp-contact').value.trim(),
        phone: document.getElementById('rp-phone').value.trim(),
        email: document.getElementById('rp-email').value.trim(),
        note: document.getElementById('rp-note').value.trim(),
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileBase64: base64Data
      }
    };

    const data = await callApi(payload);
    saveLocalReceipt({
      receiptId: data.receiptId,
      periodTitle: payload.report.periodTitle,
      entityId: payload.report.entityId,
      entityName: payload.report.entityName,
      submittedAt: data.submittedAt
    });

    const resBox = document.getElementById('rp-result-box');
    resBox.className = 'receipt-box';
    resBox.innerHTML = `
      <div><strong>Nộp báo cáo thành công!</strong> Vui lòng lưu lại Mã biên nhận điện tử để đối chiếu khi hậu kiểm:</div>
      <div class="receipt-code">${escapeHtml(data.receiptId)}</div>
      <div style="font-size:11.5px">Thời gian tiếp nhận: <strong>${escapeHtml(data.submittedAt)}</strong>${payload.report.email ? ' · Đã gửi xác nhận tới email của cơ sở.' : ''}</div>
    `;
    btn.textContent = 'Đã gửi thành công';
    showToast(`Đã tiếp nhận báo cáo: ${data.receiptId}`);
  } catch (err) {
    showToast(err.message || 'Không thể gửi báo cáo');
    btn.disabled = false;
    btn.textContent = 'Gửi báo cáo';
  }
}

function saveLocalReceipt(entry) {
  try {
    const list = JSON.parse(localStorage.getItem(RECEIPTS_KEY) || '[]');
    list.unshift(entry);
    localStorage.setItem(RECEIPTS_KEY, JSON.stringify(list.slice(0, 15)));
  } catch {}
}

function openLookupModal() {
  let localReceipts = [];
  try { localReceipts = JSON.parse(localStorage.getItem(RECEIPTS_KEY) || '[]'); } catch {}

  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Tra cứu trạng thái nộp báo cáo</h2>
          <p class="modal-sub">Nhập Mã biên nhận (VD: QLD-20261227-1024) hoặc Mã cơ sở để kiểm tra tình trạng tiếp nhận.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <form onsubmit="handleLookupReport(event)" class="form-stack">
        <div style="display:flex;gap:8px">
          <input id="lk-query" type="text" required placeholder="Nhập Mã biên nhận hoặc Mã cơ sở..." class="field-input" />
          <button id="lk-btn" type="submit" class="btn btn-primary" style="white-space:nowrap">Tra cứu</button>
        </div>
      </form>
      <div id="lk-results" style="margin-top:12px">
        ${localReceipts.length ? `
          <div class="field-label">Biên nhận gần đây trên trình duyệt này:</div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã biên nhận</th><th>Cơ sở</th><th>Kỳ báo cáo</th><th>Thời gian</th></tr></thead>
              <tbody>
                ${localReceipts.map(r => `
                  <tr>
                    <td><strong>${escapeHtml(r.receiptId)}</strong></td>
                    <td>${escapeHtml(r.entityName)} (${escapeHtml(r.entityId)})</td>
                    <td>${escapeHtml(r.periodTitle)}</td>
                    <td>${escapeHtml(r.submittedAt)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<div class="empty-box" style="padding:18px">Nhập mã biên nhận hoặc mã cơ sở để tra cứu trực tiếp từ hệ thống.</div>`}
      </div>
    </div>
  `);
}

async function handleLookupReport(e) {
  e.preventDefault();
  const q = document.getElementById('lk-query').value.trim();
  const box = document.getElementById('lk-results');
  if (!SITE_CONFIG.API_URL) {
    showToast('Chưa cấu hình API_URL để tra cứu trực tuyến');
    return;
  }
  const btn = document.getElementById('lk-btn');
  btn.disabled = true;
  btn.textContent = 'Đang tìm...';

  try {
    const data = await callApi({ action: 'lookupReport', query: q });
    const rows = data.results || [];
    if (!rows.length) {
      box.innerHTML = `<div class="empty-box" style="padding:18px">Không tìm thấy hồ sơ báo cáo khớp với "${escapeHtml(q)}".</div>`;
    } else {
      box.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã biên nhận</th><th>Cơ sở</th><th>Kỳ báo cáo</th><th>Ngày nộp</th><th>Trạng thái</th></tr></thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${escapeHtml(r.receiptId)}</strong></td>
                  <td>${escapeHtml(r.entityName)}<br><small style="color:var(--muted)">${escapeHtml(r.entityId)}</small></td>
                  <td>${escapeHtml(r.periodTitle)}</td>
                  <td>${escapeHtml(r.submittedAt)}</td>
                  <td><span class="badge badge-code">${escapeHtml(r.reviewStatus || 'Đã tiếp nhận')}</span>${r.adminNote ? `<div style="font-size:11px;color:var(--muted);margin-top:3px">${escapeHtml(r.adminNote)}</div>` : ''}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  } catch (err) {
    showToast(err.message || 'Không thể tra cứu lúc này');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Tra cứu';
  }
}

// =========================================================================
// 7. TRỢ LÝ AI (GEMINI API TRÊN SERVER + TÌM KIẾM DỰ PHÒNG OFFLINE)
// =========================================================================
function openAiAssistantModal() {
  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Trợ lý Tra cứu Dược · Mỹ phẩm · Báo cáo</h2>
          <p class="modal-sub">Chỉ trả lời dựa trên văn bản, quy trình và tri thức đã đăng tải trên cổng thông tin.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <div class="ai-box">
        <div class="field-label" style="margin-bottom:6px">Gợi ý câu hỏi nhanh:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <button type="button" onclick="askPresetQuestion('Hạn nộp các báo cáo định kỳ và cách nộp online?')" class="role-chip">Hạn nộp báo cáo định kỳ?</button>
          <button type="button" onclick="askPresetQuestion('Khi nhận thông báo thu hồi thuốc phải xử lý trong bao lâu?')" class="role-chip">Quy trình thu hồi thuốc?</button>
          <button type="button" onclick="askPresetQuestion('Hồ sơ công bố và hồ sơ PIF mỹ phẩm cần lưu những gì?')" class="role-chip">Hồ sơ PIF mỹ phẩm?</button>
        </div>
      </div>
      <form onsubmit="handleAskAI(event)" class="form-stack">
        <div style="display:flex;gap:8px">
          <input id="ai-question" type="text" required placeholder="Nhập câu hỏi về quy định hoặc cách nộp báo cáo..." class="field-input" />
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
    const hay = `${item.title} ${item.code} ${item.summary} ${item.detail} ${item.target}`.toLowerCase();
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
    renderLocalAiFallback(wrap, q, topMatches, 'Chưa gắn API_URL (Gemini) — đang hiển thị kết quả tra cứu thông minh từ dữ liệu cổng:');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Đang phân tích...';
  wrap.innerHTML = `<div class="empty-box" style="padding:18px"><div class="spinner"></div>Đang tổng hợp từ văn bản của cổng...</div>`;

  try {
    const contextDocs = topMatches.map(m => m.type === 'kb'
      ? { id: m.ref.id, title: m.ref.question, detail: m.ref.answer, source: m.ref.sourceRef || 'FAQ' }
      : { id: m.ref.id, code: m.ref.code, title: m.ref.title, target: m.ref.target, detail: `${m.ref.summary}\n${m.ref.detail}` }
    );
    const data = await callApi({
      action: 'askAI',
      question: q,
      roleFilter: state.roleFilter,
      contextDocs,
      openPeriods: REPORT_PERIODS.filter(p => p.status !== 'closed').map(p => ({ id: p.id, title: p.title, deadline: p.deadline, frequency: p.frequency }))
    });

    if (data.fallback || !data.answer) {
      renderLocalAiFallback(wrap, q, topMatches, data.notice || 'Gemini API chưa được bật trong Script Properties — hiển thị kết quả khớp từ cổng:');
    } else {
      wrap.innerHTML = `
        <div class="ai-answer">${escapeHtml(data.answer)}</div>
        ${renderSourceLinksFromMatches(topMatches)}
      `;
    }
  } catch (err) {
    renderLocalAiFallback(wrap, q, topMatches, 'Không kết nối được dịch vụ AI — hiển thị kết quả tra cứu trực tiếp:');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Hỏi AI';
  }
}

function renderLocalAiFallback(wrap, q, matches, notice) {
  if (!matches.length) {
    wrap.innerHTML = `<div class="ai-answer">${escapeHtml(notice)}\n\nChưa tìm thấy mục khớp với "${escapeHtml(q)}". Hãy thử từ khóa ngắn hơn (VD: "thu hồi", "KSĐB", "PIF", "báo cáo").</div>`;
    return;
  }
  const summaryLines = matches.slice(0, 3).map((m, idx) => {
    if (m.type === 'kb') return `${idx + 1}. ${m.ref.question}\n   → ${m.ref.answer}`;
    return `${idx + 1}. [${m.ref.code || 'Mục'}] ${m.ref.title}\n   → ${m.ref.summary || m.ref.detail.slice(0, 180)}`;
  }).join('\n\n');

  wrap.innerHTML = `
    <div style="font-size:11.5px;color:var(--muted);margin-bottom:6px">${escapeHtml(notice)}</div>
    <div class="ai-answer">${escapeHtml(summaryLines)}</div>
    ${renderSourceLinksFromMatches(matches)}
  `;
}

function renderSourceLinksFromMatches(matches) {
  const itemMatches = matches.filter(m => m.type === 'item').slice(0, 3);
  if (!itemMatches.length) return '';
  return `
    <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">
      ${itemMatches.map(m => `<button type="button" onclick="jumpToItem('${m.ref.id}')" class="btn btn-sm btn-outline">Xem mục: ${escapeHtml(m.ref.code || m.ref.title.slice(0, 28))}</button>`).join('')}
    </div>
  `;
}

function jumpToItem(itemId) {
  const item = ITEMS.find(x => x.id === itemId);
  if (!item) return;
  const tabObj = TABS.find(t => t.topics.some(tp => tp.id === item.topic));
  if (tabObj) state.activeTab = tabObj.id;
  state.activeTopic = item.topic;
  state.mobileStage = 'items';
  state.expandedItems[item.id] = true;
  closeModal();
  syncHash(item.id);
  render();
}

// =========================================================================
// 8. QUẢN TRỊ (XÁC THỰC TOKEN, ĐĂNG BÀI, KỲ BÁO CÁO, ĐỐI SOÁT)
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
  if (!SITE_CONFIG.API_URL) {
    showToast('Chưa gắn API_URL (Google Apps Script) trong tệp app.js');
    return;
  }
  openModal(`
    <div class="anim-in modal-card modal-sm">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Đăng nhập quản trị</h2>
          <p class="modal-sub">Xác thực bằng token phiên từ Google Apps Script.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <form onsubmit="handleLogin(event)" class="form-stack">
        <div>
          <label class="field-label" for="login-pass">Mật khẩu quản trị</label>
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
  const pass = document.getElementById('login-pass').value;
  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.textContent = 'Đang xác thực...';

  try {
    const data = await callApi({ action: 'verify', password: pass });
    state.isAdmin = true;
    state.adminToken = data.token;
    state.adminFeatures = data.features || { ai: false, githubSync: false, driveUpload: true };
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        token: data.token,
        features: state.adminFeatures
      }));
    } catch {}
    closeModal();
    render();
    showToast('Đăng nhập quản trị thành công');
  } catch (err) {
    showToast(err.message || 'Sai mật khẩu hoặc lỗi kết nối');
    btn.disabled = false;
    btn.textContent = 'Đăng nhập';
  }
}

function logoutAdmin(silent = false) {
  state.isAdmin = false;
  state.adminToken = '';
  state.adminFeatures = { ai: false, githubSync: false, driveUpload: false };
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
  render();
  if (!silent) showToast('Đã đăng xuất');
}

function openPostModal(editId = '') {
  const existing = editId ? ITEMS.find(x => x.id === editId) : null;
  const initTabId = existing
    ? (TABS.find(t => t.topics.some(tp => tp.id === existing.topic))?.id || state.activeTab)
    : state.activeTab;
  const initTopicId = existing ? existing.topic : state.activeTopic;
  const initLinks = existing && existing.links.length ? existing.links : [{ label: '', url: '' }];
  const initTargets = existing ? (existing.targetCodes || []) : [];

  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">${existing ? 'Cập nhật bài đăng' : 'Đăng bài thông tin mới'}</h2>
          <p class="modal-sub">Lưu trực tiếp vào Google Sheets &amp; tự đồng bộ data.json lên GitHub (nếu đã cấu hình GITHUB_TOKEN).</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>

      <div class="ai-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <span class="field-label" style="margin:0;color:#5B21B6">✨ Trợ lý Gemini điền tự động từ văn bản thô</span>
          <button type="button" id="ai-extract-btn" onclick="handleAiExtractPost()" class="btn btn-sm btn-violet">Phân tích &amp; điền form</button>
        </div>
        <textarea id="ai-raw-text" rows="2" placeholder="Dán trích yếu / nội dung công văn, thông báo thu hồi, thông tư... rồi bấm 'Phân tích & điền form'" class="field-textarea" style="background:#FFF"></textarea>
      </div>

      <form onsubmit="handleSavePost(event, '${editId}')" class="form-stack">
        <div class="form-grid-2">
          <div>
            <label class="field-label">Danh mục chính</label>
            <select id="pf-tab" onchange="updatePostTopicOptions()" class="field-select">
              ${TABS.map(t => `<option value="${t.id}" ${t.id === initTabId ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">Đề mục *</label>
            <select id="pf-topic" required class="field-select"></select>
          </div>
        </div>

        <div>
          <label class="field-label">Tiêu đề *</label>
          <input id="pf-title" type="text" required value="${escapeHtml(existing?.title || '')}" placeholder="Tên văn bản, thông báo hoặc hướng dẫn..." class="field-input" />
        </div>

        <div class="form-grid-3">
          <div>
            <label class="field-label">Mã / Số hiệu</label>
            <input id="pf-code" type="text" value="${escapeHtml(existing?.code || '')}" placeholder="VD: TT 18/2026" class="field-input" />
          </div>
          <div>
            <label class="field-label">Ngày / Hiệu lực</label>
            <input id="pf-date" type="text" value="${escapeHtml(existing?.date || '')}" placeholder="VD: 15/01/2027" class="field-input" />
          </div>
          <div>
            <label class="field-label">Nhãn ngắn</label>
            <input id="pf-tag" type="text" value="${escapeHtml(existing?.tag || '')}" placeholder="VD: Mới nhất" class="field-input" />
          </div>
        </div>

        <div>
          <label class="field-label">Đối tượng áp dụng (hiển thị chữ)</label>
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
          <textarea id="pf-summary" rows="2" placeholder="1–2 câu tóm lược hiển thị ngoài danh sách..." class="field-textarea">${escapeHtml(existing?.summary || '')}</textarea>
        </div>

        <div>
          <label class="field-label">Nội dung chi tiết</label>
          <textarea id="pf-detail" rows="3" placeholder="Điểm lưu ý chính..." class="field-textarea">${escapeHtml(existing?.detail || '')}</textarea>
        </div>

        <div class="links-editor-box">
          <div class="links-editor-head">
            <span class="field-label" style="margin:0">Link tài liệu (Google Drive / Website)</span>
            <div style="display:flex;gap:10px;align-items:center">
              <label class="link-add-btn" style="cursor:pointer">
                📎 Tải file lên Drive
                <input type="file" id="pf-upload-doc" class="hidden" onchange="handleUploadPublicDoc(this)" />
              </label>
              <button type="button" onclick="addLinkRow()" class="link-add-btn">+ Thêm dòng link</button>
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
  `);

  updatePostTopicOptions(initTopicId);
  initLinks.forEach(l => addLinkRow(l.label, l.url));
}

function updatePostTopicOptions(selectedTopicId = '') {
  const tabId = document.getElementById('pf-tab').value;
  const tabObj = TABS.find(t => t.id === tabId) || TABS[0];
  document.getElementById('pf-topic').innerHTML = tabObj.topics.map(tp =>
    `<option value="${tp.id}" ${tp.id === selectedTopicId ? 'selected' : ''}>${escapeHtml(tp.title)}</option>`
  ).join('');
}

function addLinkRow(label = '', url = '') {
  const wrap = document.getElementById('pf-links-wrap');
  const div = document.createElement('div');
  div.className = 'link-row';
  div.innerHTML = `
    <input type="text" data-lf="label" value="${escapeHtml(label)}" placeholder="Tên nút (VD: PDF Drive)" class="field-input" style="background:#FFF" />
    <input type="url" data-lf="url" value="${escapeHtml(url)}" placeholder="https://drive.google.com/... hoặc https://..." class="field-input" style="background:#FFF" />
    <button type="button" onclick="this.parentElement.remove()" class="link-del-btn" title="Xóa dòng">&times;</button>
  `;
  wrap.appendChild(div);
}

async function handleAiExtractPost() {
  const rawText = document.getElementById('ai-raw-text').value.trim();
  if (!rawText) {
    showToast('Hãy dán nội dung văn bản vào ô phía trên trước');
    return;
  }
  const btn = document.getElementById('ai-extract-btn');
  btn.disabled = true;
  btn.textContent = 'Đang trích xuất...';

  try {
    const data = await callApi({
      action: 'aiExtractPost',
      token: state.adminToken,
      rawText,
      availableTopics: TABS.flatMap(t => t.topics.map(tp => ({ tabId: t.id, topicId: tp.id, title: tp.title })))
    });
    const ex = data.extracted || {};
    if (ex.tabId && TABS.some(t => t.id === ex.tabId)) {
      document.getElementById('pf-tab').value = ex.tabId;
      updatePostTopicOptions(ex.topicId || '');
    }
    if (ex.title) document.getElementById('pf-title').value = ex.title;
    if (ex.code) document.getElementById('pf-code').value = ex.code;
    if (ex.date) document.getElementById('pf-date').value = ex.date;
    if (ex.tag) document.getElementById('pf-tag').value = ex.tag;
    if (ex.target) document.getElementById('pf-target').value = ex.target;
    if (ex.summary) document.getElementById('pf-summary').value = ex.summary;
    if (ex.detail) document.getElementById('pf-detail').value = ex.detail;
    if (Array.isArray(ex.targetCodes)) {
      document.querySelectorAll('input[name="pf-tc"]').forEach(cb => {
        cb.checked = ex.targetCodes.includes(cb.value);
      });
    }
    showToast('AI đã điền sẵn thông tin, vui lòng rà soát lại trước khi lưu');
  } catch (err) {
    showToast(err.message || 'Không trích xuất được (kiểm tra GEMINI_API_KEY trong Code.gs)');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Phân tích & điền form';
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
    addLinkRow(file.name.replace(/\.[^.]+$/, ''), data.url);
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
      showToast('Link tài liệu phải bắt đầu bằng https:// hoặc http://');
      return;
    }
    links.push({ label: label || 'Mở tài liệu', url: cleanUrl });
  }

  const targetCodes = Array.from(document.querySelectorAll('input[name="pf-tc"]:checked')).map(cb => cb.value);
  const item = {
    id: editId || `p_${Date.now()}`,
    topic: document.getElementById('pf-topic').value,
    code: document.getElementById('pf-code').value.trim(),
    date: document.getElementById('pf-date').value.trim(),
    tag: document.getElementById('pf-tag').value.trim(),
    title: document.getElementById('pf-title').value.trim(),
    summary: document.getElementById('pf-summary').value.trim(),
    target: document.getElementById('pf-target').value.trim(),
    targetCodes,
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
    saveLocalDataCache();

    state.activeTab = document.getElementById('pf-tab').value;
    state.activeTopic = item.topic;
    state.expandedItems[item.id] = true;
    syncHash(item.id);
    closeModal();
    render();
    showToast(data.githubSynced ? 'Đã lưu & đồng bộ data.json lên GitHub' : 'Đã lưu lên Google Sheets');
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
    saveLocalDataCache();
    render();
    showToast('Đã xóa bài đăng');
  } catch (err) {
    showToast(err.message || 'Không thể xóa bài đăng');
  }
}

// ---------- QUẢN LÝ KỲ BÁO CÁO ----------
function openPeriodModal(editId = '') {
  const existing = editId ? REPORT_PERIODS.find(p => p.id === editId) : null;
  const initTypes = existing ? existing.targetTypes : ['nha_thuoc'];

  openModal(`
    <div class="anim-in modal-card">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">${existing ? 'Sửa kỳ báo cáo' : 'Tạo kỳ báo cáo mới'}</h2>
          <p class="modal-sub">Kỳ báo cáo sẽ hiển thị ngay tại tab Báo cáo kèm đếm ngược hạn nộp.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <form onsubmit="handleSavePeriod(event, '${editId}')" class="form-stack">
        <div>
          <label class="field-label">Tên kỳ báo cáo *</label>
          <input id="pr-title" type="text" required value="${escapeHtml(existing?.title || '')}" placeholder="VD: Báo cáo KSĐB Quý I/2027" class="field-input" />
        </div>
        <div class="form-grid-3">
          <div>
            <label class="field-label">Tần suất</label>
            <input id="pr-freq" type="text" value="${escapeHtml(existing?.frequency || 'Quý')}" placeholder="Tháng / Quý / Năm / Đột xuất" class="field-input" />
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
          <label class="field-label">Đối tượng phải nộp</label>
          <div class="checkbox-grid">
            ${ROLE_OPTIONS.filter(r => r.id !== 'all' && r.id !== 'qlnn').map(r => `
              <label class="check-pill">
                <input type="checkbox" name="pr-tt" value="${r.id}" ${initTypes.includes(r.id) ? 'checked' : ''} />
                <span>${escapeHtml(r.label)}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div>
          <label class="field-label">Link tải biểu mẫu chuẩn (Google Drive / Website)</label>
          <input id="pr-tpl" type="url" value="${escapeHtml(existing?.templateUrl || '')}" placeholder="https://..." class="field-input" />
        </div>
        <div>
          <label class="field-label">Hướng dẫn ngắn</label>
          <textarea id="pr-desc" rows="2" class="field-textarea">${escapeHtml(existing?.description || '')}</textarea>
        </div>
        <div class="modal-foot">
          ${existing ? `<button type="button" onclick="deletePeriod('${existing.id}')" class="btn btn-danger-soft" style="margin-right:auto">Xóa kỳ này</button>` : ''}
          <button type="button" onclick="closeModal()" class="btn btn-outline">Hủy</button>
          <button id="pr-save-btn" type="submit" class="btn btn-amber">${existing ? 'Lưu cập nhật' : 'Tạo kỳ báo cáo'}</button>
        </div>
      </form>
    </div>
  `);
}

async function handleSavePeriod(e, editId) {
  e.preventDefault();
  const targetTypes = Array.from(document.querySelectorAll('input[name="pr-tt"]:checked')).map(cb => cb.value);
  const period = {
    id: editId || `bc_${Date.now()}`,
    title: document.getElementById('pr-title').value.trim(),
    frequency: document.getElementById('pr-freq').value.trim() || 'Định kỳ',
    deadline: document.getElementById('pr-deadline').value,
    status: document.getElementById('pr-status').value,
    targetTypes,
    templateUrl: sanitizeUrl(document.getElementById('pr-tpl').value),
    description: document.getElementById('pr-desc').value.trim()
  };

  const btn = document.getElementById('pr-save-btn');
  btn.disabled = true;
  btn.textContent = 'Đang lưu...';
  try {
    await callApi({ action: 'upsertPeriod', token: state.adminToken, period });
    const idx = REPORT_PERIODS.findIndex(p => p.id === period.id);
    if (idx >= 0) REPORT_PERIODS[idx] = period;
    else REPORT_PERIODS.unshift(period);
    saveLocalDataCache();
    state.activeTab = 'baocao';
    closeModal();
    render();
    showToast('Đã lưu kỳ báo cáo');
  } catch (err) {
    showToast(err.message || 'Không thể lưu kỳ báo cáo');
    btn.disabled = false;
    btn.textContent = editId ? 'Lưu cập nhật' : 'Tạo kỳ báo cáo';
  }
}

async function deletePeriod(periodId) {
  if (!confirm('Xóa kỳ báo cáo này?')) return;
  try {
    await callApi({ action: 'deletePeriod', token: state.adminToken, id: periodId });
    REPORT_PERIODS = REPORT_PERIODS.filter(p => p.id !== periodId);
    saveLocalDataCache();
    closeModal();
    render();
    showToast('Đã xóa kỳ báo cáo');
  } catch (err) {
    showToast(err.message || 'Lỗi xóa kỳ báo cáo');
  }
}

// ---------- ĐỐI SOÁT & DUYỆT BÁO CÁO (ADMIN) ----------
async function openAdminReportsModal() {
  if (!SITE_CONFIG.API_URL) {
    showToast('Chưa cấu hình API_URL');
    return;
  }
  const periodOptions = `<option value="">-- Tất cả kỳ báo cáo --</option>` +
    REPORT_PERIODS.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.title)}</option>`).join('');

  openModal(`
    <div class="anim-in modal-card modal-lg">
      <div class="modal-head">
        <div>
          <h2 class="modal-title">Đối soát tình hình nộp báo cáo</h2>
          <p class="modal-sub">Xem danh sách cơ sở đã nộp, mở file Drive, duyệt/yêu cầu bổ sung và gửi email nhắc hạn cơ sở chưa nộp.</p>
        </div>
        <button type="button" onclick="closeModal()" class="modal-close">&times;</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px">
        <select id="adm-period-filter" onchange="loadAdminSubmissions()" class="field-select" style="max-width:360px">${periodOptions}</select>
        <button type="button" onclick="loadAdminSubmissions()" class="btn btn-sm btn-outline">Tải lại</button>
        <button type="button" onclick="handleSendReminders()" class="btn btn-sm btn-amber">📧 Gửi email nhắc hạn chưa nộp</button>
      </div>
      <div id="adm-reports-body"><div class="empty-box"><div class="spinner"></div>Đang tải dữ liệu từ Google Sheets...</div></div>
    </div>
  `, true);

  await loadAdminSubmissions();
}

async function loadAdminSubmissions() {
  const body = document.getElementById('adm-reports-body');
  const periodId = document.getElementById('adm-period-filter')?.value || '';
  if (!body) return;
  body.innerHTML = `<div class="empty-box"><div class="spinner"></div>Đang tải danh sách báo cáo...</div>`;

  try {
    const data = await callApi({ action: 'listAdminSubmissions', token: state.adminToken, periodId });
    const subs = data.submissions || [];
    const missing = data.missingEntities || [];

    body.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;font-size:12px">
        <span class="badge badge-due-ok">Đã nộp: ${subs.length}</span>
        <span class="badge badge-due-urgent">Chưa nộp (theo danh bạ): ${missing.length}</span>
      </div>
      <div class="table-wrap" style="max-height:360px;overflow-y:auto">
        <table class="data-table">
          <thead>
            <tr><th>Mã biên nhận</th><th>Cơ sở</th><th>Kỳ báo cáo</th><th>Tệp Drive</th><th>Trạng thái &amp; Duyệt</th></tr>
          </thead>
          <tbody>
            ${subs.length ? subs.map(s => `
              <tr>
                <td><strong>${escapeHtml(s.receiptId)}</strong><br><small style="color:var(--muted)">${escapeHtml(s.submittedAt)}</small></td>
                <td><strong>${escapeHtml(s.entityName)}</strong><br><small>${escapeHtml(s.entityId)} · ${escapeHtml(s.phone || '')}</small>${s.note ? `<div style="font-size:11px;color:var(--muted);margin-top:2px">${escapeHtml(s.note)}</div>` : ''}</td>
                <td>${escapeHtml(s.periodTitle)}</td>
                <td>${s.driveFileUrl ? `<a href="${escapeHtml(s.driveFileUrl)}" target="_blank" rel="noopener noreferrer" class="doc-link is-drive">Mở file</a>` : 'Không có'}</td>
                <td>
                  <select onchange="handleReviewSubmission('${escapeHtml(s.receiptId)}', this.value)" class="field-select" style="padding:4px 8px;font-size:11.5px">
                    ${['Đã tiếp nhận', 'Đã duyệt', 'Yêu cầu bổ sung'].map(st => `<option value="${st}" ${s.reviewStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:18px">Chưa có báo cáo nào được nộp trong kỳ đã chọn.</td></tr>`}
          </tbody>
        </table>
      </div>
      ${missing.length ? `
        <div style="margin-top:12px">
          <div class="field-label">Cơ sở trong danh bạ (sheet Entities) chưa nộp kỳ này:</div>
          <div style="font-size:11.5px;color:var(--ink-2);background:var(--surface-soft);padding:10px;border-radius:10px;border:1px solid var(--border)">
            ${missing.map(m => `${escapeHtml(m.name)} (${escapeHtml(m.entityId)}${m.email ? ' · ' + escapeHtml(m.email) : ''})`).join(' · ')}
          </div>
        </div>
      ` : ''}
    `;
  } catch (err) {
    body.innerHTML = `<div class="empty-box">${escapeHtml(err.message || 'Không tải được dữ liệu đối soát')}</div>`;
  }
}

async function handleReviewSubmission(receiptId, reviewStatus) {
  let adminNote = '';
  if (reviewStatus === 'Yêu cầu bổ sung') {
    adminNote = prompt('Nhập lý do / nội dung cần cơ sở bổ sung:') || '';
  }
  try {
    await callApi({ action: 'reviewSubmission', token: state.adminToken, receiptId, reviewStatus, adminNote });
    showToast(`Đã cập nhật ${receiptId}: ${reviewStatus}`);
  } catch (err) {
    showToast(err.message || 'Không thể cập nhật trạng thái');
  }
}

async function handleSendReminders() {
  const periodId = document.getElementById('adm-period-filter')?.value || '';
  if (!periodId) {
    showToast('Vui lòng chọn 1 kỳ báo cáo cụ thể để gửi email nhắc hạn');
    return;
  }
  if (!confirm('Gửi email nhắc nộp báo cáo tới các cơ sở trong danh bạ chưa nộp kỳ này?')) return;
  try {
    const data = await callApi({ action: 'sendDeadlineReminders', token: state.adminToken, periodId });
    showToast(`Đã gửi email nhắc hạn tới ${data.sentCount || 0} cơ sở`);
  } catch (err) {
    showToast(err.message || 'Lỗi gửi email nhắc hạn');
  }
}

function exportDataJsonFile() {
  const payload = {
    version: '2.0',
    updatedAt: new Date().toISOString(),
    meta: SITE_META,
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
// 9. TIỆN ÍCH API & HỖ TRỢ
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
  }, 2800);
}

// =========================================================================
// 10. KHỞI TẠO ỨNG DỤNG
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
  applyRouteFromHash();

  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (saved && saved.token && SITE_CONFIG.API_URL) {
      state.isAdmin = true;
      state.adminToken = saved.token;
      state.adminFeatures = saved.features || state.adminFeatures;
    }
  } catch {}

  render();
  loadData(false);

  const params = new URLSearchParams(location.search);
  if (params.get('admin') === '1' && !state.isAdmin) {
    openLoginModal();
  }

  window.addEventListener('hashchange', () => {
    applyRouteFromHash();
    render();
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const inp = window.innerWidth >= 768
        ? document.getElementById('search-desktop')
        : document.getElementById('search-mobile');
      if (inp) inp.focus();
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      if (!state.isAdmin) openLoginModal();
    }
    if (e.key === 'Escape') closeModal();
  });
});
