# LUMEN Mini Checkout

A single-page checkout for a small online store, built for the Fynd hiring hackathon, with an automated and manual test suite for the customer journey.

Customers can add two products, change quantities, see exact line and order totals, enter their name, and place an order. They get one clear confirmation with an order reference. Common mistakes (empty cart, blank name, double-clicking Place Order) are handled and tested.

No backend, database, payments or external services. Plain HTML, CSS and JavaScript; tests use Playwright.

**Live demo:** https://mini-checkout-testing.vercel.app

---

## Quick start

**Requirements:** Node.js 18 or newer (tested on v22.20.0), Git.

```bash
git clone https://github.com/bhumit1204/mini-checkout-testing.git
cd mini-checkout-testing
npm install
npx playwright install        # one-time: downloads Chromium, Firefox and WebKit
```

### Run the app
```bash
npm start
```
Open **http://127.0.0.1:3000**. The server is a small local static server (`server.js`) with no dependencies. Set `PORT` to use another port.

You can also open `index.html` directly in a browser; it needs no build step.

### Run the tests
| What | Command | Result on our machine |
|---|---|---|
| Full suite: 18 tests × 4 browsers | `npm test` | 72 passed (42.2 s) |
| Only the 3 checks named in the brief | `npm run test:required` | 12 passed (12.8 s) |
| Stability check: everything 3 times | `npx playwright test --repeat-each=3` | 216 passed, 0 flaky |
| Watch the tests run in a browser | `npm run test:headed` | — |
| Open the HTML report | `npm run report` | — |
| CI on every push (Ubuntu, all 4 projects) | GitHub Actions | see the Actions tab |

Playwright starts the app automatically before the tests, so `npm start` is not needed for testing.

**Windows PowerShell note:** to filter by tag directly, quote it: `npx playwright test --grep "@required"`. Without quotes PowerShell treats `@required` as a variable. `npm run test:required` works in every shell.

Projects: **Chromium, Firefox, WebKit (Safari engine), and Pixel 7 mobile emulation**.

---

## Where each part of the brief is covered

| Brief requirement | Where |
|---|---|
| Two synthetic products with fixed prices | `PRODUCTS` in `script.js`: Studio Notebook ₹249.50, Ceramic Mug ₹99.99 |
| Add/remove items, change quantity, live line and order totals | Cart table in `index.html`, `render()` / `renderSummary()` in `script.js`; tests CART-01 to CART-06 |
| One required field + confirmation with a reference | Full name field; confirmation shows `LUM-…` reference; TC-01 |
| Block empty cart / blank name, clear message, keep input | `validate()`; TC-02, VAL-01 to VAL-04, MT-01, MT-02 |
| Place Order twice → only one confirmation | Status guard in `handleSubmit()`; ORD-01, ORD-03, MT-03 to MT-05 |
| Automated: success → confirmation | **TC-01** `@required` |
| Automated: missing field blocks checkout | **TC-02** `@required` |
| Automated: quantity change → exact total | **TC-03** `@required` (₹349.49 → ₹549.47) |
| Each check starts from a clean state | Fresh browser context per test; `beforeEach` asserts ₹0.00 and the empty-cart message |
| Assertions on what the customer sees, no fixed waits | Role/label locators, web-first `expect` assertions, no `waitForTimeout` anywhere |
| Test plan with prioritised risks | [TEST_PLAN.md](TEST_PLAN.md) |
| Manual empty-cart and double-click tests, recorded | [TEST_RESULTS.md](TEST_RESULTS.md) §4, videos in `evidence/manual/` |
| Defects with steps, expected vs actual, evidence | [TEST_RESULTS.md](TEST_RESULTS.md) §5 (DEF-01, DEF-02) |

---

## Checkout rules

