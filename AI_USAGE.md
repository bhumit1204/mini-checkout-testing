# AI Usage and Review Log

## Initial scaffold

ChatGPT helped draft the first HTML product cards, cart table, customer-name field, and order confirmation. The first draft used whole-rupee prices in HTML and omitted some accessibility refinements.

## Independent review feedback

The reviewer identified:
- **DEF-01:** Displayed hardcoded prices could conflict with JavaScript totals; a reported local version also contained two visible mug prices.
- **DEF-02:** `hidden` on the name-error element prevented the inline error from appearing.
- Quantity inputs were rebuilt during typing, interrupting cursor position and removing 0 immediately.
- Text-based error comparisons, single-error validation, inconsistent `data-testid`, and the need to clarify status/quantity/name rules.

## Changes made with AI assistance

- Removed hardcoded product price strings and populated each `data-price-for` span from one frozen `PRODUCTS` list.
- Chose ₹249.50 and ₹99.99, stored as integer paise, so fractional-total assertions are meaningful.
- Corrected add-button accessible names and removed `hidden` from the name-error paragraph; empty alert regions remain mounted.
- Separated `renderSummary()` (live totals, count, button state) from full `render()` (cart structure).
- Allowed quantity 0 to remain visible until commit; then removed its cart row.
- Stored validation errors as structured codes and displayed cart and name errors together.
- Kept order status synchronous and prevented repeat submissions; added Start New Order and reduced-motion styles.
- Created browser-regression test source and documented reproducible checks.

## Verification disclosure

A JavaScript syntax check, a local Node HTTP server smoke check, and eight Chromium browser-interaction checks were executed successfully after fixes. The browser checks used Python Playwright to inject the current HTML, CSS and JS into isolated Chromium pages because this environment blocked local navigation. npm registry access was unavailable; consequently, the committed JavaScript Playwright suite is **not yet marked executed**. Screenshot evidence documents after-fix behavior, not original pre-fix screenshots. Manual physical mouse tests must be recorded separately by the submitter.
