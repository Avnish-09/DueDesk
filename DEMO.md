# Demo recording outline

Target length: 2–3 minutes. Use only the synthetic cases bundled with the app.

1. Show the Receivables overview and the synthetic-data indicator.
2. Open DD-24018. Point out the invoice/PO amount match, buyer acceptance evidence, due date, and rule-based next step.
3. Run Agent review. Show the two read-only tool steps and explain that Nemotron calls them only when `NVIDIA_API_KEY` is configured; otherwise the deterministic fallback is clearly labeled. Point out the separate authoritative rule result.
4. Prepare the payment follow-up. Show the draft mode label and explicitly state that copying is manual and no message is sent.
5. Open DD-24020. Show the accepted ₹3,00,000 amount versus the ₹3,20,000 invoice and the buyer's stated ₹20,000 dispute. Assemble the review packet; note that nothing is filed.
6. Open DD-24019 to show the missing buyer acceptance proof and the decision not to mark it ready for collection.
7. Open Evaluation and explain that labels and time proxies are synthetic, with no human baseline or customer validation.

Before recording, confirm no key appears in terminal output or `.env`, and use a clean browser profile without personal information.

