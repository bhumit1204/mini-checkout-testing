# LUMEN Mini Checkout — Test Results and Defects

## 1. Environment

| Item | Value |
|---|---|
| Date | 28 Nov 2026 |
| OS | Windows 11 Home Single Language |
| Node | v22.20.0 |
| Playwright | 1.65.1 |
| Automated browsers | Chromium, Firefox, WebKit (Safari engine), Pixel 7 emulation (Chromium) |
| Manual browsers | Dia browser (Chromium 158.0.8127.89) for MT-01 to MT-07; Firefox 161.0 for MT-08 |

## 2. Automated run summary

| Run | Command | Result | Time | Evidence |
|---|---|---|---|---|
| Full suite | `npm test` | 72 / 72 passed (18 tests × 4 projects) | 42.2 s | `evidence/automated/01-report-summary-216-passed-4-browsers.png` |
| Stability check | `npx playwright test --repeat-each=3` | 216 / 216 passed, 0 flaky, 0 failed | 2.3 min | `evidence/automated/01-report-summary-216-passed-4-browsers.png` |
| Required checks only | `npm run test:required` | 12 / 12 passed (3 tests × 4 projects) | 12.8 s | `evidence/automated/02-required-checks-only.png` |

`retries` is set to 0, so every pass above is a first-attempt pass.

## 3. Automated results per test

All 18 tests passed on all 4 projects, in the full run and in all 3 repeats.

| ID | Group | Test | Chromium | Firefox | WebKit | Mobile |
|---|---|---|---|---|---|---|
| TC-01 | Required | Successful checkout shows confirmation + reference | ✅ | ✅ | ✅ | ✅ |
| TC-02 | Required | Missing name blocks checkout, keeps cart | ✅ | ✅ | ✅ | ✅ |
| TC-03 | Required | Quantity change updates exact totals (₹349.49 → ₹549.47) | ✅ | ✅ | ✅ | ✅ |
| VAL-01 | Validation | Empty cart blocked, typed name kept | ✅ | ✅ | ✅ | ✅ |
| VAL-02 | Validation | Spaces-only name treated as blank | ✅ | ✅ | ✅ | ✅ |
| VAL-03 | Validation | Errors clear once fixed | ✅ | ✅ | ✅ | ✅ |
| VAL-04 | Validation | Empty cart + blank name show both errors | ✅ | ✅ | ✅ | ✅ |
| CART-01 | Cart maths | + / − buttons update totals; − disabled at 1 | ✅ | ✅ | ✅ | ✅ |
| CART-02 | Cart maths | Removing all items shows empty cart | ✅ | ✅ | ✅ | ✅ |
| CART-03 | Cart maths | Quantity capped at 10 | ✅ | ✅ | ✅ | ✅ |
| CART-04 | Cart maths | Blank quantity restored after leaving field | ✅ | ✅ | ✅ | ✅ |
| CART-05 | Cart maths | Typing "10" keeps focus, ₹999.90 | ✅ | ✅ | ✅ | ✅ |
| CART-06 | Cart maths | Zero removes item only after leaving field | ✅ | ✅ | ✅ | ✅ |
| ORD-01 | Order integrity | Two submits in the same tick → one order | ✅ | ✅ | ✅ | ✅ |
| ORD-02 | Order integrity | Start New Order returns to a clean checkout | ✅ | ✅ | ✅ | ✅ |
| ORD-03 | Order integrity | Real double-click → one confirmation | ✅ | ✅ | ✅ | ✅ |
| DEF-01 reg. | Defect regressions | One price per product, from the JS source | ✅ | ✅ | ✅ | ✅ |
| DEF-02 reg. | Defect regressions | Name error visible under the field | ✅ | ✅ | ✅ | ✅ |

## 4. Manual test results

Performed by hand on 28 Nov 2026. Each test started with a page reload (clean state).

| ID | Browser | Expected | Actual (observed) | Result | Evidence |
|---|---|---|---|---|---|
| MT-01 Empty cart | Dia (Chromium 158) | Cart error, name kept, no confirmation | Cart error shown; "Asha Test" still in the name field; no name error; no confirmation. Adding a notebook cleared the error. | Pass | `evidence/manual/MT-01-empty-cart.mp4` |
| MT-02 Empty cart + blank name | Dia (Chromium 158) | Both errors, focus on cart error | Both messages shown; name field outlined red. | Pass | `evidence/manual/MT-02-both-errors.png` |
| MT-03 Double-click | Dia (Chromium 158) | One confirmation, one reference | Double-clicked Place Order at 0:06. One "Order confirmed!", reference LUM-990E880C7D4A, unchanged for the rest of the clip. | Pass | `evidence/manual/MT-03-double-click.mp4` |
| MT-04 Rapid clicks | Dia (Chromium 158) | Reference never changes | 5–6 fast clicks. One confirmation, reference LUM-EEB556BFAB42 did not change. | Pass | `evidence/manual/MT-04-rapid-clicks-one-confirmation.mp4` |
| MT-05 Enter spam | Dia (Chromium 158) | One confirmation | Enter pressed repeatedly in the name field. One confirmation, reference LUM-0615A091A8E9. | Pass | `evidence/manual/MT-05-enter-key-spam-one-confirmation.mp4` |
| MT-06 Keyboard only | Dia (Chromium 158) | All controls reachable, focus visible | Full checkout with Tab / Enter / Space only. Focus outline visible on buttons and the quantity box; focus moved to "Order confirmed!" after placing the order. | Pass | `evidence/manual/MT-06a-keyboard-focus-add-to-cart.png`, `MT-06b-keyboard-focus-quantity-box.png`, `MT-06c-keyboard-focus-after-confirmation.png` |
| MT-07 Mobile viewport | Dia (Chromium 158) DevTools device mode, default phone preset (exact model not recorded) | Readable, tappable | Single-column layout, no sideways scroll, all controls tappable, checkout completed. | Pass | `evidence/manual/MT-07a-mobile-cart.png`, `MT-07b-mobile-confirmation.png` |
| MT-08 Firefox | Firefox 161.0 | Same as Chrome | Double-click gave one confirmation. Firefox let "abc" be typed in the quantity box; leaving the field restored the previous value. | Pass | `evidence/manual/MT-08a-firefox-double-click-confirmation.png`, `MT-08b-firefox-letters-in-quantity.png` |

