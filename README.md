# LUMEN Mini Checkout

A single-page simulated checkout with two products, fixed prices, input validation, one-time order confirmation, and browser tests. There is **no backend, database, real payment, or external service**.

## Requirements

- Node.js and npm
- An internet connection during the **first** `npm install` and `npx playwright install chromium`

## Install and run

```bash
npm install
npx playwright install chromium
npm run start
```

Visit `http://127.0.0.1:3000/` in a browser. Use another terminal for tests:

```bash
npm test
npm run test:headed
npm run test:report
```

Playwright starts the local static server automatically for `npm test`. Tests begin in isolated browser contexts; no shared cart persists between tests. Tests use visible UI and role-based selectors with auto-retrying assertions, not arbitrary delays.

## Implemented rules

- Products: Studio Notebook **₹249.50** and Ceramic Mug **₹99.99**.
- `script.js` `PRODUCTS` is the **only source of prices**. HTML cards have empty `data-price-for` placeholders, populated by JS.
- Prices are stored and multiplied as **integer paise**. 3 × ₹99.99 = ₹299.97; adding one ₹249.50 notebook results in **₹549.47**. Paise deliberately catch decimal-total bugs that whole-rupee prices may miss.
- Add to Cart for a product already present **increments quantity by 1**.
- Allowed quantities are **1 through 10**. Typing 0 removes the line when the input loses focus/commits. An invalid or incomplete quantity resets to the prior valid value on commit. Values over 10 clamp to 10.
- Quantity input stays mounted while typing. Totals and button limits update immediately through `renderSummary()`; cart rows are rebuilt on structural changes/quantity commit.
- Customer full name is required; whitespace-only names are rejected. Maximum name length is **60** characters. HTML `maxlength` blocks ordinary excess typing; a JavaScript length check remains defense-in-depth.
- When both cart and name are invalid, **both** validation messages are shown. No cart contents or entered name are cleared after validation.
- `state.errors` stores error codes rather than matching display strings.
- Successful checkout creates **one local reference** and disables further submission. There is no real asynchronous request; `submitting` is only a synchronous intermediate state. The status guard and disabled button prevent repeat submission.
- **Start New Order** resets cart, customer name, order status, and reference.
- The confirmation heading receives focus after a normal successful submit, and the page respects `prefers-reduced-motion`.

## Tests and evidence

- `tests/checkout.spec.js`: 3 required Playwright checks plus 5 regressions, including paise, typing, validation, and double submission.
- `TEST_PLAN.md`: risk priorities, expected behaviors, manual procedures.
- `TEST_RESULTS.md`: verified results, execution limits, and truthful defect disposition.
- `evidence/*.png`: screenshots of **fixed** behavior generated through local Chromium browser checks.

**Verification disclosure:** This environment could not fetch npm packages, so the JavaScript Playwright test runner was not executed here. Instead, **eight interactive browser checks** were executed using Python Playwright with system Chromium by injecting the exact `index.html`, `style.css`, and `script.js` into a fresh page per check. Browser navigation to `localhost` was blocked in this environment. A separate HTTP smoke check verified the Node server serves `/`, `/style.css`, and `/script.js` with HTTP 200. The injected-page checks do not prove that the JS Playwright test runner works; rerun `npm test` locally and record its real outcome before submission.

## Accessibility and limitations

Buttons expose meaningful accessible names, validation text remains mounted in the DOM, keyboard focus is managed after checkout, and reduced-motion mode disables nonessential motion. Prices and cart state are in memory: a reload starts a new demo session. No real charge or persistent order record is created.
