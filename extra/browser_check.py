"""
Extra automated smoke check for the LUMEN Mini Checkout (Python + Playwright).

This is an independent second check alongside the main JavaScript Playwright
suite in tests/checkout.spec.js. It is automated, NOT manual testing.

It starts the local server (node server.js), runs 8 customer-journey checks in
Chromium, each in a fresh browser context (clean state), and writes the results
to evidence/browser-check-results.json.

Run from the project root:
    pip install -r extra/requirements.txt
    python -m playwright install chromium
    python extra/browser_check.py              # headless
    python extra/browser_check.py --headed     # watch it run

Exit code 0 = all checks passed, 1 = at least one failed.
"""

import argparse
import json
import re
import socket
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 3000
BASE_URL = f"http://127.0.0.1:{PORT}"
OUTPUT = ROOT / "evidence" / "browser-check-results.json"
EMPTY_CART_TEXT = "Your cart is feeling a little empty."
REFERENCE_PATTERN = r"^LUM-[A-Z0-9]+$"


# ---------- helpers ----------

def port_is_open(port):
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


def start_server():
    """Start node server.js unless something is already serving on PORT."""
    if port_is_open(PORT):
        return None
    process = subprocess.Popen(
        ["node", "server.js"], cwd=ROOT,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    for _ in range(50):
        if port_is_open(PORT):
            return process
        time.sleep(0.1)
    process.terminate()
    raise RuntimeError(f"Server did not start on port {PORT}")


def add(page, product):
    page.get_by_role("button", name=f"Add to Cart – {product}").click()


def total(page):
    return page.get_by_test_id("order-total")


# ---------- the 8 checks (each gets a fresh page from a fresh context) ----------

def check_one_price_per_product(page):
    expect(page.locator('[data-price-for="notebook"]')).to_have_count(1)
    expect(page.locator('[data-price-for="mug"]')).to_have_count(1)
    expect(page.locator('[data-price-for="notebook"]')).to_have_text("₹249.50")
    expect(page.locator('[data-price-for="mug"]')).to_have_text("₹99.99")
    expect(page.get_by_text("₹499.00")).to_have_count(0)
    expect(page.get_by_text("₹799.00")).to_have_count(0)


def check_name_error_visible_and_cart_kept(page):
    add(page, "Studio Notebook")
    page.get_by_role("button", name="Place Order").click()
    expect(page.locator("#name-error")).to_be_visible()
    expect(page.locator("#name-error")).to_have_text("Full name is required.")
    expect(page.get_by_label("Full name")).to_have_attribute("aria-invalid", "true")
    expect(total(page)).to_have_text("₹249.50")
    expect(page.get_by_test_id("order-confirmation")).to_be_hidden()


def check_both_errors(page):
    page.get_by_role("button", name="Place Order").click()
    expect(page.get_by_test_id("checkout-error")).to_have_text(
        "Your cart is empty. Add at least one item before checkout."
    )
    expect(page.locator("#name-error")).to_have_text("Full name is required.")
    expect(page.get_by_test_id("order-confirmation")).to_be_hidden()


def check_typing_10_keeps_focus(page):
    add(page, "Ceramic Mug")
    quantity = page.get_by_role("spinbutton", name="Quantity for Ceramic Mug")
    quantity.fill("")
    quantity.press_sequentially("10")
    expect(quantity).to_be_focused()
    expect(quantity).to_have_value("10")
    expect(total(page)).to_have_text("₹999.90")


def check_zero_removes_after_leaving(page):
    add(page, "Ceramic Mug")
    page.get_by_role("spinbutton", name="Quantity for Ceramic Mug").fill("0")
    expect(total(page)).to_have_text("₹99.99")          # not removed while typing
    page.get_by_label("Full name").click()              # leave the field
    expect(page.get_by_test_id("quantity-mug")).to_have_count(0)
    expect(total(page)).to_have_text("₹0.00")
    expect(page.get_by_text(EMPTY_CART_TEXT)).to_be_visible()


def check_mixed_paise_totals(page):
    add(page, "Studio Notebook")
    add(page, "Studio Notebook")                        # 2 × ₹249.50 = ₹499.00
    add(page, "Ceramic Mug")
    page.get_by_role("spinbutton", name="Quantity for Ceramic Mug").fill("3")  # 3 × ₹99.99
    expect(page.get_by_test_id("line-total-notebook")).to_have_text("₹499.00")
    expect(page.get_by_test_id("line-total-mug")).to_have_text("₹299.97")
    expect(total(page)).to_have_text("₹798.97")


def check_double_click_one_reference_and_reset(page):
    add(page, "Studio Notebook")
    page.get_by_label("Full name").fill("Asha Test")
    page.get_by_role("button", name="Place Order").dblclick()
    reference = page.get_by_test_id("order-reference")
    expect(reference).to_have_text(re.compile(REFERENCE_PATTERN))
    first = reference.inner_text()
    page.locator("#checkout-form").dispatch_event("submit")  # a late extra submit
    expect(reference).to_have_text(first)                    # reference unchanged
    page.get_by_role("button", name="Start New Order").click()
    expect(total(page)).to_have_text("₹0.00")
    expect(page.get_by_label("Full name")).to_have_value("")
    expect(page.get_by_test_id("order-confirmation")).to_be_hidden()


def check_success_after_fixing_validation(page):
    add(page, "Studio Notebook")
    page.get_by_role("button", name="Place Order").click()      # blank name → blocked
    expect(page.locator("#name-error")).to_be_visible()
    expect(total(page)).to_have_text("₹249.50")                 # cart kept
    page.get_by_label("Full name").fill("Asha Test")            # fix it
    page.get_by_role("button", name="Place Order").click()
    expect(page.get_by_role("heading", name="Order confirmed!")).to_be_visible()


CHECKS = [
    ("One displayed price per product", "DEF-01 regression", check_one_price_per_product),
    ("Field-level name error visible and cart preserved", "DEF-02 regression, TC-02", check_name_error_visible_and_cart_kept),
    ("Empty cart and blank name show both errors", "VAL-04 (same scenario as manual MT-02)", check_both_errors),
    ("Typing 10 keeps focus and exact total", "CART-05", check_typing_10_keeps_focus),
    ("Quantity 0 removes row only after leaving the field", "CART-06", check_zero_removes_after_leaving),
    ("Exact mixed paise totals (2 notebooks + 3 mugs = ₹798.97)", "TC-03, CART-01", check_mixed_paise_totals),
    ("Rapid double-click gives one reference; Start New Order resets", "ORD-02, ORD-03 (same scenario as manual MT-03)", check_double_click_one_reference_and_reset),
    ("Checkout succeeds after fixing validation; cart kept and corrected name accepted", "VAL-03, TC-01", check_success_after_fixing_validation),
]


# ---------- runner ----------

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--headed", action="store_true", help="show the browser")
    args = parser.parse_args()

    server = start_server()
    results, errors = [], []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=not args.headed)
            browser_name = f"Chromium {browser.version}"
            for name, relates_to, check in CHECKS:
                context = browser.new_context(reduced_motion="reduce")  # clean state
                page = context.new_page()
                started = time.perf_counter()
                try:
                    page.goto(BASE_URL)
                    expect(total(page)).to_have_text("₹0.00")
                    expect(page.get_by_text(EMPTY_CART_TEXT)).to_be_visible()
                    check(page)
                    result = "PASS"
                except Exception as exc:  # record and keep going
                    result = "FAIL"
                    errors.append({"check": name, "error": str(exc).splitlines()[0]})
                finally:
                    context.close()
                seconds = round(time.perf_counter() - started, 2)
                results.append({"name": name, "relatesTo": relates_to,
                                "result": result, "seconds": seconds})
                print(f"{result}  {name}  ({seconds}s)")
            browser.close()
    finally:
        if server:
            server.terminate()

    report = {
        "type": "automated smoke check (not manual testing)",
        "tool": "Playwright, Python client",
        "script": "extra/browser_check.py",
        "browser": browser_name,
        "ranAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "summary": f"{sum(r['result'] == 'PASS' for r in results)}/{len(results)} passed",
        "checks": results,
        "errors": errors,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\n{report['summary']} -> {OUTPUT.relative_to(ROOT)}")
    sys.exit(0 if not errors else 1)


if __name__ == "__main__":
    main()