**No new defects were found during manual testing.**

## 5. Defect log

Both defects below were found while building the app and are fixed. Both are present in the first commit `f650c54`, so anyone can reproduce them from git history. Each is now guarded by an automated regression test.

### DEF-01 — Product cards showed a different price from the price charged

| Field | Detail |
|---|---|
| Severity | High (customer sees one price and is charged another) |
| Found | 27 Nov 2026, during AI-assisted code review (Claude) of `index.html` |
| Version | Commit `f650c54` (first commit; defect present) |
| Steps | 1. Open the page. 2. Read the price on each product card. 3. Add each product and read the unit price in the cart. |
| Expected | Each card shows exactly one price, equal to the cart's unit price (Notebook ₹249.50, Mug ₹99.99). |
| Actual | Notebook card showed ₹499.00 while the cart charged ₹249.50. Mug card showed both ₹799.00 and ₹99.99. |
| Root cause | Old hardcoded prices stayed in the HTML after prices moved to the JavaScript `PRODUCTS` object. |
| Fix | Each card has one empty `data-price-for` element, filled from `PRODUCTS`. Commit `abba6fb`. |
| Verification | `DEF-01 regression` passes on all 4 projects (216/216 run). |
| Evidence | Before: present in commit `f650c54` (reproduce with `git show f650c54:index.html`). Screenshot: `evidence/defects/DEF-01-before-fix.png`. After: regression test result in `evidence/automated/01-report-summary-216-passed-4-browsers.png`. |
| Status | Fixed |

### DEF-02 — "Full name is required." never appeared under the name field

| Field | Detail |
|---|---|
| Severity | Medium (checkout was still blocked, but the field-level message was missing) |
| Found | 27 Nov 2026, during AI-assisted code review (Claude) |
| Version | Commit `f650c54` (first commit; defect present) |
| Steps | 1. Add Studio Notebook. 2. Leave Full name blank. 3. Click Place Order. |
| Expected | "Full name is required." appears below the field and the field is marked invalid. |
| Actual | Only the top-level error "Please enter your full name." was shown above Place Order. Nothing appeared under the name field. |
| Root cause | `<p id="name-error" hidden>`: the script set its text but never removed `hidden`. |
| Fix | Removed `hidden`; CSS `.field-error:empty { display: none; }` hides it when empty. Commit `abba6fb`. |
| Verification | `DEF-02 regression` and TC-02 pass on all 4 projects. |
| Evidence | Before: present in commit `f650c54` (reproduce with `git show f650c54:index.html`). Screenshot: `evidence/defects/DEF-02-before-fix.png`. After: regression test result in `evidence/automated/01-report-summary-216-passed-4-browsers.png`. |
| Status | Fixed |

### ISS-01 — Quantity row was rebuilt on every keystroke (fixed before it was observed)

Found in code review: the quantity `input` handler re-rendered the whole cart row on each keystroke, replacing the field the customer was typing in. This could move the cursor (so typing "10" might not give 10), and typing `0` removed the row immediately. It was fixed before being reproduced in a browser, so it is logged as an issue, not a confirmed defect. Fix: totals update in place while typing; the row is rebuilt only when the customer leaves the field. Covered by CART-05 and CART-06.

## 6. Observations and known limitations (by design, not defects)

- While a quantity field shows blank or `0`, totals keep the previous quantity until the customer leaves the field. This stops the row from disappearing mid-typing (see CART-06).
- A quantity typed with a leading zero (`05`) is rejected and restored to the previous value.
- Chromium-based browsers block letters in the number field; Firefox lets them be typed but restores the previous value on leaving the field (MT-08).
- The "name too long" check can't be reached by typing because of `maxlength="60"`. It is kept as a safety net.
- There is no backend, so the `submitting` state lasts one synchronous step. Duplicate orders are prevented by the status check at the top of the submit handler plus the disabled button (ORD-01, ORD-03, MT-03 to MT-05).
- Reloading the page clears the cart (no storage, by design).