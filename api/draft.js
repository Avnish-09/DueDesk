const fmt = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function handler(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Method not allowed' });
  const { kind, caseData, analysis } = request.body || {};
  if (!['packet', 'followup'].includes(kind) || !caseData?.invoice || !caseData?.purchaseOrder || !caseData?.delivery || !analysis?.matches) {
    return response.status(400).json({ error: 'Invalid draft request' });
  }

  const text = kind === 'packet'
    ? `DISPUTE REVIEW PACKET\n\nBuyer: ${caseData.buyer}\nInvoice: ${caseData.invoice.number}\nAmount: ${fmt(caseData.invoice.amount)}\nPO amount: ${fmt(caseData.purchaseOrder.amount)}\nDisputed amount: ${fmt(caseData.payments?.disputedAmount)}\n\nEvidence summary\n• Invoice and purchase order: ${analysis.matches.find(item => item.id === 'po')?.detail || 'review required'}\n• Delivery and acceptance: ${caseData.delivery.note}\n• Buyer position: ${caseData.emailExcerpt || 'No correspondence attached'}\n\nOpen item: ${analysis.missing?.length ? analysis.missing.join(', ') : 'No required documents missing.'}\n\nPrepared for human review only. This packet does not determine legal eligibility or constitute a filing.`
    : `Subject: Follow-up on invoice ${caseData.invoice.number}\n\nDear ${caseData.contact || 'Accounts Payable'},\n\nI hope you are well. I am following up on invoice ${caseData.invoice.number} for ${fmt(caseData.invoice.amount)}, dated ${caseData.invoice.date}. Our records show it was due on ${caseData.invoice.dueDate}. The related PO is ${caseData.purchaseOrder.number}, and the delivery record is ${caseData.delivery.number}.\n\nCould you please let us know the expected payment date, or share if any further information is needed? I have attached the invoice and supporting records for reference.\n\nThank you,\n${caseData.supplierName || 'Accounts team'}\n\nDraft only. Please review before sending.`;

  return response.status(200).json({ text, mode: 'safe_fallback' });
}

