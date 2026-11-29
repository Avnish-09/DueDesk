const MAX_OCR_FILE_BYTES = 25 * 1024 * 1024;
const MAX_PDF_PAGES = 20;
const MAX_OCR_TOTAL_BYTES = 50 * 1024 * 1024;
const MAX_OCR_TOTAL_PAGES = 20;
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.esm.min.js';
const TESSERACT_WORKER_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js';
const TESSERACT_CORE_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0';
const TESSDATA_URL = 'https://tessdata.projectnaptha.com/4.0.0';
const PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.mjs';
const PDFJS_WORKER_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.mjs';

let workerPromise;
let pdfjsPromise;

function loadWorker(onProgress) {
  if (!workerPromise) workerPromise = import(TESSERACT_URL).then(({ createWorker }) => createWorker('eng', 1, {
    workerPath: TESSERACT_WORKER_URL,
    corePath: TESSERACT_CORE_URL,
    langPath: TESSDATA_URL,
    logger: message => {
      if (message.status === 'loading tesseract core') onProgress('Loading the OCR engine…');
      else if (message.status === 'loading language traineddata') onProgress('Loading the English OCR model…');
    }
  })).catch(error => { workerPromise = null; throw error; });
  return workerPromise;
}

async function loadPdfjs() {
  if (!pdfjsPromise) pdfjsPromise = import(PDFJS_URL).then(pdfjs => {
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
    return pdfjs;
  }).catch(error => { pdfjsPromise = null; throw error; });
  return pdfjsPromise;
}

function isPdf(file) {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export async function ocrFiles(files, onProgress = () => {}) {
  const selected = [...files].filter(Boolean);
  if (!selected.length) throw new Error('Choose at least one PDF or image.');
  if (selected.length > 10) throw new Error('Choose up to 10 documents per OCR run.');
  if (selected.reduce((sum, file) => sum + file.size, 0) > MAX_OCR_TOTAL_BYTES) throw new Error('Selected documents exceed the 50 MB total limit. Choose fewer or smaller files.');
  for (const file of selected) {
    if (file.size > MAX_OCR_FILE_BYTES) throw new Error(`${file.name} is larger than the 25 MB per-file limit.`);
    if (!isPdf(file) && !/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error(`${file.name} is not a supported PDF, PNG, JPEG or WebP file.`);
  }

  const worker = await loadWorker(onProgress);
  const output = [];
  let pagesDone = 0;
  const totalPages = [];
  let pdfjs;
  for (const file of selected) {
    if (!isPdf(file)) { totalPages.push({ file, pages: 1 }); continue; }
    pdfjs ||= await loadPdfjs();
    const pdfDocument = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    totalPages.push({ file, pages: Math.min(pdfDocument.numPages, MAX_PDF_PAGES), document: pdfDocument, truncated: pdfDocument.numPages > MAX_PDF_PAGES });
  }
  let remainingPages = MAX_OCR_TOTAL_PAGES;
  for (const entry of totalPages) {
    const requestedPages = entry.pages;
    entry.pages = Math.min(requestedPages, remainingPages);
    if (entry.pages < requestedPages) entry.truncated = true;
    remainingPages -= entry.pages;
  }
  const total = totalPages.reduce((sum, entry) => sum + entry.pages, 0);

  for (const entry of totalPages) {
    const { file } = entry;
    output.push(`===== ${file.name} =====`);
    if (entry.document) {
      for (let pageNumber = 1; pageNumber <= entry.pages; pageNumber++) {
        onProgress(`Reading ${file.name} · page ${pageNumber} of ${entry.pages}…`);
        const page = await entry.document.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(2, 1800 / Math.max(baseViewport.width, baseViewport.height));
        const viewport = page.getViewport({ scale: Math.max(1, scale) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const result = await worker.recognize(canvas);
        output.push(`--- Page ${pageNumber} · OCR confidence ${Math.round(result.data.confidence)}% ---\n${result.data.text.trim()}`);
        canvas.width = 0; canvas.height = 0;
        pagesDone++;
        onProgress(`OCR complete for ${pagesDone} of ${total} pages…`);
      }
      if (entry.truncated) output.push(`[Stopped after ${MAX_PDF_PAGES} of ${entry.document.numPages} pages.]`);
      await entry.document.destroy();
    } else {
      onProgress(`Reading ${file.name}…`);
      const result = await worker.recognize(file);
      output.push(`--- OCR confidence ${Math.round(result.data.confidence)}% ---\n${result.data.text.trim()}`);
      pagesDone++;
      onProgress(`OCR complete for ${pagesDone} of ${total} pages…`);
    }
  }
  return { text: output.join('\n\n'), confidence: null, pages: pagesDone, truncated: totalPages.some(entry => entry.truncated) };
}

export function suggestInvoiceFields(text) {
  const first = pattern => text.match(pattern)?.[1]?.trim() || '';
  const amount = raw => {
    const value = Number(String(raw || '').replace(/,/g, ''));
    return Number.isFinite(value) && value > 0 ? String(value) : '';
  };
  const date = raw => {
    if (!raw) return '';
    const value = raw.trim().replace(/[.]/g, '/');
    const iso = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
    const numeric = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
    if (numeric) return `${numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]}-${numeric[2].padStart(2, '0')}-${numeric[1].padStart(2, '0')}`;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
  };
  const invoiceDate = first(/(?:invoice|tax invoice|bill)\s*date\s*[:#-]?\s*(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i);
  const dueDate = first(/(?:due\s*date|payment\s*due|pay\s*by)\s*[:#-]?\s*(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i);
  const fields = {
    invoiceNumber: first(/(?:tax\s*)?invoice\s*(?:no\.?|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]{2,})/i),
    invoicePo: first(/(?:purchase\s*order|\bP\.?O\.?)\s*(?:no\.?|number|#|ref(?:erence)?)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]{2,})/i),
    invoiceAmount: amount(first(/(?:grand\s*total|amount\s*due|total\s*amount|invoice\s*total|net\s*payable|total)\s*(?:\(.*?\))?\s*[:#-]?\s*(?:₹|INR|Rs\.?\s*)?([\d,]+(?:\.\d{1,2})?)/i)),
    invoiceDate: date(invoiceDate),
    dueDate: date(dueDate)
  };
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
}
