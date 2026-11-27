# LUMEN Mini Checkout — Risk-Based Test Plan

## Scope

A two-product, frontend-only checkout. The goal is to verify exact totals, validation feedback, state preservation, one confirmation per order, and a reproducible customer journey.

## Test environment

Target: Playwright Test + Chromium, local Node static server (`npm run start`). Exploratory regression checks were also run using Python Playwright with system Chromium. Screen captures use `prefers-reduced-motion: reduce`.

| Priority | ID | Risk | Steps | Expected |
| --- | --- | --- | --- | --- |
| P0 | TC-01 | A valid order cannot complete | Add notebook, enter name, submit | One visible confirmation and one nonempty order reference |
| P0 | TC-02 | Missing name is silently accepted | Add notebook, leave name blank, submit | Field-level error visible; no confirmation; cart and total preserved |
| P0 | TC-03 | Incorrect fractional totals | Add notebook and mug, set mug quantity to 3 | Mug ₹299.97; notebook ₹249.50; total ₹549.47 |
| P0 | MT-01 | Empty cart creates invalid order | Start clean, don't add items, submit with any name | Block order; clear empty-cart message; no confirmation |
| P0 | MT-02 | Fast repeated submission creates two orders | Add item, enter name, rapidly double-click submit | Exactly one confirmation and one stable reference |
| P1 | REG-01 | Catalog prices disagree with charged values | Open page and inspect both cards | One product price each, consistent with cart's unit price |
| P1 | REG-02 | Simultaneous errors hide each other | Start clean, name blank, submit | Both cart and name errors visible |
| P1 | REG-03 | Input rerender loses cursor or corrupts 10 | Add mug, clear quantity and type 1 then 0 | Quantity 10, focus stays, total ₹999.90 |
| P1 | REG-04 | Quantity zero removes row while typing | Add mug, type 0, then blur | Row stays during typing; removed after blur; total ₹0.00 |
| P1 | REG-05 | Another submission changes order reference | Complete order and attempt another submit | Same reference, single confirmation; new-order reset works |

## Manual execution instructions

1. **MT-01 empty cart:** Open the application manually in a fresh browser tab, enter a valid name (to isolate cart validation), click Place Order, and record the exact message and whether confirmation appears. Optionally also repeat with the name empty to check both errors.
2. **MT-02 rapid double-click:** Open a fresh browser tab, add Notebook, enter a name, physically double-click Place Order quickly. Record the reference, count confirmations, and verify no second reference appears. Capture screenshots.

## Pass / fail

Pass only when the actual visible UI matches the expected outcome. Preserve screenshots/traces for any failed check. Log genuine defects with steps, expected/actual, severity, and supporting evidence. Do not claim a manual test was completed simply because an automated script exercised the same scenario.
