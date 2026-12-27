/**
 * ============================================================================
 * PORTAL GOOGLE APPS SCRIPT - CỔNG THÔNG TIN NGHIỆP VỤ DƯỢC SỞ Y TẾ THÁI NGUYÊN
 * - Kết nối chỉ đọc tới thư mục Hệ thống Báo cáo sẵn có (REPORT_PARENT_FOLDER_ID)
 * - Quản lý động: Tiêu đề/Giao diện (Settings), Tab & Danh mục (Structure), Bài đăng, Đợt báo cáo
 * - Tự động cập nhật Sơ đồ Google Sheet & xuất bản sao .xlsx theo ngày giờ lên Drive
 * - Tích hợp Gemini NĐ 30/2020/NĐ-CP từ Link / Văn bản gốc / PDF + Đồng bộ data.json lên GitHub
 * ============================================================================
 */

const CONFIG_KEYS = {
  ADMIN_PASSWORD: 'ADMIN_PASSWORD',
  GEMINI_API_KEY: 'GEMINI_API_KEY',
  GEMINI_MODEL: 'GEMINI_MODEL', // Mặc định tối ưu: gemini-3.5-flash-lite (500 RPD, 15 RPM)
  GITHUB_TOKEN: 'GITHUB_TOKEN',
  GITHUB_REPO: 'GITHUB_REPO',   // Mặc định: quanlyduoc19/quanlyduoc19.github.io
  GITHUB_BRANCH: 'GITHUB_BRANCH', // Mặc định: main
  GAS_API_URL: 'GAS_API_URL',     // URL Web App QLD19_Backend (.../exec)
  REPORT_APP_URL: 'REPORT_APP_URL', // URL Web App Hệ thống Báo cáo đang chạy
  SPREADSHEET_ID: 'SPREADSHEET_ID',
  ROOT_FOLDER_ID: 'ROOT_FOLDER_ID',
  PUBLIC_FOLDER_ID: 'PUBLIC_FOLDER_ID',
  ARCHIVE_FOLDER_ID: 'ARCHIVE_FOLDER_ID',
  DIAGRAM_SHEET_ID: 'DIAGRAM_SHEET_ID',
  REPORT_PARENT_FOLDER_ID: 'REPORT_PARENT_FOLDER_ID' // ID thư mục gốc chứa các đợt báo cáo đang chạy
};

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.8-flash',
  'gemini-3.6-flash'
];

const SHEET_NAMES = {
  SETTINGS: 'Settings',
  STRUCTURE: 'Structure',
  POSTS: 'Posts',
  PERIODS: 'ReportPeriods',
  AI_KB: 'AIKnowledge',
  LOGS: 'AuditLogs'
};

const HEADERS = {
  [SHEET_NAMES.SETTINGS]: ['key', 'value'],
  [SHEET_NAMES.STRUCTURE]: ['tabId', 'tabLabel', 'tabColor', 'iconKey', 'tabOrder', 'visible', 'topicsJson'],
  [SHEET_NAMES.POSTS]: ['id', 'slug', 'topic', 'docType', 'code', 'issuer', 'issuedDate', 'date', 'tag', 'title', 'legalCitations', 'summary', 'target', 'targetCodes', 'detail', 'linksJson', 'updatedAt'],
  [SHEET_NAMES.PERIODS]: ['id', 'slug', 'title', 'frequency', 'targetTypes', 'deadline', 'dispatchCode', 'dispatchTitle', 'dispatchUrl', 'linkedPostId', 'reportSheetId', 'reporterUrl', 'templateUrl', 'instructions', 'status', 'registeredCount', 'completedCount', 'updatedAt'],
  [SHEET_NAMES.AI_KB]: ['id', 'topic', 'question', 'answer', 'sourceRef'],
  [SHEET_NAMES.LOGS]: ['timestamp', 'actor', 'action', 'detail']
};

/**
 * CHẠY 1 LẦN ĐẦU TIÊN TRONG APPS SCRIPT EDITOR:
 * Tạo Google Sheets CSDL, các thư mục Drive và nạp dữ liệu khởi tạo từ data.json.
 */
function setupDatabase() {
  const props = PropertiesService.getScriptProperties();
  const ss = getSpreadsheet_();

  Object.keys(HEADERS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.appendRow(HEADERS[name]);
      sh.getRange(1, 1, 1, HEADERS[name].length).setFontWeight('bold').setBackground('#EFF6FF');
      sh.setFrozenRows(1);
    } else if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS[name]);
    }
  });

  ensureDriveFolders_();

  if (!props.getProperty(CONFIG_KEYS.GITHUB_REPO)) {
    props.setProperty(CONFIG_KEYS.GITHUB_REPO, 'quanlyduoc19/quanlyduoc19.github.io');
  }
  if (!props.getProperty(CONFIG_KEYS.GITHUB_BRANCH)) {
    props.setProperty(CONFIG_KEYS.GITHUB_BRANCH, 'main');
  }
  const currentModel = props.getProperty(CONFIG_KEYS.GEMINI_MODEL);
  if (!currentModel || currentModel === 'gemini-2.5-flash') {
    props.setProperty(CONFIG_KEYS.GEMINI_MODEL, DEFAULT_GEMINI_MODEL);
  }

  seedFromRemoteDataJsonIfEmpty_();
  try { syncConfigJsonToGitHub_('', ''); } catch (e) { Logger.log('Bỏ qua sync config.json: ' + e); }
  Logger.log('Khởi tạo Portal thành công! Spreadsheet ID: ' + ss.getId());
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'data';
  if (action === 'ping') {
    return jsonResponse_({ ok: true, status: 'ready', time: new Date().toISOString() });
  }
  if (action === 'data') {
    return jsonResponse_(buildPublicPayload_());
  }
  return jsonResponse_({ ok: false, error: 'Unsupported GET action' });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    const action = String(body.action || '').trim();

    switch (action) {
      case 'verify':
        return jsonResponse_(handleVerify_(body));

      case 'checkReportUnitStatus':
        return jsonResponse_(handleCheckReportUnitStatus_(body));

      case 'askAI':
        return jsonResponse_(handleAskAI_(body));

      // Các tác vụ quản trị
      case 'saveSiteSettings':
        requireAdmin_(body.token);
        return jsonResponse_(handleSaveSiteSettings_(body.siteSettings));

      case 'saveStructure':
        requireAdmin_(body.token);
        return jsonResponse_(handleSaveStructure_(body.tabs));

      case 'upsert':
        requireAdmin_(body.token);
        return jsonResponse_(handleUpsertPost_(body.item));

      case 'delete':
        requireAdmin_(body.token);
        return jsonResponse_(handleDeletePost_(body.id));

      case 'upsertPeriod':
        requireAdmin_(body.token);
        return jsonResponse_(handleUpsertPeriod_(body.period));

      case 'deletePeriod':
        requireAdmin_(body.token);
        return jsonResponse_(handleDeletePeriod_(body.id));

      case 'discoverReportCycles':
        requireAdmin_(body.token);
        return jsonResponse_(handleDiscoverReportCycles_());

      case 'refreshReportStats':
        requireAdmin_(body.token);
        return jsonResponse_(handleRefreshReportStats_());

      case 'uploadPublicDoc':
        requireAdmin_(body.token);
        return jsonResponse_(handleUploadPublicDoc_(body));

      case 'aiExtractPost':
        requireAdmin_(body.token);
        return jsonResponse_(handleAiExtractPost_(body));

      case 'archiveDiagram':
        requireAdmin_(body.token);
        return jsonResponse_(handleArchiveDiagram_(true));

      case 'syncConfigGitHub':
        requireAdmin_(body.token);
        return jsonResponse_({
          ok: true,
          githubSynced: syncConfigJsonToGitHub_(body.apiUrl, body.reportAppUrl)
        });

      default:
        return jsonResponse_({ ok: false, error: 'Hành động không hợp lệ: ' + action });
    }
  } catch (err) {
    if (err && err.code === 'UNAUTHORIZED') {
      return jsonResponse_({ ok: false, errorCode: 'UNAUTHORIZED', error: err.message });
    }
    return jsonResponse_({ ok: false, error: (err && err.message) || String(err) });
  }
}

