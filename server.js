import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reviewCase } from './lib/agent-review.js';
import { getOfficialDataset, listOfficialDatasets } from './lib/official-data.js';

const root = fileURLToPath(new URL('.', import.meta.url));
try { const env = await readFile(join(root, '.env'), 'utf8'); for (const line of env.split(/\r?\n/)) { const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, ''); } } catch {}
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
  if (req.url === '/api/draft' && req.method === 'POST') {
    let raw=''; for await (const chunk of req) raw += chunk;
    try {
      const { kind, caseData, analysis } = JSON.parse(raw);
      const fallback = kind === 'packet' ? `DISPUTE REVIEW PACKET\n\nBuyer: ${caseData.buyer}\nInvoice: ${caseData.invoice.number}\nAmount: ₹${caseData.invoice.amount.toLocaleString('en-IN')}\nPO amount: ₹${caseData.purchaseOrder.amount.toLocaleString('en-IN')}\nDisputed amount: ₹${caseData.payments.disputedAmount.toLocaleString('en-IN')}\n\nEvidence summary\n• Invoice and purchase order: ${analysis.matches.find(x=>x.id==='po')?.detail || 'review required'}\n• Delivery and acceptance: ${caseData.delivery.note}\n• Buyer position: ${caseData.emailExcerpt || 'No correspondence attached'}\n\nOpen item: ${analysis.missing.length ? analysis.missing.join(', ') : 'No required documents missing.'}\n\nPrepared for human review only. This packet does not determine legal eligibility or constitute a filing.` : `Subject: Follow-up on invoice ${caseData.invoice.number}\n\nDear ${caseData.contact || 'Accounts Payable'},\n\nI hope you are well. I am following up on invoice ${caseData.invoice.number} for ₹${caseData.invoice.amount.toLocaleString('en-IN')}, dated ${caseData.invoice.date}. Our records show it was due on ${caseData.invoice.dueDate}. The related PO is ${caseData.purchaseOrder.number}, and the delivery record is ${caseData.delivery.number}.\n\nCould you please let us know the expected payment date, or share if any further information is needed? I have attached the invoice and supporting records for reference.\n\nThank you,\n${caseData.supplierName || 'Accounts team'}\n\nDraft only. Please review before sending.`;
      if (!process.env.NVIDIA_API_KEY) return send(200, { text:fallback, mode:'safe_fallback' });
      const base = (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
      const prompt = `Rewrite the supplied draft in clear, polite business English. Preserve every name, amount, date, identifier, evidence fact and caveat exactly. Do not add facts or legal conclusions. Return only the draft.\n\n${fallback}`;
      try {
        const response = await fetch(`${base}/chat/completions`, { method:'POST', headers:{Authorization:`Bearer ${process.env.NVIDIA_API_KEY}`, 'Content-Type':'application/json'}, body:JSON.stringify({model:'nvidia/llama-3.1-nemotron-70b-instruct',temperature:0.2,max_tokens:700,messages:[{role:'user',content:prompt}]}), signal:AbortSignal.timeout(12000) });
        if (!response.ok) throw new Error('upstream');
        const body = await response.json(); const text = body.choices?.[0]?.message?.content;
        if (!text || typeof text !== 'string') throw new Error('empty');
        send(200,{text,mode:'nemotron'});
      } catch { send(200,{text:fallback,mode:'safe_fallback'}); }
    } catch { send(400,{error:'Invalid draft request'}); }
    return;
  }
  const pathname = decodeURIComponent((req.url || '/').split('?')[0]); const file = pathname === '/' ? 'index.html' : normalize(pathname.replace(/^\/+/,''));
  if (file.startsWith('..') || file.includes(':')) return send(403,{error:'Forbidden'});
  try { const data = await readFile(join(root,file.startsWith('data/') ? '' : 'public',file)); res.writeHead(200,{'Content-Type':mime[extname(file)] || 'application/octet-stream'}); res.end(data); } catch { send(404,{error:'Not found'}); }
  function send(status, body) { res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(body)); }
});
const port = Number(process.env.PORT || 4173); server.listen(port, '127.0.0.1',()=>console.log(`DueDesk running at http://localhost:${port}`));
