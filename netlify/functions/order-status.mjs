import { json, supplierRequest, handleError } from './_supplier.mjs';
export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { success: false, message: 'Method not allowed.' });
  try {
    const body = JSON.parse(event.body || '{}');
    if (!body.order_id) return json(400, { success: false, message: 'order_id is required.' });
    return json(200, await supplierRequest('/order/status', { method: 'POST', body: { order_id: String(body.order_id) } }));
  } catch (error) { return error instanceof SyntaxError ? json(400, { success: false, message: 'Invalid JSON body.' }) : handleError(error); }
}
