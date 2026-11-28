# LUMEN Mini Checkout — Test Results and Defects

> Fill every `TBD` with what you actually observed. Delete this note before submitting.

## 1. Environment

| Item | Value |
|---|---|
| Date | 28 Nov 2026 |
| OS | TBD (e.g. Windows 11) |
| Node | TBD (`node -v`) |
| Playwright | TBD (`npx playwright --version`) |
| Browsers | Chromium, Firefox, WebKit, Pixel 7 emulation (Chromium) |
| Manual browser | TBD (Chrome version from `chrome://version`) |

## 2. Automated run summary

| Run | Command | Result | Time | Evidence |
|---|---|---|---|---|
| Full suite | `npm test` | TBD / 76 passed | TBD | `evidence/report-summary.png` |
| Stability check | `npx playwright test --repeat-each=3` | TBD / 228 passed, TBD flaky | TBD | `evidence/report-summary.png` |
| Required checks only | `npm run test:required` | TBD / 3 passed (Chromium) | TBD | `evidence/report-required.png` |

Full HTML report: `evidence/playwright-report/index.html` (open in a browser; every test can be clicked for steps).

## 3. Automated results per test

| ID | Test | Chromium | Firefox | WebKit | Mobile |
|---|---|---|---|---|---|
| TC-01 | Successful checkout shows confirmation + reference | TBD | TBD | TBD | TBD |
| TC-02 | Missing name blocks checkout, keeps cart | TBD | TBD | TBD | TBD |
| TC-03 | Quantity change updates exact totals | TBD | TBD | TBD | TBD |
| VAL-01 | Empty cart blocked, name kept | TBD | TBD | TBD | TBD |
| VAL-02 | Spaces-only name treated as blank | TBD | TBD | TBD | TBD |
| VAL-03 | Errors clear once fixed | TBD | TBD | TBD | TBD |
| VAL-04 | Both errors shown together | TBD | TBD | TBD | TBD |
| CART-01 | + / − buttons update totals | TBD | TBD | TBD | TBD |
| CART-02 | Removing all items → empty cart | TBD | TBD | TBD | TBD |
| CART-03 | Quantity capped at 10 | TBD | TBD | TBD | TBD |
| CART-04 | Blank quantity restored | TBD | TBD | TBD | TBD |
| CART-05 | Typing 10 keeps focus | TBD | TBD | TBD | TBD |
| CART-06 | Zero removes item after leaving field | TBD | TBD | TBD | TBD |
| ORD-01 | Same-tick double submit → one order | TBD | TBD | TBD | TBD |
| ORD-02 | Start New Order resets | TBD | TBD | TBD | TBD |
| ORD-03 | Real double-click → one confirmation | TBD | TBD | TBD | TBD |
| DEF-01 reg. | One price per product | TBD | TBD | TBD | TBD |
| DEF-02 reg. | Name error visible | TBD | TBD | TBD | TBD |

## 4. Manual test results

| ID | Browser | Expected | Actual (what you saw) | Result | Evidence |
|---|---|---|---|---|---|
| MT-01 Empty cart | TBD | Cart error, name kept, no confirmation | TBD | TBD | `evidence/manual/MT-01-empty-cart.mp4` |
| MT-02 Empty cart + blank name | TBD | Both errors, focus on cart error | TBD | TBD | `evidence/manual/MT-02.png` |
| MT-03 Double-click | TBD | One confirmation, one reference | TBD (write the real reference) | TBD | `evidence/manual/MT-03-double-click.mp4` |
| MT-04 Rapid clicks | TBD | Reference never changes | TBD | TBD | `evidence/manual/MT-04-rapid-clicks.mp4` |
| MT-05 Enter spam | TBD | One confirmation | TBD | TBD | `evidence/manual/MT-05.png` |
| MT-06 Keyboard only | TBD | All reachable, focus visible | TBD | TBD | `evidence/manual/MT-06.png` |
| MT-07 Mobile viewport | TBD | Readable, tappable | TBD | TBD | `evidence/manual/MT-07.png` |
| MT-08 Firefox double-click | Firefox TBD | Same as Chrome | TBD | TBD | `evidence/manual/MT-08.png` |

