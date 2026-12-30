import { json, supplierRequest, handleError } from './_supplier.mjs';
export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { success: false, message: 'Method not allowed.' });
  try {
    const body = JSON.parse(event.body || '{}');
    if ((!body.product_id && !body.game_slug) || !body.customer_id) return json(400, { success: false, message: 'product_id or game_slug and customer_id are required.' });
    return json(200, await supplierRequest('/verify-ign', { method: 'POST', body }));
  } catch (error) { return error instanceof SyntaxError ? json(400, { success: false, message: 'Invalid JSON body.' }) : handleError(error); }
}
