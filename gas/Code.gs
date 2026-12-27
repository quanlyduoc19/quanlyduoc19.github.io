/**
 * ============================================================================
 * GOOGLE APPS SCRIPT BACKEND CHO CỔNG QUẢN LÝ DƯỢC & MỸ PHẨM
 * Kết hợp: Google Sheets (CSDL) + Google Drive (Kho lưu trữ)
 *          + GitHub API (Auto-sync data.json) + Gemini API (Trợ lý AI)
 * ============================================================================
 */

const CONFIG_KEYS = {
  ADMIN_PASSWORD: 'ADMIN_PASSWORD',
  GEMINI_API_KEY: 'GEMINI_API_KEY',
  GEMINI_MODEL: 'GEMINI_MODEL', // Mặc định: gemini-2.5-flash
  GITHUB_TOKEN: 'GITHUB_TOKEN',
  GITHUB_REPO: 'GITHUB_REPO',   // Mặc định: quanlyduoc19/quanlyduoc19.github.io
  GITHUB_BRANCH: 'GITHUB_BRANCH', // Mặc định: main
  ROOT_FOLDER_ID: 'ROOT_FOLDER_ID',
  PUBLIC_FOLDER_ID: 'PUBLIC_FOLDER_ID',
  REPORTS_FOLDER_ID: 'REPORTS_FOLDER_ID',
  SPREADSHEET_ID: 'SPREADSHEET_ID'
};

const SHEET_NAMES = {
  POSTS: 'Posts',
  PERIODS: 'ReportPeriods',
  ENTITIES: 'Entities',
  SUBMISSIONS: 'Submissions',
  AI_KB: 'AIKnowledge',
  LOGS: 'AuditLogs'
};

const HEADERS = {
  [SHEET_NAMES.POSTS]: ['id', 'topic', 'code', 'date', 'tag', 'title', 'summary', 'target', 'targetCodes', 'detail', 'linksJson', 'updatedAt'],
  [SHEET_NAMES.PERIODS]: ['id', 'title', 'frequency', 'targetTypes', 'deadline', 'legalRef', 'templateUrl', 'description', 'status', 'updatedAt'],
  [SHEET_NAMES.ENTITIES]: ['entityId', 'name', 'type', 'licenseNo', 'address', 'email', 'phone', 'status'],
  [SHEET_NAMES.SUBMISSIONS]: ['receiptId', 'periodId', 'periodTitle', 'entityId', 'entityType', 'entityName', 'contactName', 'phone', 'email', 'note', 'driveFileUrl', 'submittedAt', 'reviewStatus', 'adminNote'],
  [SHEET_NAMES.AI_KB]: ['id', 'topic', 'question', 'answer', 'sourceRef'],
  [SHEET_NAMES.LOGS]: ['timestamp', 'actor', 'action', 'detail']
};

/**
 * CHẠY HÀM NÀY 1 LẦN ĐẦU TIÊN TRONG APPS SCRIPT EDITOR:
 * - Tự tạo các Sheet chuẩn nếu chưa có
 * - Tự tạo thư mục trên Google Drive (01_TaiLieu_CongKhai & 02_BaoCao_CoSo_Nop)
 * - Nạp dữ liệu khởi tạo từ data.json trên GitHub (nếu sheet đang trống)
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
  if (!props.getProperty(CONFIG_KEYS.GEMINI_MODEL)) {
    props.setProperty(CONFIG_KEYS.GEMINI_MODEL, 'gemini-2.5-flash');
  }

  seedFromRemoteDataJsonIfEmpty_();
  Logger.log('Khởi tạo hoàn tất! Spreadsheet ID: ' + ss.getId());
}

/**
 * Xử lý GET: ?action=data trả JSON toàn bộ dữ liệu công khai
 */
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

