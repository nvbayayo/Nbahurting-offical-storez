const BASE = 'https://server.lianastore.in/api/v1';

export function json(statusCode, body) {
  return { statusCode, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, body: JSON.stringify(body) };
}

export function requireSupplierKey() {
  const key = process.env.SUPPLIER_API_KEY;
  if (!key) throw new Error('Supplier connection is not configured.');
  return key;
}

export async function supplierRequest(path, { method = 'GET', body } = {}) {
  const key = requireSupplierKey();
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'X-API-Key': key, ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20000)
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = { message: 'The upstream service returned an unreadable response.' }; }
  if (!response.ok) {
    const error = new Error(data?.message || data?.error || `Upstream request failed (${response.status}).`);
    error.statusCode = response.status;
    throw error;
  }
  return data;
}

export function handleError(error) {
  const status = error?.message?.includes('not configured') ? 503 : (error?.statusCode || 502);
  return json(status, { success: false, message: status === 502 ? 'The game service could not complete the request. Please try again later.' : error.message });
}

export function requireAdmin(event) {
  const token = process.env.ADMIN_API_TOKEN;
  const supplied = event.headers?.['x-admin-token'] || event.headers?.['X-Admin-Token'];
  if (!token || !supplied || supplied !== token) return false;
  return true;
}