| Rule | Behaviour |
|---|---|
| Money | Prices stored as whole **paise** (24950, 9999). All maths is integer maths, so no floating-point rounding errors. Displayed with `Intl.NumberFormat('en-IN')`. |
| Prices with paise on purpose | ₹249.50 and ₹99.99 make a decimal bug visible in the totals; round prices would hide it. |
| Quantity | Whole numbers 1–10. Above 10 is capped at 10. Totals update while typing. `0` removes the item **when the customer leaves the field**. Blank, decimal, negative or leading-zero input is restored to the last valid value when leaving the field. |
| Add to Cart on an item already in the cart | Adds one more (up to 10). |
| Name | Required. Spaces only counts as blank. Max 60 characters. |
| Validation | All problems are shown at once (cart error and name error). Focus moves to the first problem. What the customer typed is never cleared. Errors clear as soon as they are fixed. |
| Order | One order per checkout. After placing, the form is hidden and the cart is locked. "Start New Order" resets everything. |
| Storage | None. Reloading the page starts a clean checkout. |

## Key design decisions

- **One state object, one source of truth.** The cart, status and errors live in `state`; the page is drawn from it. Prices exist only in `PRODUCTS`, which fixed DEF-01.
- **Double-submit guard.** The first line of `handleSubmit()` returns unless `state.status === 'editing'`; the status changes synchronously before anything else happens, and the button is disabled. ORD-01 fires two submits in the same JavaScript tick to prove the guard itself, not just the UI.
- **Typing doesn't rebuild the row.** While a quantity is typed, only totals update in place (`renderSummary()`), so the cursor never jumps. The row is rebuilt when the customer leaves the field.
- **Accessible by default.** Real `<label>`s, buttons with names that include their visible text, `aria-invalid` on the invalid field, live regions for errors and confirmation, visible focus styles, focus moved to the confirmation heading, and `prefers-reduced-motion` support. These also give the tests stable role-based locators.

---

## Testing summary

- **18 automated tests** in 5 groups: Required checks, Validation, Cart maths, Order integrity, Defect regressions. Run on 4 browser projects: **72/72 passed**, and **216/216 across 3 repeats** with `retries: 0`.
- **8 manual tests** (MT-01 to MT-08) including the two required by the brief, recorded on video or in screenshots. All passed.
- **2 real defects** found during development, both fixed and covered by regression tests. No new defects were found in manual testing.

Full details: [TEST_PLAN.md](TEST_PLAN.md) · [TEST_RESULTS.md](TEST_RESULTS.md)

### Reproducing the defects
Both defects exist in the first commit and can be seen with:
```bash
git show f650c54:index.html     # DEF-01: hardcoded ₹499.00 / ₹799.00 · DEF-02: <p id="name-error" ... hidden>
```
They were fixed in `abba6fb`.

---

## Project structure

```
index.html              Page markup
style.css               Styles (responsive, reduced-motion aware)
script.js               Cart state, totals, validation, order placement
server.js               Tiny local static server (no dependencies)
playwright.config.cjs   4 browser projects, retries 0, traces/video on failure
tests/
  checkout.spec.js      18 automated tests
evidence/
  automated/            Playwright report screenshots
  manual/               MT-01 to MT-08 videos and screenshots
  defects/              DEF-01 and DEF-02 before-fix screenshots
  browser-check-results.json   Extra automated smoke check (Python Playwright)
TEST_PLAN.md            Risks, priorities, test cases, exit criteria
TEST_RESULTS.md         Run results, manual results, defect log
AI_USAGE.md             Which AI tools were used and for what
```

## Known limitations

- While a quantity box shows blank or `0`, totals keep the previous quantity until the customer leaves the field (deliberate, see CART-06).
- No backend: the order reference is generated in the browser and is not guaranteed unique across devices.
- Not tested with a real screen reader; accessibility was checked through roles, labels, focus behaviour and keyboard-only manual testing (MT-06).

## AI usage

AI tools were used during this project. What each was used for, and how the results were checked, is in [AI_USAGE.md](AI_USAGE.md).