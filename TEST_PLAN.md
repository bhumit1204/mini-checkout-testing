# LUMEN Mini Checkout — Risk-Based Test Plan

## 1. Scope

A single-page, frontend-only checkout with two synthetic products. This plan covers:

- Cart actions: add, remove, change quantity (buttons and typing)
- Line totals and order total, calculated exactly in paise
- Validation: empty cart, blank or spaces-only name
- Keeping what the customer typed when validation fails
- Order confirmation with a reference, and preventing duplicate orders
- Behaviour on Chromium, Firefox, WebKit (Safari engine) and a mobile viewport

**Out of scope** (not part of the brief): backend, database, payments, saving the cart across reloads, order-reference uniqueness across devices, testing with a real screen reader.

## 2. Business rules under test

| Rule | Value |
|---|---|
| Products | Studio Notebook ₹249.50, Ceramic Mug ₹99.99. The prices include paise on purpose, so a floating-point error would show up in the totals. |
| Money | All maths in integer paise; displayed with `Intl.NumberFormat('en-IN')`. |
| Quantity | Whole numbers 1–10. Above 10 is capped at 10. `0` removes the item **when the customer leaves the field**. Blank, decimal or negative input is restored to the last valid value on leaving the field. |
| Name | Required. Spaces only counts as blank. Max 60 characters (enforced by `maxlength`). |
| Order | One order per checkout. Reference format: `LUM-` followed by uppercase letters and digits. "Start New Order" resets to a clean state. |
| State | No storage. A page reload always starts a clean checkout. |

## 3. Risk register

| ID | Risk | Impact | Likelihood | Priority | Covered by |
|---|---|---|---|---|---|
| R1 | Total is wrong (rounding or decimal error) | High: customer charged the wrong amount | Medium | **P0** | TC-03, CART-01 to CART-05 |
| R2 | Double submit creates two orders | High: duplicate order | Medium | **P0** | ORD-01, ORD-03, MT-03 to MT-05 |
| R3 | Order accepted with empty cart or blank name | High: invalid order | Medium | **P0** | TC-02, VAL-01, VAL-02, VAL-04, MT-01, MT-02 |
| R4 | Valid order cannot complete | High: lost sale | Low | **P0** | TC-01 |
| R5 | Customer's input is lost after a validation error | Medium: frustration, abandoned cart | Medium | **P1** | TC-02, VAL-01, VAL-02 |
| R6 | Displayed price differs from charged price | High: misleading | Low (after DEF-01 fix) | **P1** | DEF-01 regression |
| R7 | Errors unclear, hidden, or don't clear after fixing | Medium | Medium | **P1** | VAL-03, VAL-04, DEF-02 regression |
| R8 | Quantity edge cases (0, blank, over 10, typing "10") corrupt the cart | Medium | Medium | **P1** | CART-03 to CART-06 |
| R9 | Behaviour differs across browsers or on mobile | Medium | Low | **P2** | Whole suite on 4 projects, MT-07, MT-08 |
| R10 | Not usable by keyboard / focus lost | Medium | Low | **P2** | Focus assertions in TC-01, TC-02, VAL-04, CART-05; MT-06 |

## 4. Approach

- **Automated (Playwright, JavaScript):** 18 tests, run on Chromium, Firefox, WebKit and Pixel 7 emulation (72 runs).
  - Every test starts from a fresh browser context, and `beforeEach` **asserts** the clean state (₹0.00 and the empty-cart message).
  - Assertions check what the customer sees: visible text, exact amounts, enabled/disabled state and focus. Locators use roles and labels.
  - No fixed waits. Playwright's web-first assertions retry until they pass or time out.
  - Expected amounts are hardcoded (e.g. `₹549.47`), never calculated with the app's own code.
  - `retries: 0`, so a flaky test fails instead of being hidden. Stability is checked with `--repeat-each=3`.
  - The three checks named in the brief are tagged `@required` and can be run alone with `npm run test:required`.
