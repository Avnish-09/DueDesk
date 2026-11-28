# DueDesk official-source test data

This folder holds a small, attributed sample from Indian government sources for testing data handling and evidence boundaries.

## Files

- `samadhaan-respondent-report.csv` is an aggregate snapshot transcribed from the Ministry of MSME's public Samadhaan respondent report. It contains 13 respondent categories, not invoice records.
- `samadhaan-respondent-report.metadata.json` records the source, retrieval date, field meanings, and expected category totals for validation.
- `champions-case-summaries.json` contains one public delayed-payment success-story summary with individual and enterprise identifiers removed. Its invoice-level fields are intentionally null because the publication does not provide the supporting records.

## What this data can test

- CSV ingestion, rupee-crore units, category totals, and aggregate charts using Samadhaan data.
- Redaction and missing-evidence handling for a government-published case narrative.
- A guard that prevents aggregate statistics or a case summary from being treated as an invoice, purchase order, goods receipt, acceptance, or buyer email.

It cannot validate invoice matching, due-date calculations, or collection recommendations. For those, add supplier-authorized and anonymized invoice, PO, delivery/acceptance, payment, and correspondence records with a verified expected result.

## Source and reuse notes

The figures were transcribed from the Ministry of MSME's live [Respondent Report](https://samadhaan.msme.gov.in/MyMsme/MSEFC/MSEFC_ReportWelcome.aspx?OuterRpt=2), retrieved 2026-11-29. The report page does not show an as-of date in its rendered table, so the retrieval date is not a claim about the reporting period. Amounts remain in INR crore as published. The CSV omits the report's Grand Total row so it will not be double-counted; expected totals are in the metadata file.

The case narrative was redacted from the Ministry of MSME's [CHAMPIONS Compendium of Success Stories](https://www.champions.gov.in/Docs/Success_Stories.pdf). Personal names, phone numbers, email addresses, Udyam identifiers, and grievance identifiers were excluded. Only the story's reported claim and partial-payment amounts are retained. The calculated remainder is not included because the public summary is not a source invoice or ledger.

The [MSME ODR scheme guidelines](https://odr.msme.gov.in/assets/pdf/MSE_Scheme_on_ODR_for_Delayed_Payment_Guidelines.pdf) describe application data and supporting-document categories, including work orders, agreements, invoices, payment details, and due amounts. They are useful for designing validation cases; they are not case records.

No explicit reuse licence was found on the live report or the success-story PDF. Keep the source attribution, use only the limited fields stored here, and confirm reuse terms before publishing a redistributed dataset.

