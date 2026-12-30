import { json, supplierRequest, handleError, requireAdmin } from './_supplier.mjs';
export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { success: false, message: 'Method not allowed.' });
  // Deliberately admin-only: manual UPI references must be verified before supplier fulfilment.
  if (!requireAdmin(event)) return json(401, { success: false, message: 'Payment approval is required before fulfilment.' });
  try {
    const body = JSON.parse(event.body || '{}');
    if (!body.product_id || !body.customer_id) return json(400, { success: false, message: 'product_id and customer_id are required.' });
    const allowed = ['product_id', 'customer_id', 'zone_id', 'customer_name', 'customer_dob', 'customer_document'];
    const orderBody = Object.fromEntries(allowed.filter(k => body[k] !== undefined && body[k] !== '').map(k => [k, body[k]]));
    return json(200, await supplierRequest('/order', { method: 'POST', body: orderBody }));
  } catch (error) { return error instanceof SyntaxError ? json(400, { success: false, message: 'Invalid JSON body.' }) : handleError(error); }
}