## 5. Defect log

### DEF-01 — Product cards showed a different price from the price charged

| Field | Detail |
|---|---|
| Severity | High (customer sees one price and is charged another) |
| Found | 27 Nov 2026, during AI-assisted code review (Claude) of `index.html`; TBD: "confirmed in Chrome before fixing" **or** "not reproduced before the fix" (write whichever is true) |
| Version | Commit TBD (before the fix) |
| Steps | 1. Open the page. 2. Read the price on each product card. 3. Add each product and read the unit price in the cart. |
| Expected | Each card shows exactly one price, equal to the cart's unit price (Notebook ₹249.50, Mug ₹99.99). |
| Actual | Notebook card showed ₹499.00 while the cart charged ₹249.50. Mug card showed both ₹799.00 and ₹99.99. |
| Root cause | Old hardcoded prices stayed in the HTML after prices moved to the JavaScript `PRODUCTS` object. |
| Fix | Each card has one empty `data-price-for` element, filled from `PRODUCTS`. Commit TBD. |
| Verification | `DEF-01 regression` test passes on all 4 projects. |
| Evidence | Before: TBD (`evidence/defects/DEF-01-before.png`). After: `evidence/defects/DEF-01-after.png` |
| Status | Fixed |

### DEF-02 — "Full name is required." never appeared under the name field

| Field | Detail |
|---|---|
| Severity | Medium (checkout was still blocked, but the field-level message was missing) |
| Found | 27 Nov 2026, during AI-assisted code review (Claude); TBD: confirmed in browser before fixing, or not |
| Version | Commit TBD (before the fix) |
| Steps | 1. Add Studio Notebook. 2. Leave Full name blank. 3. Click Place Order. |
| Expected | "Full name is required." appears below the field and the field is marked invalid. |
| Actual | No message under the field; only the top-level error was shown. |
| Root cause | `<p id="name-error" hidden>`: the script set its text but never removed `hidden`. |
| Fix | Removed `hidden`; CSS `.field-error:empty { display: none; }` hides it when empty. Commit TBD. |
| Verification | `DEF-02 regression` and TC-02 pass on all 4 projects. |
| Evidence | Before: TBD. After: `evidence/defects/DEF-02-after.png` |
| Status | Fixed |

### ISS-01 — Quantity row was rebuilt on every keystroke (fixed before it was observed)

Found in code review: the quantity `input` handler re-rendered the whole cart row on each keystroke, replacing the field the customer was typing in. This could move the cursor (so typing "10" might not give 10) and typing `0` removed the row immediately. It was fixed before being reproduced in a browser, so it is logged as an issue, not a confirmed defect. Fix: totals update in place while typing; the row is rebuilt only when the customer leaves the field. Covered by CART-05 and CART-06.

### New defects from manual testing

TBD: log any problem found in section 4 here, in the same format. If none were found, write: "No new defects found during manual testing."

## 6. Observations and known limitations (by design, not defects)

- While a quantity field shows blank or `0`, totals keep the previous quantity until the customer leaves the field. This stops the row from disappearing mid-typing (see CART-06).
- A quantity typed with a leading zero (`05`) is rejected and restored to the previous value.
- Chrome blocks letters in the number field; Firefox lets them be typed but restores the previous value on leaving the field.
- The "name too long" check can't be reached by typing because of `maxlength="60"`. It is kept as a safety net.
- There is no backend, so the `submitting` state lasts one synchronous step. Duplicate orders are prevented by the status check at the top of the submit handler plus the disabled button (ORD-01, ORD-03).
- Reloading the page clears the cart (no storage, by design).