// ============================================================================
// 1. XÁC THỰC TOKEN NGẮN HẠN
// ============================================================================
function handleVerify_(body) {
  const props = PropertiesService.getScriptProperties();
  const savedPass = props.getProperty(CONFIG_KEYS.ADMIN_PASSWORD);
  if (!savedPass) {
    throw new Error('Chưa cài ADMIN_PASSWORD trong Script Properties.');
  }
  const inputPass = String(body.password || '');
  if (!constantTimeEqual_(inputPass, savedPass)) {
    writeAuditLog_('anonymous', 'login_failed', 'Sai mật khẩu');
    throw new Error('Mật khẩu quản trị không đúng.');
  }

  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('adm_' + token, '1', 21600); // 6 giờ
  writeAuditLog_('admin', 'login_success', 'Cấp token phiên');

  return {
    ok: true,
    token,
    features: {
      ai: !!props.getProperty(CONFIG_KEYS.GEMINI_API_KEY),
      githubSync: !!props.getProperty(CONFIG_KEYS.GITHUB_TOKEN),
      driveUpload: true,
      reportFolderRead: !!props.getProperty(CONFIG_KEYS.REPORT_PARENT_FOLDER_ID)
    }
  };
}

function requireAdmin_(token) {
  const t = String(token || '').trim();
  const valid = t && CacheService.getScriptCache().get('adm_' + t) === '1';
  if (!valid) {
    const err = new Error('Phiên đăng nhập đã hết hạn hoặc không hợp lệ.');
    err.code = 'UNAUTHORIZED';
    throw err;
  }
}

function constantTimeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

