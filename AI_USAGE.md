# AI Usage

The hackathon allows AI tools if their use is disclosed and the participant can explain and verify the work. I built, tested and documented this project myself, and used AI tools as assistants for review, suggestions and drafting support. This file lists every tool, what it helped with, and how I checked its output.

## Summary

| | |
|---|---|
| **ChatGPT** | Initial boilerplate template (first commit only) |
| **Claude** | Review and second opinion on code, accessibility and tests; Playwright config; help drafting documentation |

## What I did

- **Application code:** Wrote and changed the application code, building on a basic generated template, and can explain every part of it.
- **Test suite:** Wrote and organised the full Playwright suite (72 tests across Chromium, Firefox, WebKit and mobile emulation).
- **Test runs:** Ran every automated test locally: 72/72 passing, and 216/216 across 3 repeats with retries disabled.
- **Manual testing:** Performed all manual tests (MT-01 to MT-08) by hand and recorded the videos and screenshots.
- **Defects:** Reproduced both defects from the first commit using `git worktree`, took the before-fix screenshots, and fixed them in commit `abba6fb`, each with a regression test.
- **Verification:** Decided which AI suggestions to keep, and tested each one in the browser and the test suite before accepting it.
- **Documentation data:** Supplied every result, version, timing, order reference and commit ID in the documentation from my own runs and git history.

## Where AI assisted

### ChatGPT: starting template
- Generated a basic starting template for `index.html`, `style.css` and `script.js` (first commit, `f650c54`, "Project Initialization").
- That template contained two defects, which I later found, reproduced and fixed (DEF-01: hardcoded prices that didn't match the charged price; DEF-02: the name error message could never appear). Both are logged in [TEST_RESULTS.md](TEST_RESULTS.md) with regression tests.

### Claude: review, suggestions and drafting support
- **Code review:**
  - It reviewed my code and flagged DEF-01, DEF-02 and ISS-01 (the quantity row being rebuilt on every keystroke). I made all the fixes myself.
  - It suggested storing money in integer paise and using prices like ₹249.50 and ₹99.99 so rounding bugs would show in the totals.
  - It suggested an approach for live quantity editing with a short example handler, which I adapted.
  - Review and edit the extra Python smoke check `extra/browser_check.py`, which repeats 8 key scenarios as an independent second check. I ran it locally (8/8 passed) and reviewed each check against the test plan.
- **Accessibility review:** It pointed out issues with button names, live regions, focus handling, contrast, the missing focus style on the quantity box, and the Remove button size. I fixed them.
- **Test guidance:**
  - It suggested cases to cover and gave a few example tests as a pattern (TC-01, the TC-03 before/after check, ORD-01's same-tick double submit). I wrote the rest of the suite.
- **Documentation:**
  - It helped draft `README.md` and helped revise `TEST_PLAN.md`. All data in them comes from my own runs.

## How I verified AI output

- **Code suggestions:** I tested them by hand in the browser, then covered them with automated tests (for example, the DEF-01 and DEF-02 regression tests).
- **Test suggestions:** I ran every test on Chromium, Firefox, WebKit and mobile emulation, repeated 3 times with retries disabled to rule out flakiness.
- **Documentation:** I checked every number, file path and commit ID against the real output, files and git history.