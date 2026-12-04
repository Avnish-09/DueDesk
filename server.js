import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reviewCase } from './lib/agent-review.js';
import { prepareDraft } from './lib/draft.js';
import { getOfficialDataset, listOfficialDatasets } from './lib/official-data.js';

const root = fileURLToPath(new URL('.', import.meta.url));
for (const filename of ['.env.local', '.env']) {
  try {
    const env = await readFile(join(root, filename), 'utf8');
    for (const line of env.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  } catch {}
}
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.csv':'text/csv; charset=utf-8', '.svg':'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'no-referrer');
  if ((req.url || '').split('?')[0] === '/api/official-data') {
    if (req.method !== 'GET') return send(405, { error: 'Method not allowed' });
    try {
      const id = new URL(req.url, 'http://localhost').searchParams.get('dataset');
      if (!id) return send(200, { datasets: await listOfficialDatasets() });
      const result = await getOfficialDataset(id);
      return result ? send(200, result) : send(404, { error: 'Dataset not found' });
    } catch { return send(500, { error: 'Official dataset unavailable' }); }
  }
  if ((req.url || '').split('?')[0] === '/api/agent-review') {
    if (req.method !== 'POST') return send(405, { error: 'Method not allowed' });
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 2048) return send(413, { error: 'Request too large' }); }
      const { caseId } = JSON.parse(raw);
      if (typeof caseId !== 'string') return send(400, { error: 'Invalid case ID' });
      const result = await reviewCase({ caseId });
      return result ? send(200, result) : send(404, { error: 'Case not found' });
    } catch { return send(400, { error: 'Invalid review request' }); }
  }
  if ((req.url || '').split('?')[0] === '/api/draft') {
    if (req.method !== 'POST') return send(405, { error: 'Method not allowed' });
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 20000) return send(413, { error: 'Request too large' }); }
      const result = await prepareDraft(JSON.parse(raw));
      return result.error ? send(400, { error: result.error }) : send(200, result);
    } catch { return send(400, { error: 'Invalid draft request' }); }
  }
  const pathname = decodeURIComponent((req.url || '/').split('?')[0]); const file = pathname === '/' ? 'index.html' : normalize(pathname.replace(/^\/+/,''));
  if (file.startsWith('..') || file.includes(':')) return send(403,{error:'Forbidden'});
  try { const data = await readFile(join(root,file.startsWith('data/') ? '' : 'public',file)); res.writeHead(200,{'Content-Type':mime[extname(file)] || 'application/octet-stream'}); res.end(data); } catch { send(404,{error:'Not found'}); }
  function send(status, body) { res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(body)); }
});
const port = Number(process.env.PORT || 4173); server.listen(port, '127.0.0.1',()=>console.log(`DueDesk running at http://localhost:${port}`));
