# DueDesk

**AI receivables office for small Indian suppliers.** DueDesk reviews invoice, PO, delivery, payment, and acceptance evidence, identifies gaps and disputes, and prepares a follow-up draft or review packet. The bundled demo cases are synthetic; a separate local review flow lets a person attach original files, OCR them in the browser, verify extracted field suggestions, and run rule checks.

This is a hackathon demo, not a collections, legal, accounting or filing service. Bundled cases are synthetic. Original files are OCR-processed on the user's device and are not uploaded or retained by DUEdesk. The browser downloads the OCR code, PDF renderer, and English language model from public CDNs. Extracted values are suggestions that require human verification. No email, filing, payment or other external action is performed.

## Live demo

[https://duedesk-tau.vercel.app/](https://duedesk-tau.vercel.app/) — production deployment. Vercel project-level SSO protection and password protection are currently disabled (checked 4 Dec 2026). If the link still asks you to sign in, please report the access issue.

## Run locally

Requires Node.js 20 or newer. No packages need to be installed.

```sh
cd DueDesk
cp .env.example .env
# optionally add an NVIDIA API key to .env or .env.local for Nemotron drafting and review explanations
npm run dev
```

Open [http://localhost:4173](http://localhost:4173). The server binds to `127.0.0.1`. Without a key or if the NVIDIA endpoint is unavailable, the app uses its deterministic drafting template. Keep `.env` private; it is ignored by Git. Never put credentials in screenshots, videos or repository files.

On PowerShell, copy the template with `Copy-Item .env.example .env.local`. Set `NVIDIA_API_KEY` in that local file to enable Nemotron wording for drafts and AI-assisted case explanations. The default model is `nvidia/nemotron-3.5-bolt-e4b`; override it with `NVIDIA_MODEL` if needed. Case facts, statuses and recommendations stay deterministic whether or not the key is configured.

## The demo flow

1. Open the overdue invoice case **DD-24018** and inspect the invoice, PO, GRN/acceptance and buyer email cross-checks.
2. Run **AI-assisted case review** to see Nemotron explain the supplied invoice evidence and deterministic rule results. The authoritative status, amount and next step remain in a separate rule-check panel.
3. Review the due-date and balance recommendation, then prepare a follow-up draft. Nemotron rewrites the wording; if unavailable, the rules-based draft remains available and shows why. A person approves copying; nothing sends automatically.
4. Select **DD-24020** to see the ₹20,000 setup-charge exception and assemble the evidence packet for review.
5. Select **DD-24019** to see why a carrier challan is not treated as buyer acceptance proof.
6. Open **Evaluation** to review and download the synthetic fixed-set metrics.
7. Open **Official data** to inspect three attributed government-source CSV snapshots with row and total checks.
8. Choose a local CSV up to 500 MB to inspect its header, row count, row-width issues, and a small preview. The file is streamed in browser chunks and not sent to the server.
9. Select **Review original documents** to attach case source files, OCR PDFs or images locally, review suggested invoice fields, inspect deterministic checks, and record a session-only reviewer decision.
10. In **Official data**, download one of the linked government source PDFs and use **OCR a government document** to extract its text in the browser for comparison or download.

Synthetic case statuses use a fixed evaluation date of 1 Oct 2025 so results are reproducible. Human review decisions on bundled cases are stored in this browser's local storage, not a server audit log. Original-case decisions, OCR text and file previews last only for the open browser session. Review outcomes do not alter the deterministic case result.

## Decision and AI boundary

Rules in `public/case-analysis.js` own date comparisons, balances, PO matching, required-document checks, dispute detection, case statuses and recommendations. The read-only review endpoint (`/api/agent-review`) accepts a bundled case ID and loads the fixture on the server; it never trusts client-provided case facts. Nemotron can explain those server-loaded records and the deterministic rule check, but cannot calculate or change status, balances, evidence requirements or recommendations. The UI labels this as an AI explanation and shows the authoritative rule result separately. Nemotron also rewrites deterministic follow-up and packet drafts; concrete invoice facts are checked before model wording is shown. If there is no `NVIDIA_API_KEY` or NVIDIA fails, a deterministic summary or draft is shown with a safe fallback reason. No model decides legal eligibility, submits a packet, or performs an external action. Original-document OCR runs locally in the browser; extracted text is shown for review and a small set of field candidates can be applied to empty form fields. A human must verify them; the model does not process uploaded files.

The API key stays server-side in `.env`; never prefix it with a browser-exposed variable or commit it. Set `NVIDIA_BASE_URL` only when using a compatible NVIDIA endpoint.

## Evaluation

`evaluation/labels.json` is the fixed, labeled synthetic set. Its labels are hand-authored expected outcomes, not an independent human annotation. The UI reports exact status matches against those labels, coverage of invoice/PO/delivery/acceptance records, and false overdue flags (a rule flag of overdue when the expected label is another status). The packet-preparation time values are explicitly illustrative synthetic assumptions, not stopwatch observations. No human baseline, supplier interview, willingness-to-pay study, customer validation, or ROI measurement has been completed. Do not report these sample metrics as real-world performance.

## Official source test data

`test-data/official/` contains three attributed MSME aggregate CSV snapshots from the Ministry of MSME and parliamentary answers, plus one redacted public case narrative. They exercise data import, field parsing, totals, date ranges, and source handling; they are not invoice-level records and cannot validate a particular case's payment status or recommendation. The Official data view shows each source and its limitations. See the folder README for sources, units, and collection methods.

## First customer and business hypothesis

The initial customer hypothesis is an owner or accounts-receivable operator at a small Indian manufacturing or distribution supplier that sells on B2B credit and has a small finance team. Interview suppliers before validating this segment. Test willingness to pay through problem interviews and a paid pilot; pricing and ROI remain hypotheses until measured.

## Tools and models used

- OpenAI Codex for project implementation.
- NVIDIA Nemotron (`NVIDIA_MODEL`, default `nvidia/nemotron-3.5-bolt-e4b`) optionally explains server-loaded synthetic records and deterministic rule results, and rewrites follow-up and dispute-packet drafts through NVIDIA's OpenAI-compatible chat completions endpoint. Deterministic rules own case status and recommendations.
- Plain HTML, CSS and browser JavaScript; Node.js built-in HTTP server. No third-party runtime dependencies.
- Google Fonts (DM Sans, Manrope, DM Mono) are loaded remotely by the UI; system sans-serif fallbacks are provided.

## Limitations

OCR supports English PDFs (up to 20 pages per run) and PNG/JPEG/WebP images, with a 25 MB per-file, 50 MB total and 10-file-per-run limit. OCR code and language data are fetched from pinned public CDNs; the uploaded document bytes stay in browser memory. Scanned tables and handwriting can be misread, and column layout may not be preserved. OCR text is not stored after the page session; verify each extracted value against its source. Large CSVs are inspected locally in browser chunks with a 500 MB file limit, but DUEdesk does not yet provide server-side bulk processing or automatically turn aggregate government records into invoice cases. The synthetic dashboard uses a fixed evaluation date of 1 Oct 2025; original-case checks use the current date. Local review notes are not synchronized. It is not legal advice; the dispute packet is only a review aid. Do not use production debtor or invoice data in this prototype.

## Submission checklist

- [x] Publish this folder as a public GitHub repository.
- [ ] Record and link a short demo video showing the end-to-end flow.
- [ ] Keep `.env` and all API keys out of GitHub and the recording.
- [ ] Add the live demo link and any required supporting submission materials to the Homingo submission form.

Homingo FAQ checked 29 Nov 2026: public GitHub repository, README and short demo video are required; deployment and pitch deck are described as optional in the FAQ. Published submission window: **4–6 Dec 2026, 11:59 pm IST**. [Official FAQ](https://hackathon.homingo.co.in/faq).
