const fmt = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;

function deterministicDraft(kind, caseData, analysis) {
  if (kind === 'packet') {
    return `DISPUTE REVIEW PACKET\n\nBuyer: ${caseData.buyer}\nInvoice: ${caseData.invoice.number}\nAmount: ${fmt(caseData.invoice.amount)}\nPO amount: ${fmt(caseData.purchaseOrder.amount)}\nDisputed amount: ${fmt(caseData.payments?.disputedAmount)}\n\nEvidence summary\n• Invoice and purchase order: ${analysis.matches.find(item => item.id === 'po')?.detail || 'review required'}\n• Delivery and acceptance: ${caseData.delivery.note}\n• Buyer position: ${caseData.emailExcerpt || 'No correspondence attached'}\n\nOpen item: ${analysis.missing?.length ? analysis.missing.join(', ') : 'No required documents missing.'}\n\nPrepared for human review only. This packet does not determine legal eligibility or constitute a filing.`;
  }
  return `Subject: Follow-up on invoice ${caseData.invoice.number}\n\nDear ${caseData.contact || 'Accounts Payable'},\n\nI hope you are well. I am following up on invoice ${caseData.invoice.number} for ${fmt(caseData.invoice.amount)}, dated ${caseData.invoice.date}. Our records show it was due on ${caseData.invoice.dueDate}. The related PO is ${caseData.purchaseOrder.number}, and the delivery record is ${caseData.delivery.number}.\n\nCould you please let us know the expected payment date, or share if any further information is needed? I have attached the invoice and supporting records for reference.\n\nThank you,\n${caseData.supplierName || 'Accounts team'}\n\nDraft only. Please review before sending.`;
}

function safeLog(event, fields = {}) {
  console.warn('[duedesk:nemotron]', JSON.stringify({ event, ...fields }));
}

export async function prepareDraft({ kind, caseData, analysis, apiKey = process.env.NVIDIA_API_KEY, baseUrl = process.env.NVIDIA_BASE_URL, model = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-bolt-e4b' }) {
  if (!['packet', 'followup'].includes(kind) || !caseData?.invoice || !caseData?.purchaseOrder || !caseData?.delivery || !Array.isArray(analysis?.matches)) {
    return { error: 'Invalid draft request' };
  }
  const fallback = deterministicDraft(kind, caseData, analysis);
  if (!apiKey) return { text: fallback, mode: 'safe_fallback', reason: 'missing_api_key' };

  const base = (baseUrl || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
  let stage = 'request';
  try {
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        model, temperature: 0.2, max_tokens: 700, stream: false,
        chat_template_kwargs: { enable_thinking: false },
        messages: [
          { role: 'system', content: 'Rewrite the supplied draft in clear, polite business English. Preserve every name, amount, date, identifier, evidence fact, requested action, and caveat exactly. Do not add facts, change any case outcome, or make legal conclusions. Return only the draft text.' },
          { role: 'user', content: fallback }
        ]
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      stage = 'upstream_http_error';
      safeLog(stage, { status: response.status, model });
      return { text: fallback, mode: 'safe_fallback', reason: stage, status: response.status };
    }
    stage = 'response_json';
    const payload = await response.json();
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim() || text.length > 5000) {
      stage = 'empty_model_response';
      safeLog(stage, { model });
      return { text: fallback, mode: 'safe_fallback', reason: stage };
    }
    // Draft facts are protected: if the model drops or alters a concrete anchor, keep the deterministic copy.
    const anchors = kind === 'packet'
      ? [caseData.invoice.number, fmt(caseData.invoice.amount), fmt(caseData.purchaseOrder.amount), fmt(caseData.payments?.disputedAmount)]
      : [caseData.invoice.number, caseData.purchaseOrder.number, caseData.delivery.number, fmt(caseData.invoice.amount), caseData.invoice.date, caseData.invoice.dueDate];
    if (anchors.some(anchor => anchor && !text.includes(String(anchor)))) {
      stage = 'anchor_check_failed';
      safeLog(stage, { model });
      return { text: fallback, mode: 'safe_fallback', reason: stage };
    }
    return { text: text.trim(), mode: 'nemotron', model };
  } catch (error) {
    stage = error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'request_timeout' : 'request_failed';
    safeLog(stage, { model });
    return { text: fallback, mode: 'safe_fallback', reason: stage };
  }
}
