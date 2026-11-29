import { ocrFiles } from './ocr.js';

const $ = selector => document.querySelector(selector);
const state = { datasets: [], currentId: '', cache: new Map() };
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024;

function parseCsvText(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field.length === 0) quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field.replace(/\r$/, ''));
      if (row.some(value => value !== '')) rows.push(row);
      row = []; field = '';
    } else field += char;
  }
  if (quoted) throw new Error('The CSV contains a quote that was never closed.');
  if (field.length || row.length) { row.push(field); if (row.some(value => value !== '')) rows.push(row); }
  return rows;
}

function validateDataset(metadata, rows) {
  const headers = rows[0] || [];
  const records = rows.slice(1);
  const widthsMatch = records.every(row => row.length === headers.length);
  const totalsMatch = Object.entries(metadata.expected_totals || metadata.expected_category_totals || {}).every(([field, expected]) => {
    if (!headers.includes(field)) return false;
    const sum = records.reduce((total, row) => total + (Number(row[headers.indexOf(field)]) || 0), 0);
    return Math.abs(sum - Number(expected)) < 0.011;
  });
  return {
    headers,
    records,
    rowsMatch: records.length === metadata.row_count,
    fieldsMatch: headers.length === Object.keys(metadata.fields || {}).length,
    widthsMatch,
    totalsMatch,
    ok: records.length === metadata.row_count && headers.length === Object.keys(metadata.fields || {}).length && widthsMatch && (!metadata.expected_totals && !metadata.expected_category_totals || totalsMatch)
  };
}

function titleCase(value) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
}

function renderDataset({ metadata, csv }) {
  const rows = parseCsvText(csv);
  const result = validateDataset(metadata, rows);
  $('#source-link').href = metadata.source_url;
  $('#source-link').textContent = 'Open source ↗';
  $('#dataset-title').textContent = metadata.title;
  $('#dataset-description').textContent = `${metadata.publisher} · ${metadata.dataset_type.replaceAll('_', ' ')}`;
  $('#dataset-row-count').textContent = `${result.records.length.toLocaleString('en-IN')} records`;
  $('#dataset-footnote').textContent = metadata.source_as_of_note || `Source reporting date: ${metadata.source_as_of_date || 'not stated'}.`;
  $('#dataset-license').textContent = metadata.amount_unit ? `Amounts: ${metadata.amount_unit}` : 'Counts as published';

  const statValues = [
    ['RECORDS LOADED', result.records.length.toLocaleString('en-IN'), `${result.rowsMatch ? 'Matches' : 'Expected'} ${Number(metadata.row_count).toLocaleString('en-IN')} published rows`],
    ['FIELDS', result.headers.length.toLocaleString('en-IN'), 'CSV columns parsed'],
    ['DATA CHECK', result.ok ? 'Passed' : 'Review', result.ok ? 'Rows, fields and totals checked' : 'A source check needs attention']
  ];
  $('#official-stats').innerHTML = statValues.map(([label, value, note]) => `<div class="stat-card"><div class="stat-top">${label}</div><strong>${value}</strong><small>${note}</small></div>`).join('');

  const headerRow = document.createElement('tr');
  for (const key of result.headers) { const cell = document.createElement('th'); cell.scope = 'col'; cell.title = metadata.fields?.[key] || ''; cell.textContent = titleCase(key); headerRow.append(cell); }
  $('#official-head').replaceChildren(headerRow);
  const body = document.createDocumentFragment();
  for (const row of result.records) {
    const tr = document.createElement('tr');
    for (const value of row) { const cell = document.createElement('td'); if (value !== '' && Number.isFinite(Number(value))) cell.className = 'num'; cell.textContent = value; tr.append(cell); }
    body.append(tr);
  }
  $('#official-body').replaceChildren(body);
  const statusClass = result.ok ? 'quality-status' : 'quality-status warn';
  const qualityRows = [
    ['Validation', `<span class="${statusClass}">${result.ok ? 'Passed' : 'Review needed'}</span>`],
    ['Source reporting date', metadata.source_as_of_date || 'Not stated'],
    ['Retrieved', metadata.retrieved_on || 'Not recorded'],
    ['Collection method', metadata.transcription_note || 'Snapshot copied from the attributed official source.'],
    ['Reuse', metadata.reuse_note || 'Retain source attribution and confirm reuse terms.'],
    ['Limitations', (metadata.limitations || []).join(' ')]
  ];
  const qualityList = document.createElement('dl'); qualityList.className = 'quality-list';
  for (const [label, value] of qualityRows) {
    const group = document.createElement('div'), term = document.createElement('dt'), description = document.createElement('dd');
    term.textContent = label;
    if (label === 'Validation') {
      const badge = document.createElement('span'); badge.className = statusClass; badge.textContent = result.ok ? 'Passed' : 'Review needed'; description.append(badge);
    } else description.textContent = value;
    group.append(term, description); qualityList.append(group);
  }
  $('#quality-details').replaceChildren(qualityList);
  const sourceTitle = document.createElement('strong'), sourceNote = document.createElement('p'), sourceDate = document.createElement('span'), sourceCopy = document.createElement('div');
  sourceTitle.textContent = metadata.source_title;
  sourceNote.textContent = metadata.source_as_of_note || 'This official publication is shown with its source reporting date and retrieval date kept separate.';
  sourceDate.className = 'source-date'; sourceDate.textContent = `RETRIEVED ${metadata.retrieved_on || 'DATE NOT RECORDED'}`;
  sourceCopy.append(sourceTitle, sourceNote); $('#source-summary').replaceChildren(sourceCopy, sourceDate);
}

