import { json, supplierRequest, handleError } from './_supplier.mjs';
export async function handler(event) {
  if (event.httpMethod !== 'GET') return json(405, { success: false, message: 'Method not allowed.' });
  try {
    const params = new URLSearchParams();
    for (const key of ['game', 'search']) if (event.queryStringParameters?.[key]) params.set(key, event.queryStringParameters[key]);
    const suffix = params.toString() ? `?${params}` : '';
    return json(200, await supplierRequest(`/products${suffix}`));
  } catch (error) { return handleError(error); }
}