- **Manual:** the two scenarios the brief asks for (empty cart, rapid double-click) plus exploratory checks for keyboard use, mobile layout and Firefox. Each one is recorded on video or in screenshots.
- **Extra smoke check (Python):** `extra/browser_check.py` runs 8 checks in Chromium, each in a fresh context, and writes `evidence/browser-check-results.json`. It is an automated check, not a manual test.


## 5. Automated test cases

| ID | Priority | Risk | Checks |
|---|---|---|---|
| TC-01 `@required` | P0 | R4 | Valid order → "Order confirmed!" visible and focused, reference matches `LUM-…`, form hidden, cart locked |
| TC-02 `@required` | P0 | R3, R5 | Blank name → field error visible, `aria-invalid`, focus on name, no cart error, total and quantity kept, no confirmation |
| TC-03 `@required` | P0 | R1 | Total ₹349.49 **before**; mug qty → 3; mug line ₹299.97, notebook ₹249.50, subtotal and total ₹549.47 **after** |
| VAL-01 | P0 | R3, R5 | Empty cart blocked; typed name kept; no name error |
| VAL-02 | P0 | R3 | Spaces-only name blocked; spaces kept in the field |
| VAL-03 | P1 | R7 | Both errors clear once the customer fixes each problem |
| VAL-04 | P1 | R3, R7 | Empty cart + blank name → both errors; focus on the cart error |
| CART-01 | P0 | R1 | + / − buttons: ₹299.97 at 3, ₹199.98 at 2; − disabled at 1 |
| CART-02 | P1 | R1 | Remove each item → ₹99.99 → ₹0.00, empty message back, count 0 |
| CART-03 | P1 | R8 | Typing 50 → capped at 10, ₹999.90, + and Add to Cart disabled |
| CART-04 | P1 | R8 | Blank quantity restored to the last value after leaving the field |
| CART-05 | P1 | R8, R10 | Typing "10" keeps focus and gives ₹999.90 |
| CART-06 | P1 | R8 | Typing 0 keeps the row until the field is left, then removes it |
| ORD-01 | P0 | R2 | Two submits in the same tick → one reference; a later submit doesn't change it |
| ORD-02 | P1 | R2 | Start New Order → fully clean checkout, controls enabled |
| ORD-03 | P0 | R2 | Real double-click on Place Order → one confirmation |
| DEF-01 regression | P1 | R6 | Each card shows exactly one price, matching the charged price |
| DEF-02 regression | P1 | R7 | Name error is visible under the field |

## 6. Manual test cases

| ID | Priority | Steps | Expected | Evidence type |
|---|---|---|---|---|
| MT-01 | P0 | Reload → type a name → click Place Order | Empty-cart error shown, name kept, no confirmation | Video |
| MT-02 | P0 | Reload → click Place Order with nothing filled | Both errors shown, focus on the cart error | Screenshot |
| MT-03 | P0 | Add notebook, type name → double-click Place Order fast | One confirmation, one reference | Video |
| MT-04 | P0 | Same as MT-03, but click 5–6 times very fast | One confirmation, reference never changes | Video |
| MT-05 | P1 | Add item, type name → press Enter repeatedly in the name field | One confirmation | Video |
| MT-06 | P2 | Complete a checkout using only the keyboard | Every control reachable, focus always visible | 3 screenshots |
| MT-07 | P2 | DevTools device mode (phone) → complete a checkout | Layout readable, all controls tappable | 2 screenshots |
| MT-08 | P2 | Repeat MT-03 in Firefox; type letters in a quantity box | Same as Chrome; letters restored to the previous value | 2 screenshots |

Each manual test starts with a page reload (clean state).

## 7. Entry and exit criteria

- **Entry:** the app starts with `npm start`; `npm test` runs.
- **Exit:** all P0 and P1 automated tests pass on all 4 projects; `--repeat-each=3` shows no flaky tests; MT-01 to MT-04 executed and recorded; every defect found is logged with steps, expected vs actual and evidence, and is fixed or explicitly accepted.

## 8. Pass / fail rule

A test passes only when what the customer sees matches the expected result. A failure is investigated before the test is changed: if the app is wrong, it is logged as a defect. Manual tests are only marked done when a person actually performed them; an automated run of the same scenario does not count as a manual test.