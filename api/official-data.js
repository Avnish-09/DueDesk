import { getOfficialDataset, listOfficialDatasets } from '../lib/official-data.js';

export default async function handler(request, response) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' });
  const id = typeof request.query?.dataset === 'string' ? request.query.dataset : '';
  if (!id) return response.status(200).json({ datasets: await listOfficialDatasets() });
  const result = await getOfficialDataset(id);
  if (!result) return response.status(404).json({ error: 'Dataset not found' });
  return response.status(200).json(result);
}
