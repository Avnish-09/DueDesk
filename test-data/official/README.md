# DueDesk official-source test data

Three attributed government-source CSV snapshots exercise import, parsing, row-count checks, numeric totals, date-range metadata, and the boundary between public aggregates and invoice evidence.

| CSV | Source | Rows | What it can test |
| --- | --- | ---: | --- |
| `samadhaan-respondent-report.csv` | Ministry of MSME Samadhaan Respondent Report | 13 | Aggregate counts, INR-crore fields, category totals |
| `msme-registrations-and-shutdowns-by-year.csv` | Rajya Sabha Question 2016 / Ministry of MSME | 7 | Mixed registration systems, partial-year ranges, numeric counts |
| `uam-closures-by-state-2020-21.csv` | Rajya Sabha Question 1397 / UAM portal | 37 | State/UT labels, zero values, source-total validation |

Each CSV has a matching `.metadata.json` file with its source link, reporting date, retrieval date, field definitions, validation expectations, reuse note, and limitations.

## Data handling notes

- The Samadhaan table is an aggregate respondent report; its rendered table has no reporting date. The retrieval date is not a reporting period.
- The two parliamentary CSVs were transcribed from the official answer tables. The OGD-hosted downloadable CSV endpoints returned HTTP 403 in the collection environment, so the sample records that method and links to the original parliamentary source PDFs.
- The UAM and Udyam rows in the annual snapshot use different reporting ranges during 2020-21. Do not sum them as if they cover the same period.
- The state closure table preserves the source's original state and UT labels and reports data through 30 June 2020.
- None of the files contains individual invoice, PO, delivery/acceptance, payment, or buyer correspondence evidence. They cannot validate DUEdesk's case status, balances, or recommendation accuracy.
- The Official data page processes a visitor-selected CSV locally in the browser, up to 500 MB. It displays a small row preview and does not send the uploaded file to the DUEdesk server.

## Sources

- Ministry of MSME [Samadhaan Respondent Report](https://samadhaan.msme.gov.in/MyMsme/MSEFC/MSEFC_ReportWelcome.aspx?OuterRpt=2), retrieved 2026-11-29. No explicit reuse licence was found on the report page; retain attribution and confirm terms before redistributing.
- OGD [Year-wise UAM registrations and shutdowns resource](https://www.data.gov.in/resource/year-wise-total-msme-registered-and-shut-down-under-udyog-aadhaar-memorandum-uam-2016-17), and its linked [Rajya Sabha answer PDF](https://rsdebate.nic.in/bitstream/123456789/729759/1/PQ_256_21032022_U2016_p328_p330.pdf), report dated 2022-03-16.
- Official [Rajya Sabha answer PDF for Question 1397](https://sansad.in/getFile/annex/256/AU1397.pdf?source=pqars), reporting UAM shutdown counts through 2020-06-30.

These samples test source-aware data ingestion and aggregate views. They do not constitute validation of invoice-level review on real cases.
