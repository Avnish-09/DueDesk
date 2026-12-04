# DueDesk

**The AI Receivables Office for Small Indian Suppliers.**

**Clarity before the chase.**

DueDesk brings receivables evidence, AI-powered case intelligence, authoritative financial checks, and human-guided actions into one workspace. It connects invoices, purchase orders, delivery proof, acceptance evidence, payment records, and buyer correspondence so suppliers can understand each receivable and its next step.

The workspace brings together three capabilities:

- **Receivables:** connected case records, evidence review, payment checks, and contextual follow-up preparation.
- **Evaluation:** a reproducible view of the prototype's fixed synthetic test set.
- **Official Data:** browsing and inspection of attributed government public-data aggregates, including MSME-related datasets, with source and data-quality context.

DueDesk is a hackathon prototype demonstrated with synthetic receivables cases. It is not a collections, legal, accounting, or filing service.

## Live demo

[https://duedesk-tau.vercel.app/](https://duedesk-tau.vercel.app/)

The production demo includes a live NVIDIA Nemotron-powered case-review experience. The demonstrated production model is **NVIDIA Nemotron 3.5 Lightning 30B A3B** (nvidia/nemotron-3.5-lightning-30b-a3b).

## What DueDesk does

### 1. One connected receivables case

DueDesk organizes six record types around a receivable:

1. Invoice — the amount claimed.
2. Purchase order — the buyer's order and terms.
3. Delivery proof — evidence that goods or services were delivered.
4. Acceptance evidence — evidence that the buyer accepted delivery.
5. Payment records — amounts recorded against the invoice.
6. Buyer correspondence — commitments, queries, and payment-related context.

The connected case view makes evidence, missing records, mismatches, payment information, and the next review step easier to understand.

### 2. AI-powered case intelligence

The agent review workflow uses structured tools to read case records and check deterministic rules:

**read_case_records → check_case_rules → Nemotron explanation → human review**

NVIDIA Nemotron interprets the supplied case context and deterministic rule results, then produces a contextual explanation. The model explains the case; it does not own the financial truth.

### 3. Authoritative financial checks

The deterministic rule engine owns date comparisons, balances, PO matching, required-document checks, dispute detection, case statuses, and recommendations. The interface presents the rule result separately from the AI explanation.

### 4. Human-guided follow-up

DueDesk prepares follow-up wording using the case context. A person reviews the draft and decides whether to use it. Approved drafts are available to copy; messages are not sent automatically.

### 5. Official public data

The **Official Data** section provides a dedicated place to browse attributed government public-data aggregates and inspect their source and quality context.

The included MSME-related examples cover:
- Ministry of MSME Samadhaan respondent-report aggregates.
- Year-wise UAM registrations and shutdowns.
- UAM closures by state and union territory.

The interface surfaces dataset information, parsed fields, loaded records, validation results, retrieval dates, reporting-date context, collection method, source attribution, and reuse notes where available.

**Important distinction:** these are aggregate public statistics, not invoice-level evidence. They cannot establish an individual supplier's invoice status, outstanding balance, payment, or case recommendation. The Samadhaan respondent-report table, for example, does not state a reporting date; its retrieval date is recorded separately and must not be presented as the reporting period.

The Official Data view also supports local inspection of a visitor-selected CSV. The file is processed in browser chunks and is not uploaded to the DueDesk server.

## Explore the demo

1. Open receivables case **DD-24018** and inspect the invoice, PO, GRN/acceptance, and buyer-email cross-checks.
2. Run **AI-assisted case review** to see Nemotron explain the supplied evidence and deterministic rule results.
3. Review the authoritative due-date and balance result, then prepare a contextual follow-up draft for human review.
4. Select **DD-24020** to inspect the ₹20,000 setup-charge exception and assemble its evidence packet for review.
5. Select **DD-24019** to see why a carrier challan is not treated as buyer acceptance proof.
6. Open **Evaluation** to review and download the fixed synthetic test-set metrics.
7. Open **Official data** to browse the attributed government-source datasets and their validation and provenance details.
8. Choose a local CSV to inspect its header, row count, row-width issues, and a small preview.
9. Select **Review original documents** to attach source files, OCR PDFs or images locally, inspect suggested invoice fields, and run deterministic checks.
10. In **Official data**, open a linked government source and use **OCR a government document** to extract its text in the browser for comparison or download.

## Run locally

Requires Node.js 20 or newer. No packages need to be installed.

```sh
cd DueDesk
cp .env.example .env
# Optionally add an NVIDIA API key for Nemotron drafting and review explanations.
npm run dev
```

Open [http://localhost:4173](http://localhost:4173). The server binds to 127.0.0.1.

On PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Set NVIDIA_API_KEY in the local environment file to enable NVIDIA-powered wording for drafts and AI-assisted case explanations. The repository's local default model is nvidia/nemotron-3.5-bolt-e4b; set NVIDIA_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b to use the model demonstrated in the production pitch environment, where available. Case facts, statuses, balances, and recommendations remain deterministic regardless of model selection.

Keep .env and .env.local private. They are ignored by Git. Never put credentials in screenshots, videos, or repository files.

## Decision and AI architecture

The architecture separates three responsibilities:

| Layer | Responsibility |
| --- | --- |
| DueDesk rule engine | Authoritative balances, dates, evidence checks, case status, and recommendations |
| NVIDIA Nemotron | Contextual explanations and AI-assisted wording based on supplied records and rule results |
| Human reviewer | Reviews case intelligence and controls decisions and communications |

The read-only review endpoint (/api/agent-review) accepts a bundled case ID and loads the fixture on the server; it does not trust client-provided case facts. Nemotron can explain those server-loaded records and deterministic rule results, but cannot calculate or change status, balances, evidence requirements, or recommendations.

Nemotron can also rewrite deterministic follow-up and packet drafts. Concrete invoice facts are checked before model wording is shown. If an NVIDIA key is not configured or the endpoint is unavailable, the app retains a deterministic drafting/review experience. The model does not process uploaded original documents.

Original-document OCR runs locally in the browser. Extracted text and field candidates are presented for human verification; a reviewer must check each value against its source. Original files are not uploaded to the DueDesk server.

The API key stays server-side in the local environment. Never prefix it with a browser-exposed variable or commit it. Set NVIDIA_BASE_URL only when using a compatible NVIDIA endpoint.

## Prototype evaluation

The repository includes evaluation/labels.json, a fixed labeled synthetic set. The current prototype evaluation reports:

- **5/5** status matches against the fixed expected labels.
- **95%** document coverage (19 of 20 attached required records).
- **0** false overdue flags in the controlled test set.

These results come from five synthetic test cases evaluated using deterministic case rules. The labels are hand-authored expected outcomes, not independent human annotations. The figures are a reproducible prototype check, not a real-world accuracy benchmark or independent validation.

Packet-preparation time values are illustrative synthetic assumptions, not stopwatch observations. No human baseline, supplier interview, willingness-to-pay study, customer validation, or ROI measurement has been completed. Do not present these sample metrics as real-world performance.

## Official source test data

test-data/official/ contains three attributed MSME aggregate CSV snapshots from the Ministry of MSME and parliamentary answers, plus one redacted public case narrative. They exercise data import, field parsing, totals, date ranges, and source handling.

Each CSV has a matching metadata file describing its source link, reporting date, retrieval date, field definitions, validation expectations, reuse note, and limitations. The folder README documents the sources, units, and collection methods.

These datasets are public aggregates. They do not contain individual invoice, PO, delivery/acceptance, payment, or buyer-correspondence evidence, and cannot validate a particular case's payment status or recommendation accuracy. Retain source attribution and confirm reuse terms before redistribution.

## Product context and initial customer hypothesis

The initial customer hypothesis is an owner or accounts-receivable operator at a small Indian manufacturing or distribution supplier that sells on B2B credit and has a small finance team. This segment remains a hypothesis to validate through supplier interviews. Willingness to pay, pricing, and ROI require customer discovery and a paid pilot.

## Technology

- **Application:** HTML, CSS, and browser JavaScript.
- **Server:** Node.js built-in HTTP server.
- **Hosting:** Vercel.
- **AI integration:** NVIDIA Nemotron through NVIDIA's OpenAI-compatible chat completions endpoint.
- **Data and logic:** Structured JSON case records and deterministic case analysis.
- **Development:** OpenAI Codex.
- **Fonts:** DM Sans, Manrope, and DM Mono via Google Fonts, with system sans-serif fallbacks.

There are no third-party runtime package dependencies.

## Local document and data handling

- OCR supports English PDFs (up to 20 pages per run) and PNG/JPEG/WebP images.
- Per-file limit: 25 MB; total limit: 50 MB; maximum 10 files per run.
- OCR code, PDF rendering support, and language data are fetched from pinned public CDNs.
- Uploaded document bytes and OCR text stay in browser memory for the session; verify every extracted value against its source.
- Large CSV files can be inspected locally in browser chunks up to 500 MB. The selected CSV is not sent to the DueDesk server.
- Scanned tables and handwriting can be misread, and column layout may not be preserved.
- Bundled synthetic case statuses use a fixed evaluation date of 1 Oct 2025 so results are reproducible; original-case checks use the current date.
- Human review decisions on bundled cases are stored in this browser's local storage, not a server audit log. Original-case decisions, OCR text, and file previews last only for the open browser session. Review outcomes do not alter deterministic case results.

Use synthetic data for this prototype demonstration; do not enter production debtor or invoice records.

## Submission checklist

- [x] Public GitHub repository.
- [ ] Record and link a short demo video showing the end-to-end flow.
- [ ] Keep .env and all API keys out of GitHub and the recording.
- [ ] Add the live demo link and required supporting materials to the Homingo submission form.

Homingo FAQ checked 29 Nov 2026: public GitHub repository, README, and short demo video are required; deployment and pitch deck are described as optional in the FAQ. Published submission window: **4–6 Dec 2026, 11:59 pm IST**. [Official FAQ](https://hackathon.homingo.co.in/faq).
