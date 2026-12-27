/**
 * ============================================================================
 * QLD19_BACKEND - GOOGLE APPS SCRIPT HOÀN CHỈNH (KHÔNG CẦN GITHUB_TOKEN)
 * - Đọc & ghi trực tiếp Google Sheets (Settings, Structure, Posts, ReportPeriods, AIKnowledge)
 * - Kết nối chỉ đọc tới Hệ thống Báo cáo đang chạy (REPORT_PARENT_FOLDER_ID)
 * - Tự động lưu Sơ đồ Google Sheet & xuất bản sao .xlsx theo ngày giờ lên Google Drive
 * - Gemini AI (gemini-3.5-flash-lite) xoay vòng nhiều API key, trích xuất chuẩn NĐ 30/2020/NĐ-CP
 * ============================================================================
 */

const CONFIG_KEYS = {
  ADMIN_PASSWORD: 'ADMIN_PASSWORD',                 // Bắt buộc
  GEMINI_API_KEY: 'GEMINI_API_KEY',                 // 1 hoặc nhiều key cách nhau bằng dấu phẩy
  GEMINI_MODEL: 'GEMINI_MODEL',                     // Mặc định: gemini-3.5-flash-lite
  REPORT_PARENT_FOLDER_ID: 'REPORT_PARENT_FOLDER_ID', // ID thư mục gốc chứa các đợt báo cáo đang chạy
  ARCHIVE_FOLDER_ID: 'ARCHIVE_FOLDER_ID',           // Tùy chọn: ID thư mục lưu Sơ đồ Sheet & .xlsx
  SPREADSHEET_ID: 'SPREADSHEET_ID',                 // Tự tạo khi chạy setupDatabase()
  ROOT_FOLDER_ID: 'ROOT_FOLDER_ID',                 // Tự tạo khi chạy setupDatabase()
  PUBLIC_FOLDER_ID: 'PUBLIC_FOLDER_ID',             // Tự tạo khi chạy setupDatabase()
  DIAGRAM_SHEET_ID: 'DIAGRAM_SHEET_ID'              // Tự tạo khi lưu Sơ đồ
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

const SCHEMA_VERIFIED_ = {};

/**
 * CHẠY 1 LẦN TRONG APPS SCRIPT EDITOR:
 * - Tạo / chuẩn hóa 6 sheet trong Google Sheets (tự giữ & di chuyển dữ liệu cũ nếu nâng cấp từ bản cũ)
 * - Tạo thư mục Drive lưu tài liệu công khai và sơ đồ .xlsx
 * - Đặt GEMINI_MODEL mặc định = gemini-3.5-flash-lite
 * - Nạp dữ liệu mẫu nếu các sheet đang trống
 */
function setupDatabase() {
  const props = PropertiesService.getScriptProperties();
  const ss = getSpreadsheet_();

  Object.keys(HEADERS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    ensureSheetSchema_(sh, name);
    SCHEMA_VERIFIED_[name] = true;
  });

  const folders = ensureDriveFolders_();

  const currentModel = props.getProperty(CONFIG_KEYS.GEMINI_MODEL);
  if (!currentModel || currentModel === 'gemini-2.5-flash') {
    props.setProperty(CONFIG_KEYS.GEMINI_MODEL, DEFAULT_GEMINI_MODEL);
  }

  seedInitialDataIfEmpty_();

  let webUrl = '';
  try { webUrl = ScriptApp.getService().getUrl() || ''; } catch {}
  Logger.log('=== KHỞI TẠO QLD19_BACKEND HOÀN TẤT ===');
  Logger.log('Spreadsheet URL: ' + ss.getUrl());
  Logger.log('Thư mục lưu Sơ đồ & XLSX: https://drive.google.com/drive/folders/' + folders.archiveFolderId);
  if (webUrl) Logger.log('URL Web App (dán vào config.json -> apiUrl): ' + webUrl);
}

/**
 * CHẠY 1 LẦN TRONG APPS SCRIPT EDITOR KHI MUỐN XÓA SẠCH BÀI ĐĂNG & CHÚ THÍCH CŨ:
 * - Xóa toàn bộ dữ liệu (giữ dòng 1 tiêu đề) ở Posts, ReportPeriods, AIKnowledge
 * - Xóa toàn bộ chú thích (desc) trong Structure, giữ nguyên các Tab & tên Danh mục
 * - Tắt phụ đề, dòng liên hệ và thông báo mặc định trong Settings
 */
