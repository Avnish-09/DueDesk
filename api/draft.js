import { prepareDraft } from '../lib/draft.js';

export default async function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Method not allowed' });
  const result = await prepareDraft(request.body || {});
  if (result.error) return response.status(400).json({ error: result.error });
  return response.status(200).json(result);
}