// ============================================================================
// 2. CÀI ĐẶT GIAO DIỆN & QUẢN LÝ TAB / DANH MỤC ĐỘNG
// ============================================================================
function handleSaveSiteSettings_(siteSettings) {
  if (!siteSettings || !siteSettings.siteTitle) {
    throw new Error('Thiếu tiêu đề website.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SHEET_NAMES.SETTINGS);
    sh.clearContents();
    sh.appendRow(HEADERS[SHEET_NAMES.SETTINGS]);
    sh.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#EFF6FF');

    const rows = Object.keys(siteSettings).map(k => [k, String(siteSettings[k] ?? '')]);
    if (rows.length) {
      sh.getRange(2, 1, rows.length, 2).setValues(rows);
    }
    writeAuditLog_('admin', 'save_settings', siteSettings.siteTitle);
  } finally {
    lock.releaseLock();
  }

  try { handleArchiveDiagram_(false); } catch (e) { Logger.log('Archive skip: ' + e); }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

function handleSaveStructure_(tabs) {
  if (!Array.isArray(tabs) || !tabs.length) {
    throw new Error('Danh sách Tab không được rỗng.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SHEET_NAMES.STRUCTURE);
    sh.clearContents();
    sh.appendRow(HEADERS[SHEET_NAMES.STRUCTURE]);
    sh.getRange(1, 1, 1, HEADERS[SHEET_NAMES.STRUCTURE].length).setFontWeight('bold').setBackground('#EFF6FF');

    const rows = tabs.map((t, idx) => [
      String(t.id),
      String(t.label || ''),
      String(t.color || '#005C9C'),
      String(t.iconKey || 'book'),
      Number(t.order) || (idx + 1),
      t.visible !== false ? 'TRUE' : 'FALSE',
      JSON.stringify(Array.isArray(t.topics) ? t.topics : [])
    ]);
    if (rows.length) {
      sh.getRange(2, 1, rows.length, HEADERS[SHEET_NAMES.STRUCTURE].length).setValues(rows);
    }
    writeAuditLog_('admin', 'save_structure', tabs.length + ' tabs');
  } finally {
    lock.releaseLock();
  }

  try { handleArchiveDiagram_(true); } catch (e) { Logger.log('Archive error: ' + e); }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

// ============================================================================
// 3. CRUD BÀI ĐĂNG (NĐ 30) & ĐỢT BÁO CÁO
// ============================================================================
function handleUpsertPost_(item) {
  if (!item || !item.id || !item.title || !item.topic) {
    throw new Error('Thiếu thông tin bắt buộc của bài đăng.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SHEET_NAMES.POSTS);
    const now = new Date().toISOString();
    const rowData = [
      String(item.id),
      String(item.slug || ''),
      String(item.topic || ''),
      String(item.docType || ''),
      String(item.code || ''),
      String(item.issuer || ''),
      String(item.issuedDate || ''),
      String(item.date || ''),
      String(item.tag || ''),
      String(item.title || ''),
      String(item.legalCitations || ''),
      String(item.summary || ''),
      String(item.target || ''),
      Array.isArray(item.targetCodes) ? item.targetCodes.join(',') : String(item.targetCodes || ''),
      String(item.detail || ''),
      JSON.stringify(Array.isArray(item.links) ? item.links : []),
      now
    ];
    upsertRowById_(sh, 1, String(item.id), rowData);
    writeAuditLog_('admin', 'upsert_post', item.id + ' - ' + item.title);
  } finally {
    lock.releaseLock();
  }
  try { handleArchiveDiagram_(false); } catch (e) { Logger.log('Archive skip: ' + e); }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

function handleDeletePost_(id) {
  const targetId = String(id || '').trim();
  if (!targetId) throw new Error('Thiếu mã bài đăng cần xóa.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    deleteRowById_(getSheet_(SHEET_NAMES.POSTS), 1, targetId);
    writeAuditLog_('admin', 'delete_post', targetId);
  } finally {
    lock.releaseLock();
  }
  try { handleArchiveDiagram_(false); } catch (e) { Logger.log('Archive skip: ' + e); }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

function handleUpsertPeriod_(period) {
  if (!period || !period.id || !period.title) {
    throw new Error('Thiếu thông tin đợt báo cáo.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SHEET_NAMES.PERIODS);
    const stats = period.stats || { registered: 0, completed: 0 };
    const rowData = [
      String(period.id),
      String(period.slug || period.id),
      String(period.title || ''),
      String(period.frequency || 'Định kỳ'),
      Array.isArray(period.targetTypes) ? period.targetTypes.join(',') : String(period.targetTypes || ''),
      String(period.deadline || ''),
      String(period.dispatchCode || ''),
      String(period.dispatchTitle || ''),
      String(period.dispatchUrl || ''),
      String(period.linkedPostId || ''),
      String(period.reportSheetId || ''),
      String(period.reporterUrl || ''),
      String(period.templateUrl || ''),
      String(period.instructions || ''),
      String(period.status || 'open'),
      Number(stats.registered || 0),
      Number(stats.completed || 0),
      new Date().toISOString()
    ];
    upsertRowById_(sh, 1, String(period.id), rowData);
    writeAuditLog_('admin', 'upsert_period', period.id);
  } finally {
    lock.releaseLock();
  }
  try { handleArchiveDiagram_(false); } catch (e) { Logger.log('Archive skip: ' + e); }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

function handleDeletePeriod_(id) {
  const targetId = String(id || '').trim();
  if (!targetId) throw new Error('Thiếu ID đợt báo cáo.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    deleteRowById_(getSheet_(SHEET_NAMES.PERIODS), 1, targetId);
    writeAuditLog_('admin', 'delete_period', targetId);
  } finally {
    lock.releaseLock();
  }
  try { handleArchiveDiagram_(false); } catch (e) { Logger.log('Archive skip: ' + e); }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

// ============================================================================
// 4. KẾT NỐI CHỈ ĐỌC VỚI HỆ THỐNG BÁO CÁO ĐANG CHẠY (REPORT_PARENT_FOLDER_ID)
// ============================================================================
function handleDiscoverReportCycles_() {
  const props = PropertiesService.getScriptProperties();
  const parentId = props.getProperty(CONFIG_KEYS.REPORT_PARENT_FOLDER_ID);
  if (!parentId) {
    throw new Error('Chưa cài REPORT_PARENT_FOLDER_ID trong Script Properties.');
  }

  const parentFolder = DriveApp.getFolderById(parentId);
  const folders = parentFolder.getFolders();
  const cycles = [];

  while (folders.hasNext()) {
    const sub = folders.next();
    if (sub.isTrashed()) continue;
    const files = sub.getFilesByType(MimeType.GOOGLE_SHEETS);
    while (files.hasNext()) {
      const f = files.next();
      if (f.isTrashed() || f.getName().indexOf('Theo dõi tiến độ') === -1) continue;
      try {
        const info = inspectTrackingSheet_(f.getId(), sub.getName());
        cycles.push(info);
      } catch (e) {
        Logger.log('Bỏ qua sheet ' + f.getName() + ': ' + e);
      }
    }
  }

  cycles.sort((a, b) => (a.isLocked === b.isLocked ? 0 : (a.isLocked ? 1 : -1)));
  return { ok: true, cycles };
}

function inspectTrackingSheet_(sheetId, folderName) {
  const ss = SpreadsheetApp.openById(sheetId);
  const ws = ss.getActiveSheet();
  const pairs = ws.getRange('Y1:Z9').getValues();
  const getMeta = (kw, fallbackIdx) => {
    for (let i = 0; i < pairs.length; i++) {
      if (String(pairs[i][0] || '').toLowerCase().indexOf(kw) !== -1) return pairs[i][1];
    }
    return pairs[fallbackIdx] ? pairs[fallbackIdx][1] : '';
  };

  const reporterUrl = String(getMeta('link đăng ký', 0) || '').trim();
  const reportName = String(getMeta('tên đợt báo cáo', 1) || folderName).trim();
  const hasInst = String(getMeta('áp dụng hướng dẫn', 2) || '').toLowerCase().trim() === 'có';
  const instructions = hasInst ? String(getMeta('nội dung hướng dẫn', 3) || '').trim() : '';
  const statusFlag = String(getMeta('trạng thái', 5) || '').trim();
  const reqIds = String(getMeta('id văn bản yêu cầu', 7) || '').split(',').map(s => s.trim()).filter(Boolean);

  let requestDocUrl = '';
  if (reqIds.length) {
    try { requestDocUrl = DriveApp.getFileById(reqIds[0]).getUrl(); } catch {}
  }

  const lastRow = ws.getLastRow();
  let registered = 0;
  let completed = 0;
  if (lastRow >= 2) {
    const rows = ws.getRange(2, 1, lastRow - 1, 8).getValues();
    rows.forEach(r => {
      const org = String(r[1] || '').trim();
      const st = String(r[7] || '').trim();
      if (!org && !st) return;
      registered++;
      if (st.indexOf('Đã hoàn thành') === 0) completed++;
    });
  }

  return {
    sheetId,
    folderName: folderName || '',
    reportName,
    reporterUrl,
    instructions,
    requestDocUrl,
    isLocked: statusFlag.toUpperCase() === 'ĐÃ KHÓA',
    registered,
    completed
  };
}

function handleRefreshReportStats_() {
  const sh = getSheet_(SHEET_NAMES.PERIODS);
  const periods = readSheetObjects_(SHEET_NAMES.PERIODS);
  periods.forEach((p, idx) => {
    if (!p.reportSheetId) return;
    try {
      const info = inspectTrackingSheet_(String(p.reportSheetId).trim(), p.title);
      const rowNum = idx + 2;
      sh.getRange(rowNum, 15).setValue(info.isLocked ? 'closed' : 'open');
      sh.getRange(rowNum, 16).setValue(info.registered);
      sh.getRange(rowNum, 17).setValue(info.completed);
      sh.getRange(rowNum, 18).setValue(new Date().toISOString());
    } catch (e) {
      Logger.log('Lỗi đọc tiến độ sheet ' + p.reportSheetId + ': ' + e);
    }
  });

  try { handleArchiveDiagram_(false); } catch {}
  syncDataJsonToGitHub_();
  return { ok: true, reportPeriods: buildPublicPayload_().reportPeriods };
}

/**
 * Tra cứu công khai đơn vị đã đăng ký / hoàn thành trong sheet Theo dõi tiến độ
 * Bảo mật: Chỉ cho phép truy vấn các sheetId nằm trong bảng ReportPeriods và CHỈ trả Tên đơn vị + Trạng thái.
 */
function handleCheckReportUnitStatus_(body) {
  const sheetId = String(body.sheetId || '').trim();
  const query = normalizeCompare_(body.query || '');
  if (!sheetId || query.length < 3) {
    throw new Error('Vui lòng nhập ít nhất 3 ký tự tên đơn vị.');
  }

  const allowedPeriods = readSheetObjects_(SHEET_NAMES.PERIODS);
  const isAllowed = allowedPeriods.some(p => String(p.reportSheetId || '').trim() === sheetId);
  if (!isAllowed) {
    throw new Error('Sheet báo cáo không nằm trong danh sách đợt đang quản lý.');
  }

  const ss = SpreadsheetApp.openById(sheetId);
  const ws = ss.getActiveSheet();
  const lastRow = ws.getLastRow();
  if (lastRow < 2) return { ok: true, results: [] };

  const rows = ws.getRange(2, 1, lastRow - 1, 9).getValues();
  const matched = [];
  for (let i = 0; i < rows.length; i++) {
    const orgName = String(rows[i][1] || '').trim();
    if (!orgName) continue;
    if (normalizeCompare_(orgName).indexOf(query) !== -1) {
      matched.push({
        orgName,
        regTime: formatCellValue_(rows[i][0]),
        status: String(rows[i][7] || 'Chưa nộp bản ký'),
        submitTime: formatCellValue_(rows[i][8])
      });
      if (matched.length >= 15) break;
    }
  }
  return { ok: true, results: matched };
}

// ============================================================================
// 5. LƯU TRỮ SƠ ĐỒ HỆ THỐNG LÊN GOOGLE SHEET & BẢN SAO .XLSX THEO NGÀY GIỜ
// ============================================================================
function handleArchiveDiagram_(exportXlsxCopy) {
  const props = PropertiesService.getScriptProperties();
  const folders = ensureDriveFolders_();
  const archiveFolder = DriveApp.getFolderById(folders.archiveFolderId);

  let diagramId = props.getProperty(CONFIG_KEYS.DIAGRAM_SHEET_ID);
  let ss;
  if (diagramId) {
    try { ss = SpreadsheetApp.openById(diagramId); } catch {}
  }
  if (!ss) {
    ss = SpreadsheetApp.create('SoDo_HeThong_QLD_ThaiNguyen');
    diagramId = ss.getId();
    props.setProperty(CONFIG_KEYS.DIAGRAM_SHEET_ID, diagramId);
    DriveApp.getFileById(diagramId).moveTo(archiveFolder);
  }

  const payload = buildPublicPayload_();
  const tabs = payload.tabs || [];
  const items = payload.items || [];
  const periods = payload.reportPeriods || [];

  // Sheet 1: Sơ đồ cây Tab -> Danh mục
  const shTree = getOrInitSheet_(ss, 'SoDo_CayDanhMuc', ['STT', 'Mã Tab', 'Tên Tab', 'Hiển thị', 'Mã Danh mục', 'Tên Danh mục', 'Mô tả danh mục', 'Số bài viết']);
  const treeRows = [];
  let stt = 1;
  tabs.forEach(t => {
    const tTopics = t.topics || [];
    if (!tTopics.length) {
      treeRows.push([stt++, t.id, t.label, t.visible ? 'Hiện' : 'Ẩn', '', '(Chưa có danh mục)', '', 0]);
    } else {
      tTopics.forEach(tp => {
        const count = items.filter(x => x.topic === tp.id).length;
        treeRows.push([stt++, t.id, t.label, t.visible ? 'Hiện' : 'Ẩn', tp.id, tp.title, tp.desc || '', count]);
      });
    }
  });
  replaceSheetRows_(shTree, treeRows);

  // Sheet 2: Danh sách văn bản / bài đăng
  const shPosts = getOrInitSheet_(ss, 'DanhSach_VanBan', ['ID', 'Slug', 'Tab / Danh mục', 'Loại VB', 'Số hiệu', 'Cơ quan BH', 'Ngày BH', 'Hiệu lực', 'Trích yếu', 'Viện dẫn NĐ 30', 'Đối tượng', 'Links']);
  const topicLookup = {};
  tabs.forEach(t => (t.topics || []).forEach(tp => { topicLookup[tp.id] = t.label + ' > ' + tp.title; }));
  const postRows = items.map(it => [
    it.id, it.slug, topicLookup[it.topic] || it.topic, it.docType, it.code,
    it.issuer, it.issuedDate, it.date, it.title, it.legalCitations,
    it.target, (it.links || []).map(l => l.label + ': ' + l.url).join('\n')
  ]);
  replaceSheetRows_(shPosts, postRows);

  // Sheet 3: Tổng hợp đợt báo cáo
  const shPeriods = getOrInitSheet_(ss, 'TongHop_DotBaoCao', ['ID', 'Slug ngắn', 'Tên đợt báo cáo', 'Tần suất', 'Hạn nộp', 'Công văn đôn đốc', 'Trạng thái', 'Đã ĐK', 'Hoàn thành', 'Sheet theo dõi', 'Link đăng ký']);
  const periodRows = periods.map(p => [
    p.id, '/baocao/' + p.slug, p.title, p.frequency, p.deadline,
    (p.dispatchCode ? p.dispatchCode + ' - ' : '') + (p.dispatchTitle || ''),
    p.status === 'closed' ? 'Đã đóng' : 'Đang mở',
    p.stats ? p.stats.registered : 0,
    p.stats ? p.stats.completed : 0,
    p.reportSheetId || '',
    p.reporterUrl || ''
  ]);
  replaceSheetRows_(shPeriods, periodRows);

  SpreadsheetApp.flush();

  let xlsxUrl = '';
  let xlsxName = '';
  if (exportXlsxCopy) {
    const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd_HHmmss');
    xlsxName = 'SoDo_HeThong_QLD_' + stamp + '.xlsx';
    const exportUrl = 'https://docs.google.com/spreadsheets/d/' + diagramId + '/export?format=xlsx';
    const res = UrlFetchApp.fetch(exportUrl, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true
    });
    if (res.getResponseCode() === 200) {
      const blob = res.getBlob().setName(xlsxName);
      const xlsxFile = archiveFolder.createFile(blob);
      xlsxUrl = xlsxFile.getUrl();
    } else {
      Logger.log('Export XLSX HTTP ' + res.getResponseCode());
    }
  }

  return {
    ok: true,
    sheetUrl: ss.getUrl(),
    xlsxUrl,
    xlsxName,
    folderUrl: archiveFolder.getUrl()
  };
}

function getOrInitSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#DBEAFE');
    sh.setFrozenRows(1);
  }
  return sh;
}

function replaceSheetRows_(sh, rows) {
  const lastRow = sh.getLastRow();
  if (lastRow > 1) {
    sh.getRange(2, 1, lastRow - 1, sh.getLastColumn()).clearContent();
  }
  if (rows && rows.length) {
    sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
}

// ============================================================================
// 6. TẢI TÀI LIỆU & GEMINI TRÍCH XUẤT CHUẨN NĐ 30/2020/NĐ-CP (LINK / TEXT / PDF)
// ============================================================================
function handleUploadPublicDoc_(body) {
  if (!body.fileBase64 || !body.fileName) {
    throw new Error('Thiếu dữ liệu tệp cần tải lên.');
  }
  const folders = ensureDriveFolders_();
  const folder = DriveApp.getFolderById(folders.publicFolderId);
  const bytes = Utilities.base64Decode(body.fileBase64);
  const safeName = sanitizeFileName_(body.fileName);
  const blob = Utilities.newBlob(bytes, body.mimeType || 'application/octet-stream', safeName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  writeAuditLog_('admin', 'upload_public_doc', safeName + ' (' + file.getId() + ')');
  return { ok: true, url: file.getUrl(), fileId: file.getId() };
}

function handleAiExtractPost_(body) {
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty(CONFIG_KEYS.GEMINI_API_KEY);
  if (!apiKey) {
    throw new Error('Chưa cấu hình GEMINI_API_KEY trong Script Properties.');
  }
  const model = resolvePrimaryGeminiModel_(props);
  const parts = [];

  const promptHeader = [
    'Bạn là chuyên viên văn thư & quản lý nhà nước ngành Dược - Mỹ phẩm tại Việt Nam.',
    'Hãy phân tích tài liệu được cung cấp và trích xuất thành ĐÚNG 1 JSON OBJECT theo chuẩn thể thức Nghị định 30/2020/NĐ-CP với các khóa sau:',
    '- tabId: chọn 1 tabId phù hợp nhất từ danh sách: ' + JSON.stringify(body.availableTopics || []),
    '- topicId: chọn 1 topicId phù hợp nhất trong danh sách trên',
    '- docType: Loại văn bản (VD: Luật, Nghị định, Thông tư, Quyết định, Công văn, Thông báo, Hướng dẫn)',
    '- code: Số và ký hiệu chuẩn NĐ 30 (VD: 163/2025/NĐ-CP, 120/SYT-NVD)',
    '- issuer: Tên cơ quan ban hành văn bản',
    '- issuedDate: Ngày ban hành (dd/mm/yyyy)',
    '- effectiveDate: Ngày có hiệu lực hoặc mốc hạn xử lý',
    '- tag: Nhãn ngắn 1-3 từ (VD: Đôn đốc, Khẩn, Mới nhất, Thu hồi)',
    '- slug: chuỗi không dấu viết thường dùng cho URL ngắn (VD: cong-van-120-syt-nvd)',
    '- title: Trích yếu nội dung văn bản chuẩn hành chính (VD: Về việc...)',
    '- legalCitations: Viện dẫn các văn bản căn cứ pháp lý và văn bản liên quan (sửa đổi, bổ sung, thay thế) theo NĐ 30',
    '- target: Đối tượng áp dụng / Nơi nhận (VD: Các cơ sở kinh doanh dược, CSKBCB, Cơ sở mỹ phẩm)',
    '- targetCodes: mảng các mã phù hợp trong ["nha_thuoc", "ban_buon", "cskbcb", "my_pham", "qlnn"]',
    '- summary: 1-2 câu tóm tắt nội dung chính',
    '- detail: Các điểm yêu cầu thực hiện trọng tâm, chia gạch đầu dòng rõ ràng (chỉ lấy thông tin có trong văn bản)',
    '- reportRequirement: object gồm { hasRequirement: boolean, frequency: string, deadline: string (YYYY-MM-DD hoặc rỗng), instructions: string } nếu văn bản có yêu cầu/đôn đốc nộp báo cáo.',
    '',
    'Chỉ trả về JSON hợp lệ. Tuyệt đối KHÔNG tự bịa số hiệu hoặc nội dung không có trong tài liệu.'
  ].join('\n');

  parts.push({ text: promptHeader });

  // Đính kèm tệp trực tiếp nếu Admin tải PDF/Ảnh lên
  if (body.fileBase64) {
    parts.push({
      inlineData: {
        mimeType: body.fileMime || 'application/pdf',
        data: body.fileBase64
      }
    });
  }

  // Đọc từ URL (Drive / Docs / Web công khai) nếu Admin gửi Link
  const sourceUrl = String(body.sourceUrl || '').trim();
  if (sourceUrl) {
    const fetched = fetchSourceFromUrl_(sourceUrl);
    if (fetched.inlineData) {
      parts.push({ inlineData: fetched.inlineData });
    } else if (fetched.text) {
      parts.push({ text: '\nNỘI DUNG ĐỌC TỪ LINK (' + sourceUrl + '):\n' + fetched.text });
    }
  }

  if (body.rawText) {
    parts.push({ text: '\nVĂN BẢN GỐC ĐƯỢC DÁN:\n' + String(body.rawText).slice(0, 40000) });
  }

  const jsonText = callGeminiWithFallback_(apiKey, model, parts, true);
  const extracted = JSON.parse(jsonText);
  return { ok: true, extracted };
}

function fetchSourceFromUrl_(url) {
  // 1. Nhận diện link Google Docs / Sheets / Drive
  const driveIdMatch = url.match(/\/d\/([a-zA-Z0-9_-]{20,})/) || url.match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  if (/docs\.google\.com\/document/i.test(url) && driveIdMatch) {
    const docText = DocumentApp.openById(driveIdMatch[1]).getBody().getText();
    return { text: docText.slice(0, 40000) };
  }
  if (/drive\.google\.com/i.test(url) && driveIdMatch) {
    const file = DriveApp.getFileById(driveIdMatch[1]);
    const mime = file.getMimeType();
    if (mime === 'application/vnd.google-apps.document') {
      return { text: DocumentApp.openById(driveIdMatch[1]).getBody().getText().slice(0, 40000) };
    }
    if (mime === 'application/pdf' || mime.indexOf('image/') === 0) {
      const bytes = file.getBlob().getBytes();
      if (bytes.length > 15 * 1024 * 1024) {
        throw new Error('File PDF trên Drive vượt quá 15 MB để gửi trực tiếp vào Gemini.');
      }
      return { inlineData: { mimeType: mime, data: Utilities.base64Encode(bytes) } };
    }
    return { text: file.getBlob().getDataAsString('UTF-8').slice(0, 40000) };
  }

  // 2. Link Website công khai hoặc link PDF trực tiếp
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  const code = res.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error('Không truy cập được link (HTTP ' + code + '). Hãy tải file PDF hoặc dán văn bản gốc.');
  }
  const headers = res.getAllHeaders();
  const contentType = String(headers['Content-Type'] || headers['content-type'] || '').toLowerCase();
  if (contentType.indexOf('application/pdf') !== -1 || contentType.indexOf('image/') === 0) {
    const bytes = res.getContent();
    if (bytes.length > 15 * 1024 * 1024) {
      throw new Error('File PDF từ link vượt quá 15 MB.');
    }
    return {
      inlineData: {
        mimeType: contentType.split(';')[0].trim(),
        data: Utilities.base64Encode(bytes)
      }
    };
  }
  const rawHtml = res.getContentText('UTF-8') || '';
  const stripped = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stripped || stripped.length < 40) {
    throw new Error('Trang web không có nội dung văn bản đọc trực tiếp được (có thể dùng JS hoặc chặn bot). Hãy dán văn bản hoặc tải PDF.');
  }
  return { text: stripped.slice(0, 40000) };
}

function handleAskAI_(body) {
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty(CONFIG_KEYS.GEMINI_API_KEY);
  if (!apiKey) {
    return { ok: true, fallback: true, notice: 'Chưa cấu hình GEMINI_API_KEY trong Script Properties.' };
  }
  const question = String(body.question || '').trim();
  if (!question) throw new Error('Chưa nhập câu hỏi.');

  // Cache câu trả lời giống nhau trong 6 giờ để tiết kiệm quota RPD
  const cache = CacheService.getScriptCache();
  const cacheKey = 'ai_q_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, question.toLowerCase() + '|' + (body.roleFilter || 'all'))
  ).slice(0, 40);
  const cachedAns = cache.get(cacheKey);
  if (cachedAns) {
    return { ok: true, answer: cachedAns, cached: true };
  }

  const model = resolvePrimaryGeminiModel_(props);
  const prompt = [
    'Bạn là Trợ lý hướng dẫn nghiệp vụ Dược - Mỹ phẩm và Chế độ báo cáo của Sở Y tế tỉnh Thái Nguyên.',
    '1. Chỉ trả lời dựa trên TÀI LIỆU và ĐỢT BÁO CÁO ĐANG MỞ được cung cấp bên dưới. Không bịa đặt số hiệu văn bản.',
    '2. Trình bày ngắn gọn, rõ ràng bằng tiếng Việt.',
    '',
    'CÂU HỎI: ' + question,
    'ĐỐI TƯỢNG: ' + (body.roleFilter || 'all'),
    'ĐỢT BÁO CÁO ĐANG MỞ: ' + JSON.stringify((body.openPeriods || []).slice(0, 4)),
    'VĂN BẢN LIÊN QUAN: ' + JSON.stringify((body.contextDocs || []).slice(0, 4))
  ].join('\n');

  const answer = callGeminiWithFallback_(apiKey, model, [{ text: prompt }], false);
  try { cache.put(cacheKey, answer, 21600); } catch {}
  return { ok: true, answer };
}

function resolvePrimaryGeminiModel_(props) {
  const m = String(props.getProperty(CONFIG_KEYS.GEMINI_MODEL) || '').trim();
  if (!m || m === 'gemini-2.5-flash') return DEFAULT_GEMINI_MODEL;
  return m;
}

function callGeminiWithFallback_(apiKey, preferredModel, parts, asJson) {
  const candidates = [preferredModel].concat(GEMINI_FALLBACK_MODELS.filter(m => m !== preferredModel));
  let lastErr = null;
  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    try {
      return callGeminiParts_(apiKey, model, parts, asJson);
    } catch (err) {
      lastErr = err;
      const msg = String((err && err.message) || err);
      const isQuotaOrMissing = /429|quota|rate|resource_exhausted|404|not found/i.test(msg);
      if (!isQuotaOrMissing) throw err;
      Logger.log('Chuyển model dự phòng sau khi ' + model + ' gặp lỗi: ' + msg);
    }
  }
  throw lastErr || new Error('Tất cả model Gemini đều đang chạm hạn mức.');
}

function callGeminiParts_(apiKey, model, parts, asJson) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
  const payload = {
    contents: [{ parts }],
    generationConfig: { temperature: asJson ? 0.1 : 0.2 }
  };
  if (asJson) {
    payload.generationConfig.responseMimeType = 'application/json';
  }
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  const data = JSON.parse(res.getContentText() || '{}');
  if (code < 200 || code >= 300) {
    throw new Error('[' + code + '] ' + ((data.error && data.error.message) || ('Gemini API lỗi HTTP ' + code)));
  }
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini không trả về nội dung.');
  return text;
}

// ============================================================================
// 7. ĐỒNG BỘ data.json & config.json LÊN GITHUB + DỰNG PAYLOAD CÔNG KHAI
// ============================================================================
function syncDataJsonToGitHub_() {
  const jsonStr = JSON.stringify(buildPublicPayload_(), null, 2);
  return pushFileToGitHub_('data.json', jsonStr, 'chore: sync data.json from QLD19_Backend');
}

function syncConfigJsonToGitHub_(apiUrlOverride, reportAppUrlOverride) {
  const props = PropertiesService.getScriptProperties();
  let apiUrl = String(apiUrlOverride || props.getProperty(CONFIG_KEYS.GAS_API_URL) || '').trim();
  if (!apiUrl) {
    try { apiUrl = ScriptApp.getService().getUrl() || ''; } catch {}
  }
  let reportAppUrl = String(reportAppUrlOverride || props.getProperty(CONFIG_KEYS.REPORT_APP_URL) || '').trim();

  if (apiUrl) props.setProperty(CONFIG_KEYS.GAS_API_URL, apiUrl);
  if (reportAppUrl) props.setProperty(CONFIG_KEYS.REPORT_APP_URL, reportAppUrl);
  if (!apiUrl && !reportAppUrl) return false;

  const cfgStr = JSON.stringify({ apiUrl, reportAppUrl }, null, 2) + '\n';
  return pushFileToGitHub_('config.json', cfgStr, 'chore: sync config.json from QLD19_Backend');
}

function pushFileToGitHub_(filePath, contentStr, commitMsg) {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty(CONFIG_KEYS.GITHUB_TOKEN);
  if (!token) return false;

  const repo = props.getProperty(CONFIG_KEYS.GITHUB_REPO) || 'quanlyduoc19/quanlyduoc19.github.io';
  const branch = props.getProperty(CONFIG_KEYS.GITHUB_BRANCH) || 'main';
  const apiUrl = 'https://api.github.com/repos/' + repo + '/contents/' + filePath;

  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'QLD19-Backend'
  };

  let existingSha = '';
  const getRes = UrlFetchApp.fetch(apiUrl + '?ref=' + encodeURIComponent(branch), {
    method: 'get',
    headers,
    muteHttpExceptions: true
  });
  if (getRes.getResponseCode() === 200) {
    existingSha = JSON.parse(getRes.getContentText()).sha || '';
  }

  const contentB64 = Utilities.base64Encode(Utilities.newBlob(contentStr, 'application/json', filePath).getBytes());
  const putBody = {
    message: commitMsg || ('chore: update ' + filePath),
    content: contentB64,
    branch
  };
  if (existingSha) putBody.sha = existingSha;

  const putRes = UrlFetchApp.fetch(apiUrl, {
    method: 'put',
    contentType: 'application/json',
    headers,
    payload: JSON.stringify(putBody),
    muteHttpExceptions: true
  });
  return putRes.getResponseCode() >= 200 && putRes.getResponseCode() < 300;
}

function buildPublicPayload_() {
  const settingsRows = readSheetObjects_(SHEET_NAMES.SETTINGS);
  const siteSettings = {};
  settingsRows.forEach(r => {
    if (!r.key) return;
    siteSettings[r.key] = r.key === 'noticeEnabled'
      ? String(r.value).toLowerCase() !== 'false'
      : r.value;
  });

  const tabs = readSheetObjects_(SHEET_NAMES.STRUCTURE).map(t => {
    let topics = [];
    try { topics = JSON.parse(t.topicsJson || '[]'); } catch {}
    return {
      id: t.tabId,
      label: t.tabLabel,
      color: t.tabColor || '#005C9C',
      iconKey: t.iconKey || 'book',
      order: Number(t.tabOrder) || 1,
      visible: String(t.visible).toUpperCase() !== 'FALSE',
      topics
    };
  });

  const items = readSheetObjects_(SHEET_NAMES.POSTS).map(r => {
    let links = [];
    try { links = JSON.parse(r.linksJson || '[]'); } catch {}
    return {
      id: r.id,
      slug: r.slug,
      topic: r.topic,
      docType: r.docType,
      code: r.code,
      issuer: r.issuer,
      issuedDate: r.issuedDate,
      date: r.date,
      tag: r.tag,
      title: r.title,
      legalCitations: r.legalCitations,
      summary: r.summary,
      target: r.target,
      targetCodes: String(r.targetCodes || '').split(',').map(s => s.trim()).filter(Boolean),
      detail: r.detail,
      links
    };
  });

  const reportPeriods = readSheetObjects_(SHEET_NAMES.PERIODS).map(p => ({
    id: p.id,
    slug: p.slug || p.id,
    title: p.title,
    frequency: p.frequency,
    targetTypes: String(p.targetTypes || '').split(',').map(s => s.trim()).filter(Boolean),
    deadline: p.deadline,
    dispatchCode: p.dispatchCode,
    dispatchTitle: p.dispatchTitle,
    dispatchUrl: p.dispatchUrl,
    linkedPostId: p.linkedPostId,
    reportSheetId: p.reportSheetId,
    reporterUrl: p.reporterUrl,
    templateUrl: p.templateUrl,
    instructions: p.instructions,
    status: p.status || 'open',
    stats: {
      registered: Number(p.registeredCount || 0),
      completed: Number(p.completedCount || 0)
    }
  }));

  const aiKnowledge = readSheetObjects_(SHEET_NAMES.AI_KB).map(k => ({
    id: k.id,
    topic: k.topic,
    question: k.question,
    answer: k.answer,
    sourceRef: k.sourceRef
  }));

  return {
    version: '3.0',
    updatedAt: new Date().toISOString(),
    siteSettings,
    tabs,
    items,
    reportPeriods,
    aiKnowledge
  };
}

// ============================================================================
// 8. TIỆN ÍCH SHEET, DRIVE & SEED DỮ LIỆU
// ============================================================================
function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty(CONFIG_KEYS.SPREADSHEET_ID);
  if (savedId) {
    try { return SpreadsheetApp.openById(savedId); } catch {}
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty(CONFIG_KEYS.SPREADSHEET_ID, active.getId());
    return active;
  }
  const created = SpreadsheetApp.create('CSDL_CongThongTin_NghiepVuDuoc');
  props.setProperty(CONFIG_KEYS.SPREADSHEET_ID, created.getId());
  return created;
}

function getSheet_(name) {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    setupDatabase();
    sh = ss.getSheetByName(name);
  }
  return sh;
}

function readSheetObjects_(sheetName) {
  const sh = getSheet_(sheetName);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(h => String(h).trim());
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row.some(c => String(c).trim() !== '')) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      let val = row[idx];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
      }
      obj[h] = val;
    });
    out.push(obj);
  }
  return out;
}

