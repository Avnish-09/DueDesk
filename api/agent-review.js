import { reviewCase } from '../lib/agent-review.js';

export default async function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Method not allowed' });
  if (typeof request.body?.caseId !== 'string') return response.status(400).json({ error: 'Invalid case ID' });
  const result = await reviewCase({ caseId: request.body.caseId });
  if (!result) return response.status(404).json({ error: 'Case not found' });
  return response.status(200).json(result);
}

