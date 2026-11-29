import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const metadataById = {
  'msme-samadhaan-respondent-report': require('../test-data/official/samadhaan-respondent-report.metadata.json'),
  'msme-registrations-and-shutdowns-by-year': require('../test-data/official/msme-registrations-and-shutdowns-by-year.metadata.json'),
  'uam-closures-by-state-2020-21': require('../test-data/official/uam-closures-by-state-2020-21.metadata.json')
};

export async function listOfficialDatasets() {
  return Object.values(metadataById);
}

export async function getOfficialDataset(id) {
  const metadata = metadataById[id];
  if (!metadata) return null;
  let csv;
  if (id === 'msme-samadhaan-respondent-report') csv = await readFile(new URL('../test-data/official/samadhaan-respondent-report.csv', import.meta.url), 'utf8');
  else if (id === 'msme-registrations-and-shutdowns-by-year') csv = await readFile(new URL('../test-data/official/msme-registrations-and-shutdowns-by-year.csv', import.meta.url), 'utf8');
  else if (id === 'uam-closures-by-state-2020-21') csv = await readFile(new URL('../test-data/official/uam-closures-by-state-2020-21.csv', import.meta.url), 'utf8');
  else return null;
  return { metadata, csv };
}
