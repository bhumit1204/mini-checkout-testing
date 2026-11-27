# LUMEN Mini Checkout — Test Results and Defects

## Execution evidence (November 27, 2026)

- JavaScript syntax: **PASS** (`node --check script.js`).
- Browser engine: system Chromium driven by Python Playwright, with fresh browser pages per check and reduced motion enabled.
- Browser procedure: exact HTML/CSS/JS loaded into a browser page because local URL navigation was blocked by this environment. These checks exercise real browser DOM interactions, but **do not substitute for running** `npm test` against the local Node server.
- Browser regression checks: **8/8 passed** after applying fixes. Details in `evidence/browser-check-results.json`.
- Local Node HTTP server smoke check: **PASS**, GET `/`, `/style.css`, and `/script.js` all returned HTTP 200 with expected content types.
- JavaScript `@playwright/test` suite: **NOT RUN** here (npm registry access unavailable; install/test on your own machine before submitting).
- Physical manual MT-01/MT-02: **PENDING**; parallel browser-scripted reproductions passed. Do not report these as manually completed before performing them yourself.

| ID | Check actually performed | Outcome | Evidence |
| --- | --- | --- | --- |
| B-01 | Product cards show exactly ₹249.50 and ₹99.99, no legacy prices | PASS | `evidence/fixed-product-prices.png` |
| B-02 | Blank name shows inline field error; cart and ₹249.50 preserved | PASS | `evidence/fixed-required-name-validation.png` |
| B-03 | Empty cart and blank name show both messages; no order | PASS | `evidence/manual-empty-cart.png` (browser-scripted, not manual sign-off) |
| B-04 | Typing quantity 10 preserves focus; total ₹999.90 | PASS | `evidence/quantity-ten-in-place.png` |
| B-05 | Typing 0 doesn't remove row until blur | PASS | `evidence/browser-check-results.json` |
| B-06 | 3 × ₹99.99 + ₹249.50 = ₹549.47 exactly | PASS | `evidence/browser-check-results.json` |
| B-07 | Rapid double click produces one unchanged reference; reset works | PASS | `evidence/manual-rapid-double-click.png` (browser-scripted, not manual sign-off) |
| B-08 | Successful checkout after name validation; confirmation heading focuses | PASS | `evidence/browser-check-results.json` |

## Defect log

### DEF-01 — Conflicting catalog prices

- **Discovery:** Reviewer code review; reviewer reported a browser-confirmed mismatch/duplicate-price display in their working HTML.
- **Reproduction steps (prior version):** Open the page and inspect the Notebook and Mug prices; compare them with prices charged after Add to Cart.
- **Expected:** Each card displays exactly the corresponding charged unit price.
- **Reported actual:** Notebook card displayed ₹499.00 while cart charged ₹249.50; Mug displayed legacy ₹799.00 and, in the reviewer's local markup, a second ₹99.99 span.
- **Root cause:** Legacy hardcoded HTML prices alongside a new JS-generated price span.
- **Correction:** Both cards now contain exactly one empty `data-price-for` placeholder; `PRODUCTS` supplies prices.
- **Regression verification:** PASS in Chromium; evidence `evidence/fixed-product-prices.png`.
- **Status:** Fixed and regression-verified. Original pre-fix screenshot not provided; the attached screenshot documents the corrected page, not the reported failure.

### DEF-02 — Inline required-name message hidden

- **Discovery:** Reviewer code review; reviewer reported checking the behavior in their browser.
- **Reproduction steps (prior version):** Add a product, leave Full name blank, click Place Order.
- **Expected:** Inline `Full name is required.` appears below the name input; no order confirmation.
- **Reported actual:** The inline paragraph still had the `hidden` attribute and the message never displayed below the field.
- **Root cause:** JavaScript set text content but never removed the HTML `hidden` attribute.
- **Correction:** Removed `hidden` from the name error element and added `:empty` CSS display handling.
- **Regression verification:** PASS in Chromium; evidence `evidence/fixed-required-name-validation.png`.
- **Status:** Fixed and regression-verified. Original pre-fix screenshot not provided; attached image is after the fix.

### Additional implementation issue — Quantity input rerender

- **Discovery:** Reviewer code review (potential user-facing defect, not separately established in a before-fix browser screenshot).
- **Cause:** Original input handler called `render()` on each keystroke and replaced the focused input.
- **Correction:** `renderSummary()` updates numbers and button states in place; full rerender occurs after commit/structural change.
- **Regression verification:** Quantity `10` focus and ₹999.90 total PASSED. Quantity `0` committed removal PASSED.
- **Status:** Fixed and regression-verified.

## Pending final submission sign-off

- Run `npm install`, `npx playwright install chromium`, and `npm test` on your computer. Record the full Playwright test result here and include a terminal/report screenshot.
- Manually perform MT-01 and MT-02 by interacting with the locally running page. Update each status to PASS or FAIL, record actual behavior, and retain relevant screenshots.
- If either check reveals a new problem, log it with steps, expected versus actual, and evidence. Never fabricate a defect or a successful run.