async function loadDataset(id) {
  if (state.cache.has(id)) return renderDataset(state.cache.get(id));
  $('#dataset-title').textContent = 'Loading official records…';
  $('#official-body').innerHTML = '<tr><td colspan="8" class="empty">Loading the attributed dataset.</td></tr>';
  const response = await fetch(`/api/official-data?dataset=${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('The official dataset could not be loaded. Check the connection and retry.');
  const result = await response.json();
  state.cache.set(id, result);
  renderDataset(result);
}

function showError(message) {
  $('#bulk-result').classList.add('error');
  $('#bulk-result').textContent = message;
}

function appendPreview(target, headers, preview) {
  if (!preview.length) return;
  const table = document.createElement('table');
  table.className = 'bulk-sample';
  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  for (const header of headers.slice(0, 8)) { const cell = document.createElement('th'); cell.textContent = header; headerRow.append(cell); }
  thead.append(headerRow);
  const tbody = document.createElement('tbody');
  for (const row of preview) {
    const tr = document.createElement('tr');
    for (const value of row.slice(0, 8)) { const cell = document.createElement('td'); cell.textContent = value; tr.append(cell); }
    tbody.append(tr);
  }
  table.append(thead, tbody);
  target.append(table);
}

async function inspectCsv(file) {
  const result = $('#bulk-result');
  result.classList.remove('error');
  result.textContent = 'Reading CSV in chunks…';
  if (!file || !file.size) return showError('Choose a non-empty CSV file.');
  if (file.size > MAX_UPLOAD_BYTES) return showError('This local browser inspector is limited to 500 MB per CSV. Split a larger export into smaller files.');
  if (typeof TextDecoderStream === 'undefined' || !file.stream) return showError('This browser does not support chunked file reading. Open the site in a recent browser.');

  let buffer = '', field = '', row = [], inQuotes = false, headers = null;
  let rowsRead = 0, malformedRows = 0, preview = [];
  const maxFieldChars = 1_000_000;
  const finishRow = () => {
    row.push(field.replace(/\r$/, ''));
    field = '';
    if (!row.some(value => value !== '')) { row = []; return; }
    if (!headers) {
      headers = row.map((value, index) => value.trim() || `Column ${index + 1}`);
      if (new Set(headers).size !== headers.length) malformedRows++;
    } else {
      rowsRead++;
      if (row.length !== headers.length) malformedRows++;
      if (preview.length < 4) preview.push(row);
    }
    row = [];
  };
  const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) { if (inQuotes && buffer.endsWith('"')) { inQuotes = false; buffer = buffer.slice(0, -1); } break; }
      buffer += value;
      let index = 0;
      while (index < buffer.length) {
        const char = buffer[index];
        if (inQuotes) {
          if (char === '"') {
            if (index + 1 >= buffer.length) break;
            if (buffer[index + 1] === '"') { field += '"'; index += 2; continue; }
            inQuotes = false;
          } else field += char;
        } else if (char === '"' && field.length === 0) inQuotes = true;
        else if (char === ',') { row.push(field); field = ''; }
        else if (char === '\n') finishRow();
        else if (char === '\r') {
          if (index + 1 >= buffer.length) break;
          if (buffer[index + 1] === '\n') index++;
          finishRow();
        } else field += char;
        if (field.length > maxFieldChars) throw new Error('A CSV field exceeds the 1 MB safety limit.');
        index++;
      }
      buffer = buffer.slice(index);
    }
    buffer += new TextDecoder().decode();
    if (inQuotes) throw new Error('A quoted CSV field was never closed.');
    if (buffer || field.length || row.length) {
      for (const char of buffer) {
        if (char === ',') { row.push(field); field = ''; }
        else field += char;
      }
      finishRow();
    }
  } catch (error) {
    await reader.cancel();
    return showError(error.message || 'The CSV could not be parsed.');
  }
  if (!headers) return showError('No header row was found. Check that this is a CSV file.');
  result.textContent = '';
  const summary = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = `${file.name} · ${rowsRead.toLocaleString('en-IN')} data rows`;
  const detail = document.createElement('div');
  detail.textContent = `${headers.length} columns · ${(file.size / (1024 * 1024)).toFixed(2)} MB · ${malformedRows ? `${malformedRows} row or header issue(s) found` : 'row widths consistent'}. Processed on this device; file contents were not sent.`;
  summary.append(title, detail);
  result.append(summary);
  appendPreview(result, headers, preview);
}

async function init() {
  const response = await fetch('/api/official-data');
  if (!response.ok) throw new Error('The official dataset catalog could not be loaded.');
  const catalog = await response.json();
  state.datasets = catalog.datasets || [];
  const picker = $('#dataset-select');
  picker.replaceChildren(...state.datasets.map(dataset => new Option(dataset.title, dataset.dataset_id)));
  state.currentId = picker.value;
  await loadDataset(state.currentId);
  picker.addEventListener('change', async () => {
    state.currentId = picker.value;
    try { await loadDataset(state.currentId); }
    catch (error) { $('#dataset-title').textContent = 'Official data unavailable'; $('#dataset-description').textContent = error.message; }
  });
  $('#bulk-csv').addEventListener('change', event => inspectCsv(event.target.files?.[0]));
  const sourceFile = $('#official-document'), ocrButton = $('#official-ocr-run'), ocrOutput = $('#official-ocr-text'), ocrStatus = $('#official-ocr-status'), downloadButton = $('#download-ocr-text');
  sourceFile.addEventListener('change', () => {
    ocrButton.disabled = !sourceFile.files?.length;
    downloadButton.disabled = true;
    ocrOutput.value = '';
    ocrStatus.textContent = sourceFile.files?.[0]?.name || 'Files stay on this device. OCR code and English model load from a public CDN.';
  });
  ocrButton.addEventListener('click', async () => {
    if (!sourceFile.files?.length) return;
    ocrButton.disabled = true; downloadButton.disabled = true; ocrOutput.value = '';
    try {
      const result = await ocrFiles(sourceFile.files, message => { ocrStatus.textContent = message; });
      ocrOutput.value = result.text;
      downloadButton.disabled = !result.text;
      ocrStatus.textContent = `${result.pages} page(s) processed${result.truncated ? ' · 20-page limit reached' : ''}. Verify recognized text against the source.`;
    } catch (error) { ocrStatus.textContent = error.message || 'OCR could not read this file.'; }
    finally { ocrButton.disabled = !sourceFile.files?.length; }
  });
  downloadButton.addEventListener('click', () => {
    if (!ocrOutput.value) return;
    const blob = new Blob([ocrOutput.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'duedesk-official-source-ocr.txt'; link.click(); URL.revokeObjectURL(url);
  });
  document.querySelectorAll('#official-nav, #official-nav-top').forEach(button => button?.addEventListener('click', () => {
    const demoView = $('#receivables-view'), officialView = $('#official-view');
    if (!demoView || !officialView) return;
    demoView.hidden = true; officialView.hidden = false;
    document.querySelectorAll('.nav').forEach(nav => { nav.classList.toggle('active', nav.id === 'official-nav'); if (nav.id === 'official-nav') nav.setAttribute('aria-current', 'page'); else nav.removeAttribute('aria-current'); });
    $('#data-mode-badge').innerHTML = '<i aria-hidden="true"></i> OFFICIAL PUBLIC DATA';
    $('#breadcrumb').innerHTML = 'Workspace <span aria-hidden="true">/</span> Official data';
    $('#today').textContent = 'SOURCE DATES IN TABLE';
    $('#footer-mode').innerHTML = 'Official public datasets <span aria-hidden="true">·</span> v0.3';
  }));
}

function enableReceivablesNav() {
  const button = document.querySelector('#receivables-nav');
  button?.addEventListener('click', () => {
    $('#receivables-view').hidden = false; $('#official-view').hidden = true;
    document.querySelectorAll('.nav').forEach(nav => { nav.classList.toggle('active', nav.id === 'receivables-nav'); if (nav.id === 'receivables-nav') nav.setAttribute('aria-current', 'page'); else nav.removeAttribute('aria-current'); });
    $('#data-mode-badge').innerHTML = '<i aria-hidden="true"></i> SYNTHETIC DEMO';
    $('#breadcrumb').innerHTML = 'Workspace <span aria-hidden="true">/</span> Receivables';
    $('#today').textContent = 'AS OF 1 OCT 2025';
    $('#footer-mode').innerHTML = 'Synthetic demo data <span aria-hidden="true">·</span> v0.3';
  });
}

try { await init(); }
catch (error) {
  const title = $('#dataset-title');
  if (title) { title.textContent = 'Official data unavailable'; $('#dataset-description').textContent = error.message; }
  const nav = $('#official-nav');
  nav?.addEventListener('click', () => { $('#receivables-view').hidden = true; $('#official-view').hidden = false; });
}
enableReceivablesNav();
