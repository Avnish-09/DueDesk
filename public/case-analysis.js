const fmt = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const displayDate = value => new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function analyze(c, asOf = new Date('2025-10-01T00:00:00')) {
  const missing = [];
  if (!c.documents.invoice) missing.push('Invoice copy');
  if (!c.documents.purchaseOrder) missing.push('Purchase order');
  if (!c.documents.deliveryProof) missing.push('Delivery proof');
  if (!c.documents.acceptanceProof) missing.push('Buyer acceptance proof');
  const balance = Math.max(0, c.invoice.amount - c.payments.received);
  const poMatch = c.invoice.po === c.purchaseOrder.number && c.invoice.amount === c.purchaseOrder.amount;
  const accepted = c.delivery.accepted === true;
  const pastDue = asOf > new Date(`${c.invoice.dueDate}T00:00:00`);
  const dispute = c.payments.disputedAmount > 0 || (c.delivery.acceptedAmount != null && c.delivery.acceptedAmount < c.invoice.amount);
  let status, nextStep, reason;
  if (balance === 0) { status = 'paid'; nextStep = 'Close case'; reason = 'Recorded receipts cover the invoice balance.'; }
  else if (dispute) { status = 'disputed'; nextStep = 'Prepare dispute packet'; reason = `${fmt(c.payments.disputedAmount || Math.max(0, c.invoice.amount - (c.delivery.acceptedAmount || 0)))} is identified as disputed; preserve the buyer’s stated reason and supporting records.`; }
  else if (missing.length || !poMatch || c.delivery.accepted === null) { status = 'evidence_incomplete'; nextStep = missing.length ? `Request ${missing[0].toLowerCase()}` : 'Resolve document mismatch'; reason = 'Complete the evidence check before treating this balance as ready for follow-up.'; }
  else if (!pastDue) { status = 'not_yet_due'; nextStep = 'Wait until due'; reason = `Invoice due date is ${displayDate(c.invoice.dueDate)}. No overdue flag before that date.`; }
  else { status = 'overdue_ready'; nextStep = 'Prepare follow-up'; reason = `Due date ${displayDate(c.invoice.dueDate)} has passed. PO and acceptance evidence match; human review is still required.`; }
  const matches = [
    { id: 'invoice', title: 'Invoice', detail: `${c.invoice.number} · ${fmt(c.invoice.amount)} · due ${displayDate(c.invoice.dueDate)}`, ok: c.documents.invoice },
    { id: 'po', title: 'Purchase order', detail: `${c.purchaseOrder.number} · PO ${fmt(c.purchaseOrder.amount)} vs invoice ${fmt(c.invoice.amount)}${poMatch ? ' · totals match' : ' · amount or PO number mismatch'}`, ok: c.documents.purchaseOrder && poMatch },
    { id: 'delivery', title: 'Delivery & acceptance', detail: `${c.delivery.number} · ${c.delivery.note}`, ok: c.documents.deliveryProof && accepted },
    { id: 'correspondence', title: 'Buyer correspondence', detail: c.emailExcerpt || 'No email thread attached', ok: c.documents.emailThread }
  ];
  return { status, nextStep, reason, missing, matches, balance, poMatch, accepted, pastDue, dispute };
}