function clearAllPostsAndNotes() {
  const ss = getSpreadsheet_();
  [SHEET_NAMES.POSTS, SHEET_NAMES.PERIODS, SHEET_NAMES.AI_KB].forEach(name => {
    const sh = ss.getSheetByName(name);
    if (sh && sh.getLastRow() > 1) {
      sh.deleteRows(2, sh.getLastRow() - 1);
    }
  });

  const structSh = ss.getSheetByName(SHEET_NAMES.STRUCTURE);
  if (structSh && structSh.getLastRow() > 1) {
    const rows = structSh.getRange(2, 1, structSh.getLastRow() - 1, 7).getValues();
    rows.forEach((r, idx) => {
      try {
        const topics = JSON.parse(r[6] || '[]');
        const cleaned = Array.isArray(topics)
          ? topics.map(tp => ({ id: tp.id, title: tp.title, desc: '' }))
          : [];
        structSh.getRange(idx + 2, 7).setValue(JSON.stringify(cleaned));
      } catch {}
    });
  }

  const setSh = ss.getSheetByName(SHEET_NAMES.SETTINGS);
  if (setSh && setSh.getLastRow() > 1) {
    const clearMap = { siteSubtitle: '', contactInfo: '', noticeEnabled: 'false', noticeTitle: '', noticeText: '' };
    const rows = setSh.getRange(2, 1, setSh.getLastRow() - 1, 2).getValues();
    rows.forEach((r, idx) => {
      const k = String(r[0] || '').trim();
      if (Object.prototype.hasOwnProperty.call(clearMap, k)) {
        setSh.getRange(idx + 2, 2).setValue(clearMap[k]);
      }
    });
  }

  Logger.log('Đã xóa sạch toàn bộ bài viết, đợt báo cáo, AIKnowledge và chú thích. Giữ nguyên Tab & tên Danh mục.');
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
// 1. XÁC THỰC TOKEN NGẮN HẠN (6 GIỜ)
// ============================================================================
function handleVerify_(body) {
  const props = PropertiesService.getScriptProperties();
  const savedPass = props.getProperty(CONFIG_KEYS.ADMIN_PASSWORD);
  if (!savedPass) {
    throw new Error('Chưa cài ADMIN_PASSWORD trong Script Properties của QLD19_Backend.');
  }
  const inputPass = String(body.password || '');
  if (!constantTimeEqual_(inputPass, savedPass)) {
    writeAuditLog_('anonymous', 'login_failed', 'Sai mật khẩu');
    throw new Error('Mật khẩu quản trị không đúng.');
  }

  const token = Utilities.getUuid();
  CacheService.getScriptCache().put('adm_' + token, '1', 21600);
  writeAuditLog_('admin', 'login_success', 'Cấp token phiên');

  const keys = getGeminiApiKeys_(props);
  return {
    ok: true,
    token,
    features: {
      ai: keys.length > 0,
      aiKeyCount: keys.length,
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
  return { ok: true };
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
  return { ok: true };
}

// ============================================================================
// 3. CRUD BÀI ĐĂNG (NĐ 30) & ĐỢT BÁO CÁO
// ============================================================================
function handleUpsertPost_(item) {
  if (!item || !item.id || !item.title || !item.topic) {
    throw new Error('Thiếu thông tin bắt buộc của bài đăng (Tiêu đề hoặc Danh mục).');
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
  return { ok: true, id: item.id };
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
  return { ok: true };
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
  return { ok: true };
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
  return { ok: true };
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
        cycles.push(inspectTrackingSheet_(f.getId(), sub.getName()));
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
  return { ok: true, reportPeriods: buildPublicPayload_().reportPeriods };
}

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

  const shPosts = getOrInitSheet_(ss, 'DanhSach_VanBan', ['ID', 'Slug', 'Tab / Danh mục', 'Loại VB', 'Số hiệu', 'Cơ quan BH', 'Ngày BH', 'Hiệu lực', 'Trích yếu', 'Viện dẫn NĐ 30', 'Đối tượng', 'Links']);
  const topicLookup = {};
  tabs.forEach(t => (t.topics || []).forEach(tp => { topicLookup[tp.id] = t.label + ' > ' + tp.title; }));
  const postRows = items.map(it => [
    it.id, it.slug, topicLookup[it.topic] || it.topic, it.docType, it.code,
    it.issuer, it.issuedDate, it.date, it.title, it.legalCitations,
    it.target, (it.links || []).map(l => l.label + ': ' + l.url).join('\n')
  ]);
  replaceSheetRows_(shPosts, postRows);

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
// 6. TẢI TÀI LIỆU & GEMINI (5 KEY XOAY VÒNG + NĐ 30/2020/NĐ-CP)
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
  const apiKeys = getGeminiApiKeys_(props);
  if (!apiKeys.length) {
    throw new Error('Chưa cấu hình GEMINI_API_KEY trong Script Properties.');
  }
  const model = resolvePrimaryGeminiModel_(props);
  const parts = [];

  const promptHeader = [
    'Bạn là chuyên viên văn thư & quản lý nhà nước ngành Dược - Mỹ phẩm tại Việt Nam.',
    'Nhiệm vụ: phân tích DUY NHẤT tài liệu được cung cấp bên dưới và trả về ĐÚNG 1 JSON OBJECT theo chuẩn thể thức Nghị định 30/2020/NĐ-CP.',
    '',
    'NGUYÊN TẮC BẮT BUỘC (TUÂN THỦ TUYỆT ĐỐI NỘI DUNG VĂN BẢN GỐC):',
    '1. CHỈ trích xuất thông tin CÓ MẶT RÕ RÀNG trong nội dung văn bản gốc được gửi kèm.',
    '2. TUYỆT ĐỐI KHÔNG tự bịa, KHÔNG suy diễn, KHÔNG dùng thông tin bên ngoài, KHÔNG giữ lại ví dụ mẫu.',
    '3. Trường nào không được nêu rõ trong văn bản gốc thì bắt buộc trả về chuỗi rỗng "" (hoặc mảng rỗng []).',
    '4. Trường "target" (Đối tượng áp dụng / Nơi nhận): CHỈ lấy nguyên văn từ phần "Kính gửi:", "Nơi nhận:" hoặc câu xác định đối tượng thực hiện trong chính văn bản gốc (giữ nguyên tên từng cơ quan/đơn vị, phân tách bằng "; "). Không tự thêm, không cắt xén, không suy đoán.',
    '5. Trường "legalCitations" (Viện dẫn văn bản theo NĐ 30): CHỈ liệt kê các văn bản pháp lý, công văn, điều/khoản/điểm thực sự xuất hiện trong nội dung văn bản gốc (giữ nguyên số/ký hiệu, ngày tháng năm, cơ quan ban hành như văn bản gốc ghi). Không thêm bất kỳ văn bản nào không có trong tài liệu.',
    '6. Trường "targetCodes": chỉ gắn mã trong ["nha_thuoc", "ban_buon", "cskbcb", "my_pham", "qlnn"] khi văn bản gốc thực sự đề cập đến nhóm đối tượng đó; nếu không rõ thì trả về [].',
    '',
    'Các khóa JSON bắt buộc:',
    '- tabId: chọn 1 tabId phù hợp nhất từ danh sách: ' + JSON.stringify(body.availableTopics || []),
    '- topicId: chọn 1 topicId phù hợp nhất trong danh sách trên',
    '- docType: Loại văn bản ghi trong tài liệu (hoặc "")',
    '- code: Số và ký hiệu văn bản đúng nguyên văn tài liệu (hoặc "")',
    '- issuer: Tên cơ quan ban hành ghi trên tài liệu (hoặc "")',
    '- issuedDate: Ngày ban hành ghi trên tài liệu dạng dd/mm/yyyy (hoặc "")',
    '- effectiveDate: Ngày có hiệu lực hoặc hạn xử lý ghi trong tài liệu (hoặc "")',
    '- tag: Nhãn ngắn 1-3 từ sát nội dung văn bản (hoặc "")',
    '- slug: chuỗi không dấu viết thường dùng cho URL ngắn từ số hiệu/trích yếu',
    '- title: Trích yếu nội dung văn bản đúng theo tài liệu gốc',
    '- legalCitations: Viện dẫn văn bản lấy TUYỆT ĐỐI từ tài liệu gốc (phân tách bằng "; ", để "" nếu tài liệu không viện dẫn)',
    '- target: Đối tượng / Kính gửi / Nơi nhận lấy TUYỆT ĐỐI từ tài liệu gốc (phân tách bằng "; ", để "" nếu tài liệu không nêu)',
    '- targetCodes: mảng mã phù hợp trong ["nha_thuoc", "ban_buon", "cskbcb", "my_pham", "qlnn"] (hoặc [])',
    '- summary: 1-2 câu tóm tắt sát nội dung văn bản gốc (không thêm nhận định ngoài tài liệu)',
    '- detail: Các yêu cầu thực hiện trọng tâm nêu trong văn bản gốc, chia gạch đầu dòng rõ ràng (hoặc "")',
    '- reportRequirement: object gồm { hasRequirement: boolean, frequency: string, deadline: string (YYYY-MM-DD hoặc ""), instructions: string } — chỉ đặt hasRequirement=true nếu văn bản gốc có yêu cầu nộp báo cáo.',
    '',
    'Chỉ trả về JSON hợp lệ.'
  ].join('\n');

  parts.push({ text: promptHeader });

  if (body.fileBase64) {
    parts.push({
      inlineData: {
        mimeType: body.fileMime || 'application/pdf',
        data: body.fileBase64
      }
    });
  }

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

  const jsonText = callGeminiWithFallback_(apiKeys, model, parts, true);
  const extracted = JSON.parse(jsonText);
  return { ok: true, extracted };
}

function fetchSourceFromUrl_(url) {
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
    throw new Error('Trang web không đọc trực tiếp được (dùng JS hoặc chặn bot). Hãy dán văn bản hoặc tải PDF.');
  }
  return { text: stripped.slice(0, 40000) };
}

function getGeminiApiKeys_(props) {
  const raw = String(props.getProperty(CONFIG_KEYS.GEMINI_API_KEY) || '').trim();
  if (!raw) return [];
  const seen = {};
  const keys = [];
  raw.split(/[\s,;]+/).forEach(part => {
    const k = part.trim();
    if (k && !seen[k]) {
      seen[k] = true;
      keys.push(k);
    }
  });
  return keys;
}

function resolvePrimaryGeminiModel_(props) {
  const m = String(props.getProperty(CONFIG_KEYS.GEMINI_MODEL) || '').trim();
  if (!m || m === 'gemini-2.5-flash') return DEFAULT_GEMINI_MODEL;
  return m;
}

function callGeminiWithFallback_(apiKeys, preferredModel, parts, asJson) {
  if (!apiKeys || !apiKeys.length) {
    throw new Error('Chưa cấu hình GEMINI_API_KEY trong Script Properties.');
  }
  const candidates = [preferredModel].concat(GEMINI_FALLBACK_MODELS.filter(m => m !== preferredModel));
  const cache = CacheService.getScriptCache();
  const startIdx = parseInt(cache.get('gemini_rr_idx') || '0', 10) || 0;
  let lastErr = null;

  for (let mIdx = 0; mIdx < candidates.length; mIdx++) {
    const model = candidates[mIdx];
    for (let kOffset = 0; kOffset < apiKeys.length; kOffset++) {
      const keyIdx = (startIdx + kOffset) % apiKeys.length;
      const apiKey = apiKeys[keyIdx];
      try {
        const result = callGeminiParts_(apiKey, model, parts, asJson);
        try { cache.put('gemini_rr_idx', String((keyIdx + 1) % apiKeys.length), 21600); } catch {}
        return result;
      } catch (err) {
        lastErr = err;
        const msg = String((err && err.message) || err);
        if (/\[404\]|not found|not supported/i.test(msg)) {
          Logger.log('Model ' + model + ' không khả dụng, chuyển model tiếp theo: ' + msg);
          break;
        }
        const isRetryableKeyOrQuota = /\[429\]|\[401\]|\[403\]|quota|rate|resource_exhausted|api[_ ]?key|key.*invalid|expired|permission|denied/i.test(msg);
        if (!isRetryableKeyOrQuota) throw err;
        Logger.log('Gemini key #' + (keyIdx + 1) + ' (' + model + ') lỗi, thử key tiếp theo: ' + msg);
      }
    }
  }
  throw lastErr || new Error('Tất cả API key và model Gemini đều đang chạm hạn mức.');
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
// 7. DỰNG PAYLOAD CÔNG KHAI TỪ GOOGLE SHEETS
// ============================================================================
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
// 8. TIỆN ÍCH SHEET, DI CHUYỂN SCHEMA CŨ & SEED DỮ LIỆU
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
  if (!sh) sh = ss.insertSheet(name);
  if (!SCHEMA_VERIFIED_[name]) {
    ensureSheetSchema_(sh, name);
    SCHEMA_VERIFIED_[name] = true;
  }
  return sh;
}

function ensureSheetSchema_(sh, name) {
  const expected = HEADERS[name];
  if (!expected) return;
  const lastRow = sh.getLastRow();
  if (lastRow === 0) {
    sh.appendRow(expected);
    sh.getRange(1, 1, 1, expected.length).setFontWeight('bold').setBackground('#EFF6FF');
    sh.setFrozenRows(1);
    return;
  }
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const currentHeaders = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim());
  const exactMatch = currentHeaders.length === expected.length && expected.every((h, i) => currentHeaders[i] === h);
  if (exactMatch) return;

  const dataRows = lastRow > 1 ? sh.getRange(2, 1, lastRow - 1, lastCol).getValues() : [];
  const headerIdx = {};
  currentHeaders.forEach((h, i) => { if (h) headerIdx[h] = i; });

  const migrated = dataRows
    .filter(r => r.some(c => String(c).trim() !== ''))
    .map(r => expected.map(colName => {
      const idx = headerIdx[colName];
      return idx !== undefined ? r[idx] : '';
    }));

  sh.clearContents();
  sh.getRange(1, 1, 1, expected.length).setValues([expected]).setFontWeight('bold').setBackground('#EFF6FF');
  sh.setFrozenRows(1);
  if (migrated.length) {
    sh.getRange(2, 1, migrated.length, expected.length).setValues(migrated);
  }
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

function seedInitialDataIfEmpty_() {
  const setSh = getSheet_(SHEET_NAMES.SETTINGS);
  const structSh = getSheet_(SHEET_NAMES.STRUCTURE);

  // Chỉ khởi tạo cấu hình cơ bản & danh mục mặc định (không tự chèn bài viết/đợt báo cáo mẫu)
  if (setSh.getLastRow() <= 1) {
    const defaultSettings = [
      ['orgParent', 'SỞ Y TẾ TỈNH THÁI NGUYÊN'],
      ['siteTitle', 'Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên'],
      ['siteSubtitle', ''],
      ['logoShort', 'NVD'],
      ['themeColor', '#005C9C'],
      ['contactInfo', ''],
      ['noticeEnabled', 'false'],
      ['noticeTitle', ''],
      ['noticeText', ''],
      ['footerText', 'Nghiệp vụ Dược - Sở Y tế tỉnh Thái Nguyên']
    ];
    defaultSettings.forEach(row => setSh.appendRow(row));
  }

  if (structSh.getLastRow() <= 1) {
    const defaultTabs = [
      {
        id: 'duoc', label: 'Dược', color: '#005C9C', iconKey: 'pill', order: 1, visible: 'TRUE',
        topics: [
          { id: 'd_hanh_nghe', title: 'Hành nghề & Kinh doanh dược', desc: '' },
          { id: 'd_ksdb', title: 'Thuốc kiểm soát đặc biệt', desc: '' },
          { id: 'd_chat_luong', title: 'Chất lượng, Kiểm nghiệm & Thu hồi', desc: '' },
          { id: 'd_dau_thau', title: 'Đấu thầu & Dược liệu / YHCT', desc: '' },
          { id: 'd_ke_don', title: 'Kê đơn, Dược lâm sàng & ADR', desc: '' }
        ]
      },
      {
        id: 'mypham', label: 'Mỹ phẩm', color: '#0D9488', iconKey: 'sparkle', order: 2, visible: 'TRUE',
        topics: [
          { id: 'mp_cong_bo', title: 'Công bố sản phẩm & Hồ sơ PIF', desc: '' },
          { id: 'mp_san_xuat', title: 'Sản xuất & CGMP-ASEAN', desc: '' },
          { id: 'mp_thanh_phan', title: 'Thành phần & Phụ lục ASEAN', desc: '' },
          { id: 'mp_hau_kiem', title: 'Hậu kiểm, Thu hồi & Xử phạt', desc: '' }
        ]
      },
      {
        id: 'baocao', label: 'Báo cáo', color: '#D97706', iconKey: 'chart', order: 3, visible: 'TRUE',
        topics: [
          { id: 'bc_dinh_ky', title: 'Chế độ báo cáo định kỳ', desc: '' },
          { id: 'bc_dot_xuat', title: 'Báo cáo đột xuất & Thu hồi', desc: '' },
          { id: 'bc_bieu_mau', title: 'Biểu mẫu & Hướng dẫn', desc: '' }
        ]
      },
      {
        id: 'vanban', label: 'Văn bản', color: '#7C3AED', iconKey: 'book', order: 4, visible: 'TRUE',
        topics: [
          { id: 'vb_luat_nd', title: 'Luật & Nghị định', desc: '' },
          { id: 'vb_thong_tu', title: 'Thông tư chuyên ngành', desc: '' },
          { id: 'vb_quyet_dinh', title: 'Công văn & Hướng dẫn', desc: '' }
        ]
      }
    ];
    defaultTabs.forEach(t => {
      structSh.appendRow([t.id, t.label, t.color, t.iconKey, t.order, t.visible, JSON.stringify(t.topics)]);
    });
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