/**
 * Xử lý POST: nhận text/plain hoặc application/json để tránh CORS preflight
 */
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const body = JSON.parse(raw);
    const action = String(body.action || '').trim();

    switch (action) {
      case 'verify':
        return jsonResponse_(handleVerify_(body));

      case 'submitReport':
        return jsonResponse_(handleSubmitReport_(body));

      case 'lookupReport':
        return jsonResponse_(handleLookupReport_(body));

      case 'askAI':
        return jsonResponse_(handleAskAI_(body));

      // Các action cần quyền quản trị (token)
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

      case 'uploadPublicDoc':
        requireAdmin_(body.token);
        return jsonResponse_(handleUploadPublicDoc_(body));

      case 'aiExtractPost':
        requireAdmin_(body.token);
        return jsonResponse_(handleAiExtractPost_(body));

      case 'listAdminSubmissions':
        requireAdmin_(body.token);
        return jsonResponse_(handleListAdminSubmissions_(body));

      case 'reviewSubmission':
        requireAdmin_(body.token);
        return jsonResponse_(handleReviewSubmission_(body));

      case 'sendDeadlineReminders':
        requireAdmin_(body.token);
        return jsonResponse_(handleSendDeadlineReminders_(body));

      case 'syncGitHub':
        requireAdmin_(body.token);
        return jsonResponse_({ ok: true, githubSynced: syncDataJsonToGitHub_() });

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
// XÁC THỰC ADMIN BẰNG TOKEN NGẮN HẠN (KHÔNG GIỮ MẬT KHẨU Ở TRÌNH DUYỆT)
// ============================================================================
function handleVerify_(body) {
  const props = PropertiesService.getScriptProperties();
  const savedPass = props.getProperty(CONFIG_KEYS.ADMIN_PASSWORD);
  if (!savedPass) {
    throw new Error('Chưa cài ADMIN_PASSWORD trong Script Properties của Google Apps Script.');
  }
  const inputPass = String(body.password || '');
  if (!constantTimeEqual_(inputPass, savedPass)) {
    writeAuditLog_('anonymous', 'login_failed', 'Sai mật khẩu quản trị');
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
      driveUpload: true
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
// CRUD BÀI ĐĂNG & KỲ BÁO CÁO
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
      String(item.topic || ''),
      String(item.code || ''),
      String(item.date || ''),
      String(item.tag || ''),
      String(item.title || ''),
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
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

function handleDeletePost_(id) {
  const targetId = String(id || '').trim();
  if (!targetId) throw new Error('Thiếu mã bài đăng cần xóa.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SHEET_NAMES.POSTS);
    deleteRowById_(sh, 1, targetId);
    writeAuditLog_('admin', 'delete_post', targetId);
  } finally {
    lock.releaseLock();
  }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

function handleUpsertPeriod_(period) {
  if (!period || !period.id || !period.title) {
    throw new Error('Thiếu thông tin kỳ báo cáo.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SHEET_NAMES.PERIODS);
    const rowData = [
      String(period.id),
      String(period.title || ''),
      String(period.frequency || 'Định kỳ'),
      Array.isArray(period.targetTypes) ? period.targetTypes.join(',') : String(period.targetTypes || ''),
      String(period.deadline || ''),
      String(period.legalRef || ''),
      String(period.templateUrl || ''),
      String(period.description || ''),
      String(period.status || 'open'),
      new Date().toISOString()
    ];
    upsertRowById_(sh, 1, String(period.id), rowData);
    writeAuditLog_('admin', 'upsert_period', period.id);
  } finally {
    lock.releaseLock();
  }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

function handleDeletePeriod_(id) {
  const targetId = String(id || '').trim();
  if (!targetId) throw new Error('Thiếu ID kỳ báo cáo.');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    deleteRowById_(getSheet_(SHEET_NAMES.PERIODS), 1, targetId);
    writeAuditLog_('admin', 'delete_period', targetId);
  } finally {
    lock.releaseLock();
  }
  const githubSynced = syncDataJsonToGitHub_();
  return { ok: true, githubSynced };
}

// ============================================================================
// TẢI TÀI LIỆU CÔNG KHAI LÊN DRIVE (ADMIN)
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

// ============================================================================
// CỔNG TIẾP NHẬN BÁO CÁO TỪ CƠ SỞ -> LƯU DRIVE RIÊNG TƯ + CẤP MÃ BIÊN NHẬN
// ============================================================================
function handleSubmitReport_(body) {
  const r = body.report || {};
  if (!r.periodId || !r.entityId || !r.entityName || !r.fileBase64 || !r.fileName) {
    throw new Error('Vui lòng nhập đầy đủ kỳ báo cáo, mã cơ sở, tên cơ sở và tệp đính kèm.');
  }

  const bytes = Utilities.base64Decode(r.fileBase64);
  if (bytes.length > 15 * 1024 * 1024) {
    throw new Error('Dung lượng tệp vượt quá giới hạn 15 MB.');
  }

  const folders = ensureDriveFolders_();
  const reportsRoot = DriveApp.getFolderById(folders.reportsFolderId);
  const yearStr = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy');
  const yearFolder = getOrCreateSubfolder_(reportsRoot, yearStr);
  const periodFolder = getOrCreateSubfolder_(yearFolder, sanitizeFileName_(r.periodId));

  const stamp = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd_HHmmss');
  const extMatch = String(r.fileName).match(/(\.[a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';
  const storedName = sanitizeFileName_(r.entityId) + '_' + sanitizeFileName_(r.entityName).slice(0, 40) + '_' + stamp + ext;

  const blob = Utilities.newBlob(bytes, r.mimeType || 'application/octet-stream', storedName);
  const file = periodFolder.createFile(blob);
  // Bảo mật: Tuyệt đối giữ quyền riêng tư trên Drive (chỉ chủ sở hữu / cơ quan quản lý mở được)
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let receiptId = '';
  let submittedAt = '';
  try {
    const now = new Date();
    receiptId = 'QLD-' + Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyyyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000);
    submittedAt = Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');

    const sh = getSheet_(SHEET_NAMES.SUBMISSIONS);
    sh.appendRow([
      receiptId,
      String(r.periodId),
      String(r.periodTitle || r.periodId),
      String(r.entityId).trim(),
      String(r.entityType || ''),
      String(r.entityName).trim(),
      String(r.contactName || '').trim(),
      String(r.phone || '').trim(),
      String(r.email || '').trim(),
      String(r.note || '').trim(),
      file.getUrl(),
      submittedAt,
      'Đã tiếp nhận',
      ''
    ]);
  } finally {
    lock.releaseLock();
  }

  if (r.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) {
    try {
      MailApp.sendEmail({
        to: r.email,
        subject: '[Xác nhận nộp báo cáo] Mã biên nhận ' + receiptId,
        body:
          'Kính gửi: ' + r.entityName + ' (' + r.entityId + ')\n\n' +
          'Hệ thống đã tiếp nhận báo cáo trực tuyến của đơn vị.\n' +
          '- Kỳ báo cáo: ' + (r.periodTitle || r.periodId) + '\n' +
          '- Mã biên nhận điện tử: ' + receiptId + '\n' +
          '- Thời gian tiếp nhận: ' + submittedAt + '\n' +
          '- Tệp đã gửi: ' + r.fileName + '\n\n' +
          'Vui lòng lưu lại Mã biên nhận này để tra cứu và đối chiếu khi kiểm tra/hậu kiểm.\n' +
          'Trân trọng.'
      });
    } catch (mailErr) {
      Logger.log('Không gửi được email xác nhận: ' + mailErr);
    }
  }

  return { ok: true, receiptId, submittedAt };
}

/**
 * Tra cứu biên nhận công khai: CHỈ khớp chính xác Mã biên nhận hoặc Mã cơ sở,
 * không trả về link Drive hay SĐT/Email cá nhân để bảo vệ dữ liệu cơ sở.
 */
function handleLookupReport_(body) {
  const q = String(body.query || '').trim().toLowerCase();
  if (!q || q.length < 3) {
    throw new Error('Vui lòng nhập đầy đủ Mã biên nhận hoặc Mã cơ sở (tối thiểu 3 ký tự).');
  }
  const rows = readSheetObjects_(SHEET_NAMES.SUBMISSIONS);
  const matched = rows
    .filter(row =>
      String(row.receiptId || '').trim().toLowerCase() === q ||
      String(row.entityId || '').trim().toLowerCase() === q
    )
    .reverse()
    .slice(0, 30)
    .map(row => ({
      receiptId: row.receiptId,
      periodId: row.periodId,
      periodTitle: row.periodTitle,
      entityId: row.entityId,
      entityName: row.entityName,
      submittedAt: row.submittedAt,
      reviewStatus: row.reviewStatus || 'Đã tiếp nhận',
      adminNote: row.adminNote || ''
    }));

  return { ok: true, results: matched };
}

// ============================================================================
// ĐỐI SOÁT BÁO CÁO & GỬI EMAIL NHẮC HẠN (ADMIN)
// ============================================================================
function handleListAdminSubmissions_(body) {
  const periodId = String(body.periodId || '').trim();
  const subs = readSheetObjects_(SHEET_NAMES.SUBMISSIONS)
    .filter(s => !periodId || s.periodId === periodId)
    .reverse();

  const submittedIds = {};
  subs.forEach(s => {
    submittedIds[String(s.entityId || '').trim().toLowerCase()] = true;
  });

  let targetTypesFilter = null;
  if (periodId) {
    const periods = readSheetObjects_(SHEET_NAMES.PERIODS);
    const p = periods.find(x => x.id === periodId);
    if (p && p.targetTypes) {
      targetTypesFilter = String(p.targetTypes).split(',').map(x => x.trim()).filter(Boolean);
    }
  }

  const entities = readSheetObjects_(SHEET_NAMES.ENTITIES);
  const missingEntities = entities.filter(ent => {
    if (String(ent.status || '').toLowerCase() === 'inactive') return false;
    if (targetTypesFilter && targetTypesFilter.length && ent.type && !targetTypesFilter.includes(ent.type)) {
      return false;
    }
    const idKey = String(ent.entityId || '').trim().toLowerCase();
    return idKey && !submittedIds[idKey];
  });

  return { ok: true, submissions: subs, missingEntities };
}

function handleReviewSubmission_(body) {
  const receiptId = String(body.receiptId || '').trim();
  const reviewStatus = String(body.reviewStatus || '').trim();
  const adminNote = String(body.adminNote || '').trim();
  if (!receiptId || !reviewStatus) throw new Error('Thiếu mã biên nhận hoặc trạng thái.');

  const sh = getSheet_(SHEET_NAMES.SUBMISSIONS);
  const values = sh.getDataRange().getValues();
  let foundEmail = '';
  let foundName = '';
  let foundPeriod = '';

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim() === receiptId) {
      sh.getRange(i + 1, 13).setValue(reviewStatus);
      sh.getRange(i + 1, 14).setValue(adminNote);
      foundEmail = String(values[i][8] || '').trim();
      foundName = String(values[i][5] || '').trim();
      foundPeriod = String(values[i][2] || '').trim();
      break;
    }
  }

  writeAuditLog_('admin', 'review_submission', receiptId + ' -> ' + reviewStatus);

  if (reviewStatus === 'Yêu cầu bổ sung' && foundEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(foundEmail)) {
    try {
      MailApp.sendEmail({
        to: foundEmail,
        subject: '[Yêu cầu bổ sung báo cáo] ' + receiptId,
        body:
          'Kính gửi: ' + foundName + '\n\n' +
          'Báo cáo (' + foundPeriod + ', Mã biên nhận: ' + receiptId + ') cần bổ sung/chỉnh sửa:\n' +
          'Nội dung ghi chú của cán bộ kiểm tra: ' + (adminNote || 'Vui lòng rà soát lại biểu mẫu và gửi lại qua cổng trực tuyến.') + '\n\n' +
          'Trân trọng.'
      });
    } catch (e) {
      Logger.log('Lỗi gửi email yêu cầu bổ sung: ' + e);
    }
  }

  return { ok: true };
}

function handleSendDeadlineReminders_(body) {
  const periodId = String(body.periodId || '').trim();
  if (!periodId) throw new Error('Chưa chọn kỳ báo cáo.');
  const periods = readSheetObjects_(SHEET_NAMES.PERIODS);
  const period = periods.find(p => p.id === periodId);
  if (!period) throw new Error('Không tìm thấy kỳ báo cáo.');

  const data = handleListAdminSubmissions_({ periodId });
  const sentCount = sendReminderEmailsForPeriod_(period, data.missingEntities);
  writeAuditLog_('admin', 'send_reminders', periodId + ' -> ' + sentCount + ' email');
  return { ok: true, sentCount };
}

/**
 * Trigger chạy tự động hằng ngày (cài trong Triggers của Apps Script):
 * Tự gửi email nhắc trước 3 ngày & 1 ngày cho các cơ sở trong danh bạ chưa nộp.
 */
function dailyDeadlineReminderTrigger() {
  const periods = readSheetObjects_(SHEET_NAMES.PERIODS).filter(p => p.status !== 'closed' && p.deadline);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const props = PropertiesService.getScriptProperties();

  periods.forEach(p => {
    const due = new Date(p.deadline + 'T00:00:00');
    if (isNaN(due.getTime())) return;
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    if (diffDays !== 3 && diffDays !== 1) return;

    const sentKey = 'REMIND_' + p.id + '_' + diffDays;
    if (props.getProperty(sentKey)) return;

    const data = handleListAdminSubmissions_({ periodId: p.id });
    const count = sendReminderEmailsForPeriod_(p, data.missingEntities);
    props.setProperty(sentKey, new Date().toISOString() + ' (' + count + ')');
  });
}

function sendReminderEmailsForPeriod_(period, missingEntities) {
  let count = 0;
  (missingEntities || []).forEach(ent => {
    const email = String(ent.email || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    try {
      MailApp.sendEmail({
        to: email,
        subject: '[Nhắc hạn báo cáo] ' + period.title + ' (Hạn: ' + period.deadline + ')',
        body:
          'Kính gửi: ' + ent.name + ' (' + ent.entityId + ')\n\n' +
          'Hệ thống ghi nhận đơn vị chưa nộp: ' + period.title + '\n' +
          '- Hạn cuối nộp: ' + period.deadline + '\n' +
          '- Cổng nộp trực tuyến: https://quanlyduoc19.github.io/#baocao\n\n' +
          'Đề nghị đơn vị khẩn trương thực hiện báo cáo đúng quy định.\nTrân trọng.'
      });
      count++;
    } catch (e) {
      Logger.log('Không gửi được nhắc hạn cho ' + email + ': ' + e);
    }
  });
  return count;
}

// ============================================================================
// TÍCH HỢP GEMINI API (CHỈ GỌI TỪ SERVER, ĐỌC KEY TỪ SCRIPT PROPERTIES)
// ============================================================================
function handleAskAI_(body) {
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty(CONFIG_KEYS.GEMINI_API_KEY);
  if (!apiKey) {
    return { ok: true, fallback: true, notice: 'Chưa cấu hình GEMINI_API_KEY trong Script Properties.' };
  }
  const question = String(body.question || '').trim();
  if (!question) throw new Error('Chưa nhập câu hỏi.');

  const model = props.getProperty(CONFIG_KEYS.GEMINI_MODEL) || 'gemini-2.5-flash';
  const prompt = [
    'Bạn là Trợ lý hướng dẫn nghiệp vụ Dược, Mỹ phẩm và Chế độ báo cáo của Cổng thông tin quản lý nhà nước.',
    'NGUYÊN TẮC BẮT BUỘC:',
    '1. Chỉ trả lời dựa trên TÀI LIỆU NỘI BỘ và KỲ BÁO CÁO ĐANG MỞ được cung cấp dưới đây. Tuyệt đối KHÔNG tự bịa số hiệu luật/thông tư/nghị định không có trong ngữ cảnh.',
    '2. Nếu ngữ cảnh chưa đủ để kết luận chắc chắn, nêu rõ phần đã có trong cổng và khuyên người dùng liên hệ cán bộ phụ trách hoặc xem mục liên quan.',
    '3. Trả lời ngắn gọn, chia gạch đầu dòng rõ ràng bằng tiếng Việt.',
    '',
    'CÂU HỎI: ' + question,
    'ĐỐI TƯỢNG ĐANG CHỌN: ' + (body.roleFilter || 'all'),
    'KỲ BÁO CÁO ĐANG MỞ: ' + JSON.stringify(body.openPeriods || []),
    'TÀI LIỆU LIÊN QUAN TRÊN CỔNG: ' + JSON.stringify(body.contextDocs || [])
  ].join('\n');

  const answer = callGeminiText_(apiKey, model, prompt, false);
  return { ok: true, answer };
}

function handleAiExtractPost_(body) {
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty(CONFIG_KEYS.GEMINI_API_KEY);
  if (!apiKey) {
    throw new Error('Chưa cấu hình GEMINI_API_KEY trong Script Properties của Apps Script.');
  }
  const rawText = String(body.rawText || '').trim();
  if (!rawText) throw new Error('Chưa có văn bản đầu vào.');

  const model = props.getProperty(CONFIG_KEYS.GEMINI_MODEL) || 'gemini-2.5-flash';
  const prompt = [
    'Hãy trích xuất thông tin từ văn bản pháp luật / thông báo chuyên ngành Dược hoặc Mỹ phẩm dưới đây thành đúng 1 JSON object với các khóa:',
    '- tabId: chọn 1 trong ["duoc", "mypham", "baocao", "vanban"]',
    '- topicId: chọn 1 topicId phù hợp nhất trong danh sách: ' + JSON.stringify(body.availableTopics || []),
    '- title: tiêu đề ngắn gọn, chuẩn hành chính',
    '- code: số hiệu văn bản hoặc mã ngắn (VD: "TT 18/2026" hoặc "THU HỒI")',
    '- date: ngày ban hành / hiệu lực / mốc xử lý nếu có',
    '- tag: nhãn 1-3 từ (VD: "Mới nhất", "Khẩn", "Mỹ phẩm")',
    '- target: chuỗi mô tả đối tượng áp dụng',
    '- targetCodes: mảng gồm các giá trị phù hợp trong ["nha_thuoc", "ban_buon", "cskbcb", "my_pham", "qlnn"]',
    '- summary: 1-2 câu tóm tắt ngắn gọn',
    '- detail: các điểm lưu ý chính chia gạch đầu dòng (chỉ lấy thông tin có trong văn bản gốc)',
    '',
    'VĂN BẢN GỐC:\n' + rawText
  ].join('\n');

  const jsonText = callGeminiText_(apiKey, model, prompt, true);
  const extracted = JSON.parse(jsonText);
  return { ok: true, extracted };
}

function callGeminiText_(apiKey, model, promptText, asJson) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
  const payload = {
    contents: [{ parts: [{ text: promptText }] }],
    generationConfig: {
      temperature: asJson ? 0.1 : 0.2
    }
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
    throw new Error((data.error && data.error.message) || ('Gemini API lỗi HTTP ' + code));
  }
  const text = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
  if (!text) throw new Error('Gemini không trả về nội dung.');
  return text;
}

// ============================================================================
// ĐỒNG BỘ TỰ ĐỘNG data.json LÊN GITHUB PAGES
// ============================================================================
function syncDataJsonToGitHub_() {
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty(CONFIG_KEYS.GITHUB_TOKEN);
  if (!token) return false;

  const repo = props.getProperty(CONFIG_KEYS.GITHUB_REPO) || 'quanlyduoc19/quanlyduoc19.github.io';
  const branch = props.getProperty(CONFIG_KEYS.GITHUB_BRANCH) || 'main';
  const apiUrl = 'https://api.github.com/repos/' + repo + '/contents/data.json';

  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'QLD19-AppsScript'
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

  const payloadObj = buildPublicPayload_();
  const jsonStr = JSON.stringify(payloadObj, null, 2);
  const contentB64 = Utilities.base64Encode(Utilities.newBlob(jsonStr, 'application/json', 'data.json').getBytes());

  const putBody = {
    message: 'chore: sync data.json from Google Sheets',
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
  const posts = readSheetObjects_(SHEET_NAMES.POSTS).map(r => {
    let links = [];
    try { links = JSON.parse(r.linksJson || '[]'); } catch {}
    return {
      id: r.id,
      topic: r.topic,
      code: r.code,
      date: r.date,
      tag: r.tag,
      title: r.title,
      summary: r.summary,
      target: r.target,
      targetCodes: String(r.targetCodes || '').split(',').map(s => s.trim()).filter(Boolean),
      detail: r.detail,
      links
    };
  });

  const reportPeriods = readSheetObjects_(SHEET_NAMES.PERIODS).map(p => ({
    id: p.id,
    title: p.title,
    frequency: p.frequency,
    targetTypes: String(p.targetTypes || '').split(',').map(s => s.trim()).filter(Boolean),
    deadline: p.deadline,
    legalRef: p.legalRef,
    templateUrl: p.templateUrl,
    description: p.description,
    status: p.status || 'open'
  }));

  const aiKnowledge = readSheetObjects_(SHEET_NAMES.AI_KB).map(k => ({
    id: k.id,
    topic: k.topic,
    question: k.question,
    answer: k.answer,
    sourceRef: k.sourceRef
  }));

  return {
    version: '2.0',
    updatedAt: new Date().toISOString(),
    meta: { unitName: 'Cổng Quản lý Dược & Mỹ phẩm' },
    items: posts,
    reportPeriods,
    aiKnowledge
  };
}

// ============================================================================
// TIỆN ÍCH SHEET & GOOGLE DRIVE
// ============================================================================
function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty(CONFIG_KEYS.SPREADSHEET_ID);
  if (savedId) {
    return SpreadsheetApp.openById(savedId);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty(CONFIG_KEYS.SPREADSHEET_ID, active.getId());
    return active;
  }
  const created = SpreadsheetApp.create('CSDL_QuanLyDuoc_MyPham');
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
    rootFolder = DriveApp.createFolder('QLD_MyPham_Portal');
    props.setProperty(CONFIG_KEYS.ROOT_FOLDER_ID, rootFolder.getId());
  }

  let pubId = props.getProperty(CONFIG_KEYS.PUBLIC_FOLDER_ID);
  if (!pubId) {
    const pub = getOrCreateSubfolder_(rootFolder, '01_TaiLieu_CongKhai');
    pubId = pub.getId();
    props.setProperty(CONFIG_KEYS.PUBLIC_FOLDER_ID, pubId);
  }

  let repId = props.getProperty(CONFIG_KEYS.REPORTS_FOLDER_ID);
  if (!repId) {
    const rep = getOrCreateSubfolder_(rootFolder, '02_BaoCao_CoSo_Nop');
    repId = rep.getId();
    props.setProperty(CONFIG_KEYS.REPORTS_FOLDER_ID, repId);
  }

  return { rootFolderId: rootFolder.getId(), publicFolderId: pubId, reportsFolderId: repId };
}

function getOrCreateSubfolder_(parentFolder, name) {
  const it = parentFolder.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parentFolder.createFolder(name);
}

function seedFromRemoteDataJsonIfEmpty_() {
  const postSh = getSheet_(SHEET_NAMES.POSTS);
  const periodSh = getSheet_(SHEET_NAMES.PERIODS);
  if (postSh.getLastRow() > 1 || periodSh.getLastRow() > 1) return;

  try {
    const res = UrlFetchApp.fetch('https://quanlyduoc19.github.io/data.json', { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return;
    const data = JSON.parse(res.getContentText());
    const now = new Date().toISOString();

    (data.items || []).forEach(it => {
      postSh.appendRow([
        it.id, it.topic, it.code || '', it.date || '', it.tag || '',
        it.title, it.summary || '', it.target || '',
        Array.isArray(it.targetCodes) ? it.targetCodes.join(',') : '',
        it.detail || '', JSON.stringify(it.links || []), now
      ]);
    });

    (data.reportPeriods || []).forEach(p => {
      periodSh.appendRow([
        p.id, p.title, p.frequency || 'Định kỳ',
        Array.isArray(p.targetTypes) ? p.targetTypes.join(',') : '',
        p.deadline || '', p.legalRef || '', p.templateUrl || '',
        p.description || '', p.status || 'open', now
      ]);
    });

    const kbSh = getSheet_(SHEET_NAMES.AI_KB);
    if (kbSh.getLastRow() <= 1) {
      (data.aiKnowledge || []).forEach(k => {
        kbSh.appendRow([k.id, k.topic || '', k.question, k.answer, k.sourceRef || '']);
      });
    }
  } catch (e) {
    Logger.log('Bỏ qua nạp mẫu từ GitHub (chưa có data.json): ' + e);
  }
}

function writeAuditLog_(actor, action, detail) {
  try {
    const sh = getSheet_(SHEET_NAMES.LOGS);
    sh.appendRow([new Date().toISOString(), actor, action, String(detail || '').slice(0, 500)]);
  } catch {}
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
