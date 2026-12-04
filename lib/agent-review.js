import { createRequire } from 'node:module';
import { analyze } from '../public/case-analysis.js';

const require = createRequire(import.meta.url);
const { supplier, cases } = require('../data/cases.json');
const fmt = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export async function reviewCase({ caseId }) {
  const record = cases.find(item => item.id === caseId);
  if (!record) return null;
  const facts = { ...record, supplierName: supplier.name, contact: supplier.contact };
  const analysis = analyze(facts);
  const missing = analysis.missing || [];
  return {
    mode: 'deterministic_rule_review',
    steps: [
      { tool: 'read_case_records', label: 'Read invoice, PO, delivery, payment and correspondence records', status: 'complete' },
      { tool: 'check_case_rules', label: `Check evidence and calculate status: ${analysis.status.replaceAll('_', ' ')}`, status: 'complete' }
    ],
    result: `${analysis.reason} Open balance: ${fmt(analysis.balance)}. ${missing.length ? `Missing: ${missing.join(', ')}.` : 'No required documents are missing.'}`,
    authoritative: { status: analysis.status, nextStep: analysis.nextStep, openBalance: analysis.balance, missingDocuments: missing }
  };
}