function upsertRowById_(sh, idColIndex, idVal, rowData) {
  const values = sh.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idColIndex - 1]).trim() === idVal) {
      sh.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      return;
    }
  }
  sh.appendRow(rowData);
}

function deleteRowById_(sh, idColIndex, idVal) {
  const values = sh.getDataRange().getValues();
  for (let i = values.length - 1; i >= 1; i--) {
    if (String(values[i][idColIndex - 1]).trim() === idVal) {
      sh.deleteRow(i + 1);
    }
  }
}

function ensureDriveFolders_() {
  const props = PropertiesService.getScriptProperties();
  let rootId = props.getProperty(CONFIG_KEYS.ROOT_FOLDER_ID);
  let rootFolder;
  if (rootId) {
    try { rootFolder = DriveApp.getFolderById(rootId); } catch {}
  }
  if (!rootFolder) {
    rootFolder = DriveApp.createFolder('QLD_ThaiNguyen_Portal');
    props.setProperty(CONFIG_KEYS.ROOT_FOLDER_ID, rootFolder.getId());
  }

  let pubId = props.getProperty(CONFIG_KEYS.PUBLIC_FOLDER_ID);
  if (pubId) {
    try { DriveApp.getFolderById(pubId); } catch { pubId = ''; }
  }
  if (!pubId) {
    pubId = getOrCreateSubfolder_(rootFolder, '01_TaiLieu_CongKhai').getId();
    props.setProperty(CONFIG_KEYS.PUBLIC_FOLDER_ID, pubId);
  }

  let archId = props.getProperty(CONFIG_KEYS.ARCHIVE_FOLDER_ID);
  if (archId) {
    try { DriveApp.getFolderById(archId); } catch { archId = ''; }
  }
  if (!archId) {
    archId = getOrCreateSubfolder_(rootFolder, '02_SoDo_LuuTru_XLSX').getId();
    props.setProperty(CONFIG_KEYS.ARCHIVE_FOLDER_ID, archId);
  }

  return { rootFolderId: rootFolder.getId(), publicFolderId: pubId, archiveFolderId: archId };
}

