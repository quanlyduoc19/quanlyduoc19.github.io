/**
 * Cloudflare Pages Functions (/api/*) - Proxy bảo mật & Edge Cache/KV
 * Biến môi trường cần cài trên Cloudflare Pages:
 * - Binding KV     : PORTAL_KV
 * - Secret         : GAS_BACKEND_URL (URL Web App Apps Script .../exec)
 * - Secret         : SYNC_SECRET     (Chuỗi bí mật khớp CF_SYNC_SECRET trong Apps Script)
 * - Secret (tùy chọn): PORTAL_ACCESS_CODE (Nếu đặt, bắt buộc nhập mã mới xem được /api/data)
 */

const KV_DATA_KEY = 'portal_data_v1';
const EDGE_CACHE_TTL_SEC = 300; // 5 phút trên Edge Cache trước khi kiểm tra KV
const VERIFY_MAX_FAILS = 5;
const VERIFY_LOCK_SEC = 900; // Khóa 15 phút nếu sai mật khẩu 5 lần
const UNIT_CHECK_MAX_PER_MIN = 30;

const MUTATING_ACTIONS = new Set([
  'saveSiteSettings',
  'saveStructure',
  'upsert',
  'delete',
  'upsertPeriod',
  'deletePeriod',
  'refreshReportStats',
  'syncCloudflareCache'
]);

function jsonRes(body, status = 200, extraHeaders = {}) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      ...extraHeaders
    }
  });
}

