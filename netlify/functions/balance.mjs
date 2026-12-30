import { json, supplierRequest, handleError, requireAdmin } from './_supplier.mjs';
export async function handler(event) {
  if (event.httpMethod !== 'GET') return json(405, { success: false, message: 'Method not allowed.' });
  if (!requireAdmin(event)) return json(401, { success: false, message: 'Unauthorized.' });
  try { return json(200, await supplierRequest('/balance')); } catch (error) { return handleError(error); }
}