function getOrCreateSubfolder_(parentFolder, name) {
  const it = parentFolder.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parentFolder.createFolder(name);
}

function seedFromRemoteDataJsonIfEmpty_() {
  const structSh = getSheet_(SHEET_NAMES.STRUCTURE);
  const postSh = getSheet_(SHEET_NAMES.POSTS);
  if (structSh.getLastRow() > 1 || postSh.getLastRow() > 1) return;

  try {
    const res = UrlFetchApp.fetch('https://quanlyduoc19.github.io/data.json', { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return;
    const data = JSON.parse(res.getContentText());
    const now = new Date().toISOString();

    if (data.siteSettings) {
      const setSh = getSheet_(SHEET_NAMES.SETTINGS);
      Object.keys(data.siteSettings).forEach(k => setSh.appendRow([k, String(data.siteSettings[k])]));
    }
    (data.tabs || []).forEach((t, idx) => {
      structSh.appendRow([t.id, t.label, t.color || '#005C9C', t.iconKey || 'book', t.order || (idx + 1), t.visible !== false ? 'TRUE' : 'FALSE', JSON.stringify(t.topics || [])]);
    });
    (data.items || []).forEach(it => {
      postSh.appendRow([
        it.id, it.slug || it.id, it.topic, it.docType || '', it.code || '', it.issuer || '',
        it.issuedDate || '', it.date || '', it.tag || '', it.title, it.legalCitations || '',
        it.summary || '', it.target || '', Array.isArray(it.targetCodes) ? it.targetCodes.join(',') : '',
        it.detail || '', JSON.stringify(it.links || []), now
      ]);
    });
    const periodSh = getSheet_(SHEET_NAMES.PERIODS);
    (data.reportPeriods || []).forEach(p => {
      periodSh.appendRow([
        p.id, p.slug || p.id, p.title, p.frequency || 'Định kỳ',
        Array.isArray(p.targetTypes) ? p.targetTypes.join(',') : '',
        p.deadline || '', p.dispatchCode || '', p.dispatchTitle || '', p.dispatchUrl || '',
        p.linkedPostId || '', p.reportSheetId || '', p.reporterUrl || '', p.templateUrl || '',
        p.instructions || '', p.status || 'open', p.stats?.registered || 0, p.stats?.completed || 0, now
      ]);
    });
    const kbSh = getSheet_(SHEET_NAMES.AI_KB);
    (data.aiKnowledge || []).forEach(k => {
      kbSh.appendRow([k.id, k.topic || '', k.question, k.answer, k.sourceRef || '']);
    });
  } catch (e) {
    Logger.log('Bỏ qua nạp mẫu từ GitHub: ' + e);
  }
}

function writeAuditLog_(actor, action, detail) {
  try {
    getSheet_(SHEET_NAMES.LOGS).appendRow([new Date().toISOString(), actor, action, String(detail || '').slice(0, 500)]);
  } catch {}
}

function normalizeCompare_(str) {
  return String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function formatCellValue_(val) {
  if (val instanceof Date) return Utilities.formatDate(val, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
  return String(val || '');
}

function sanitizeFileName_(name) {
  return String(name || 'file')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