function constantTimeEqual(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  if (!s1 || s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i++) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

function getEdgeCacheRequest(requestUrl) {
  const u = new URL(requestUrl);
  u.pathname = '/__portal_edge_cache_v1';
  u.search = '';
  return new Request(u.toString(), { method: 'GET' });
}

async function fetchPayloadFromGas(env) {
  if (!env.GAS_BACKEND_URL) {
    throw new Error('Chưa cấu hình biến bí mật GAS_BACKEND_URL trên Cloudflare Pages.');
  }
  const sep = env.GAS_BACKEND_URL.includes('?') ? '&' : '?';
  const res = await fetch(`${env.GAS_BACKEND_URL}${sep}action=data`, {
    method: 'GET',
    redirect: 'follow',
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) {
    throw new Error(`Máy chủ gốc phản hồi HTTP ${res.status}`);
  }
  const text = await res.text();
  const parsed = JSON.parse(text);
  if (!parsed || parsed.error || !Array.isArray(parsed.tabs)) {
    throw new Error((parsed && parsed.error) || 'Dữ liệu trả về từ máy chủ gốc không hợp lệ');
  }
  return JSON.stringify(parsed);
}

async function writeCacheAndKv(env, requestUrl, payloadStr) {
  if (env.PORTAL_KV) {
    await env.PORTAL_KV.put(KV_DATA_KEY, payloadStr);
  }
  if (typeof caches !== 'undefined' && caches.default) {
    const edgeReq = getEdgeCacheRequest(requestUrl);
    const edgeRes = new Response(payloadStr, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${EDGE_CACHE_TTL_SEC}`
      }
    });
    await caches.default.put(edgeReq, edgeRes);
  }
}

async function refreshKvAndEdgeFromGas(env, requestUrl) {
  try {
    const payloadStr = await fetchPayloadFromGas(env);
    await writeCacheAndKv(env, requestUrl, payloadStr);
    return payloadStr;
  } catch {
    return '';
  }
}

async function handleGetData(context) {
  const { request, env } = context;

  // Lớp bảo vệ tùy chọn: nếu cài PORTAL_ACCESS_CODE thì bắt buộc xác thực trước khi đọc cache
  const requiredCode = String(env.PORTAL_ACCESS_CODE || '').trim();
  if (requiredCode) {
    const provided = String(request.headers.get('X-Access-Code') || '').trim();
    if (!constantTimeEqual(provided, requiredCode)) {
      return jsonRes(
        {
          ok: false,
          requireAccessCode: true,
          error: provided ? 'Mã truy cập không đúng.' : 'Vui lòng nhập mã truy cập cổng thông tin.'
        },
        401
      );
    }
  }

  // 1. Đọc từ Edge Cache (tối ưu cho 2.000+ người đồng thời, 0 lượt KV read)
  if (typeof caches !== 'undefined' && caches.default) {
    const cached = await caches.default.match(getEdgeCacheRequest(request.url));
    if (cached) {
      const txt = await cached.text();
      return jsonRes(txt, 200, { 'X-Portal-Cache': 'EDGE' });
    }
  }

  // 2. Đọc từ KV Namespace
  if (env.PORTAL_KV) {
    const kvStr = await env.PORTAL_KV.get(KV_DATA_KEY);
    if (kvStr) {
      context.waitUntil(writeCacheAndKv(env, request.url, kvStr));
      return jsonRes(kvStr, 200, { 'X-Portal-Cache': 'KV' });
    }
  }

  // 3. Nạp lần đầu từ Google Apps Script (khi KV chưa có dữ liệu)
  try {
    const freshStr = await fetchPayloadFromGas(env);
    context.waitUntil(writeCacheAndKv(env, request.url, freshStr));
    return jsonRes(freshStr, 200, { 'X-Portal-Cache': 'ORIGIN' });
  } catch (err) {
    return jsonRes({ ok: false, error: err.message || 'Không tải được dữ liệu máy chủ' }, 502);
  }
}

async function handleSync(context) {
  const { request, env } = context;
  const syncSecret = String(env.SYNC_SECRET || '').trim();
  if (!syncSecret) {
    return jsonRes({ ok: false, error: 'Chưa cấu hình SYNC_SECRET trên Cloudflare Pages.' }, 500);
  }
  const provided = String(request.headers.get('X-Sync-Secret') || '').trim();
  if (!constantTimeEqual(provided, syncSecret)) {
    return jsonRes({ ok: false, error: 'X-Sync-Secret không hợp lệ.' }, 403);
  }

  let bodyText = '';
  try {
    bodyText = await request.text();
  } catch {}

  let payloadStr = '';
  if (bodyText && bodyText.trim().startsWith('{')) {
    const parsed = JSON.parse(bodyText);
    const candidate = parsed.payload && typeof parsed.payload === 'object' ? parsed.payload : parsed;
    if (candidate && Array.isArray(candidate.tabs)) {
      payloadStr = JSON.stringify(candidate);
    }
  }
  if (!payloadStr) {
    payloadStr = await fetchPayloadFromGas(env);
  }

  await writeCacheAndKv(env, request.url, payloadStr);
  return jsonRes({ ok: true, synced: true, bytes: payloadStr.length });
}

async function handleRpc(context) {
  const { request, env } = context;
  if (!env.GAS_BACKEND_URL) {
    return jsonRes({ ok: false, error: 'Chưa cấu hình GAS_BACKEND_URL trên Cloudflare Pages.' }, 500);
  }

  // Nếu có bật mã truy cập cổng, chặn các API tra cứu công khai chưa qua mã truy cập
  const rawBody = await request.text();
  let reqObj = {};
  try {
    reqObj = JSON.parse(rawBody || '{}');
  } catch {
    return jsonRes({ ok: false, error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  }
  const action = String(reqObj.action || '').trim();
  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';

  const requiredCode = String(env.PORTAL_ACCESS_CODE || '').trim();
  if (requiredCode && action === 'checkReportUnitStatus') {
    const provided = String(request.headers.get('X-Access-Code') || '').trim();
    if (!constantTimeEqual(provided, requiredCode)) {
      return jsonRes({ ok: false, requireAccessCode: true, error: 'Yêu cầu mã truy cập.' }, 401);
    }
  }

  // Chống dò mật khẩu quản trị ngay tại Cloudflare Edge
  if (action === 'verify' && env.PORTAL_KV) {
    const rlKey = `rl:verify:${clientIp}`;
    const rawCount = await env.PORTAL_KV.get(rlKey);
    const failCount = parseInt(rawCount || '0', 10) || 0;
    if (failCount >= VERIFY_MAX_FAILS) {
      return jsonRes(
        { ok: false, error: 'Bạn đã nhập sai quá 5 lần. Vui lòng thử lại sau 15 phút.' },
        429
      );
    }
  }

  // Giới hạn tần suất tra cứu tiến độ đơn vị theo IP
  if (action === 'checkReportUnitStatus' && env.PORTAL_KV) {
    const chkKey = `rl:chk:${clientIp}`;
    const rawChk = await env.PORTAL_KV.get(chkKey);
    const chkCount = parseInt(rawChk || '0', 10) || 0;
    if (chkCount >= UNIT_CHECK_MAX_PER_MIN) {
      return jsonRes(
        { ok: false, error: 'Thao tác tra cứu quá nhanh. Vui lòng đợi 1 phút rồi thử lại.' },
        429
      );
    }
    context.waitUntil(env.PORTAL_KV.put(chkKey, String(chkCount + 1), { expirationTtl: 60 }));
  }

  // Chuyển tiếp yêu cầu kín tới Google Apps Script (trình duyệt không thấy GAS_BACKEND_URL)
  let gasRes;
  try {
    gasRes = await fetch(env.GAS_BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: rawBody,
      redirect: 'follow'
    });
  } catch (err) {
    return jsonRes({ ok: false, error: 'Không kết nối được máy chủ gốc: ' + err.message }, 502);
  }

  const gasText = await gasRes.text();
  let gasJson = null;
  try {
    gasJson = JSON.parse(gasText);
  } catch {
    return jsonRes({ ok: false, error: 'Máy chủ gốc trả về dữ liệu không hợp lệ.' }, 502);
  }

  // Cập nhật bộ đếm khóa đăng nhập nếu là action verify
  if (action === 'verify' && env.PORTAL_KV) {
    const rlKey = `rl:verify:${clientIp}`;
    if (gasJson && gasJson.ok) {
      context.waitUntil(env.PORTAL_KV.delete(rlKey));
    } else {
      const prev = parseInt((await env.PORTAL_KV.get(rlKey)) || '0', 10) || 0;
      context.waitUntil(env.PORTAL_KV.put(rlKey, String(prev + 1), { expirationTtl: VERIFY_LOCK_SEC }));
    }
  }

  // Khi Admin thay đổi dữ liệu thành công -> làm mới KV & Edge Cache ngay trong nền
  if (gasJson && gasJson.ok && MUTATING_ACTIONS.has(action)) {
    context.waitUntil(refreshKvAndEdgeFromGas(env, request.url));
  }

  return jsonRes(gasJson, gasRes.status === 200 ? 200 : 502);
}

export async function onRequest(context) {
  const { request, params, env } = context;
  const routeParts = Array.isArray(params.route) ? params.route : (params.route ? [params.route] : []);
  const sub = routeParts.join('/').replace(/^\/+|\/+$/g, '').toLowerCase();

  if (request.method === 'GET' && sub === 'health') {
    return jsonRes({
      ok: true,
      mode: 'cloudflare-pages',
      hasGasUrl: Boolean(env.GAS_BACKEND_URL),
      hasKv: Boolean(env.PORTAL_KV),
      accessProtected: Boolean(env.PORTAL_ACCESS_CODE)
    });
  }

  if (request.method === 'GET' && sub === 'data') {
    return handleGetData(context);
  }

  if (request.method === 'POST' && sub === 'sync') {
    return handleSync(context);
  }

  if (request.method === 'POST' && sub === 'rpc') {
    return handleRpc(context);
  }

  return jsonRes({ ok: false, error: 'Đường dẫn API không tồn tại.' }, 404);
}
