
"use strict";

// All prices are stored in paise.
// PRODUCTS is the single source of product names and prices.
const PRODUCTS = Object.freeze({
  notebook: Object.freeze({
    name: "Studio Notebook",
    pricePaise: 24950
  }),
  mug: Object.freeze({
    name: "Ceramic Mug",
    pricePaise: 9999
  })
});

const MAX_QTY = 10;
const MAX_NAME_LENGTH = 60;

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

// Central application state.
const state = {
  cart: {},
  customerName: "",
  status: "editing", // editing | submitting | placed
  orderReference: null
};

// DOM references.
const elements = {
  cartItems: document.getElementById("cart-items"),
  cartCount: document.getElementById("cart-count"),
  subtotal: document.getElementById("subtotal"),
  orderTotal: document.getElementById("order-total"),

  form: document.getElementById("checkout-form"),
  nameInput: document.getElementById("customer-name"),
  nameError: document.getElementById("name-error"),
  checkoutError: document.getElementById("checkout-error"),
  placeOrderButton: document.getElementById("place-order-btn"),

  confirmation: document.getElementById("order-confirmation"),
  confirmationHeading: document.getElementById("confirmation-heading"),
  orderReference: document.getElementById("order-reference"),
  startNewOrderButton: document.getElementById("start-new-order")
};

// Format integer paise as Indian rupees.
function formatINR(paise) {
  return inrFormatter.format(paise / 100);
}

// Calculate the total entirely in integer paise.
function totalPaise() {
  return Object.entries(state.cart).reduce(
    (sum, [id, qty]) =>
      sum + PRODUCTS[id].pricePaise * qty,
    0
  );
}

// Clear previous validation errors.
function clearErrors() {
  elements.checkoutError.textContent = "";
  elements.nameError.textContent = "";
  elements.nameInput.removeAttribute("aria-invalid");
}

// Clear an empty-cart error after a product is added.
function clearResolvedCartError() {
  if (
    Object.keys(state.cart).length > 0 &&
    elements.checkoutError.textContent.includes("cart is empty")
  ) {
    elements.checkoutError.textContent = "";
  }
}

// Rebuild the UI from the current application state.
function render() {

  // Always read product prices from PRODUCTS.
  document.querySelectorAll("[data-price-for]").forEach((label) => {
    const product = PRODUCTS[label.dataset.priceFor];

    if (product) {
      label.textContent = formatINR(product.pricePaise);
    }
  });

  const entries = Object.entries(state.cart);

  // Count total units, not just unique products.
  const itemCount = entries.reduce(
    (sum, [, qty]) => sum + qty,
    0
  );

  elements.cartCount.textContent = String(itemCount);

  // Rebuild the entire cart table.
  elements.cartItems.replaceChildren();

  if (entries.length === 0) {

    const emptyRow = document.createElement("tr");
    emptyRow.id = "empty-cart-row";

    emptyRow.innerHTML = `
      <td colspan="4">
        <div class="empty-cart">
          <span class="empty-cart-icon" aria-hidden="true">
            🛒
          </span>
          <p>Your cart is feeling a little empty.</p>
          <span>Add something you love to get started.</span>
        </div>
      </td>
    `;

    elements.cartItems.append(emptyRow);

  } else {

    for (const [id, qty] of entries) {

      const product = PRODUCTS[id];
      const row = document.createElement("tr");

      const locked = state.status !== "editing"
        ? "disabled"
        : "";

      row.dataset.productId = id;

      row.innerHTML = `
        <td>
          <strong>${product.name}</strong>

          <small class="unit-price">
            ${formatINR(product.pricePaise)} each
          </small>
        </td>

        <td>
          <div class="quantity-control">

            <button
              type="button"
              data-cart-action="decrease"
              data-product-id="${id}"
              ${locked || (qty === 1 ? "disabled" : "")}
            >
              <span aria-hidden="true">−</span>
              <span class="sr-only">
                Decrease quantity for ${product.name}
              </span>
            </button>

            <input
              type="number"
              min="0"
              max="${MAX_QTY}"
              step="1"
              value="${qty}"
              data-quantity-for="${id}"
              data-testid="quantity-${id}"
              aria-label="Quantity for ${product.name}"
              ${locked}
            />

            <button
              type="button"
              data-cart-action="increase"
              data-product-id="${id}"
              ${locked || (qty === MAX_QTY ? "disabled" : "")}
            >
              <span aria-hidden="true">+</span>
              <span class="sr-only">
                Increase quantity for ${product.name}
              </span>
            </button>

          </div>
        </td>

        <td
          class="line-total"
          data-testid="line-total-${id}"
        >
          ${formatINR(product.pricePaise * qty)}
        </td>

        <td>
          <button
            type="button"
            class="remove-item-btn"
            data-cart-action="remove"
            data-product-id="${id}"
            ${locked}
          >
            Remove<span class="sr-only"> ${product.name}</span>
          </button>
        </td>
      `;

      elements.cartItems.append(row);
    }
  }

  // Render summary values.
  const formattedTotal = formatINR(totalPaise());

  elements.subtotal.textContent = formattedTotal;
  elements.orderTotal.textContent = formattedTotal;

  // Disable product actions after checkout or at quantity limit.
  const editing = state.status === "editing";

  document.querySelectorAll(".add-to-cart-btn").forEach((button) => {
    const currentQty = state.cart[button.dataset.productId] || 0;

    button.disabled = !editing || currentQty >= MAX_QTY;
  });

  elements.placeOrderButton.disabled = !editing;

  // Switch between checkout and confirmation.
  elements.form.hidden = state.status === "placed";
  elements.confirmation.hidden = state.status !== "placed";

  elements.orderReference.textContent =
    state.orderReference || "";
}

// Add one unit of a product.
function addItem(id) {

  if (
    state.status !== "editing" ||
    !Object.hasOwn(PRODUCTS, id)
  ) {
    return;
  }

  const currentQty = state.cart[id] || 0;

  state.cart[id] = Math.min(currentQty + 1, MAX_QTY);

  clearResolvedCartError();
  render();
}

// Set an item's quantity.
function setQty(id, qty) {

  if (
    state.status !== "editing" ||
    !Object.hasOwn(PRODUCTS, id)
  ) {
    return;
  }

  if (
    !Object.hasOwn(state.cart, id) ||
    !Number.isInteger(qty) ||
    qty < 0
  ) {
    render();
    return;
  }

  // Entering zero removes the item.
  if (qty === 0) {
    removeItem(id);
    return;
  }

  state.cart[id] = Math.min(qty, MAX_QTY);

  render();
}

// Remove an entire product line.
function removeItem(id) {

  if (
    state.status !== "editing" ||
    !Object.hasOwn(state.cart, id)
  ) {
    return;
  }

  delete state.cart[id];
  render();
}

// Validate the order before placing it.
function validate() {

  clearErrors();

  // Empty cart validation takes priority.
  if (Object.keys(state.cart).length === 0) {

    elements.checkoutError.textContent =
      "Your cart is empty. Add at least one item before checkout.";

    elements.checkoutError.focus();

    return false;
  }

  const trimmedName = state.customerName.trim();

  // Reject blank and whitespace-only names.
  if (trimmedName.length === 0) {

    elements.checkoutError.textContent =
      "Please enter your full name.";

    elements.nameError.textContent =
      "Full name is required.";

    elements.nameInput.setAttribute("aria-invalid", "true");
    elements.nameInput.focus();

    return false;
  }

  if (trimmedName.length > MAX_NAME_LENGTH) {

    elements.checkoutError.textContent =
      `Your name must be ${MAX_NAME_LENGTH} characters or fewer.`;

    elements.nameError.textContent =
      "Name is too long.";

    elements.nameInput.setAttribute("aria-invalid", "true");
    elements.nameInput.focus();

    return false;
  }

  return true;
}

// Generate a local, simulated order reference.
function createOrderReference() {

  const uniquePart =
    globalThis.crypto?.randomUUID?.()
      ?.replaceAll("-", "")
      .slice(0, 12) ||
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  return `LUM-${uniquePart.toUpperCase()}`;
}

// Submit an order exactly once.
function handleSubmit(event) {

  // Guard against duplicate submission immediately.
  if (state.status !== "editing") {
    event.preventDefault();
    return;
  }

  event.preventDefault();

  state.customerName = elements.nameInput.value;

  if (!validate()) {
    return;
  }

  // Lock the order before creating the reference.
  state.status = "submitting";

  state.orderReference = createOrderReference();

  // No backend operation exists in this assignment.
  state.status = "placed";

  render();

  // Announce the successful result to keyboard users.
  elements.confirmationHeading.focus();
}

// Reset the demo for a completely new order.
function resetOrder() {

  state.cart = {};
  state.customerName = "";
  state.status = "editing";
  state.orderReference = null;

  elements.nameInput.value = "";

  clearErrors();
  render();

  document.querySelector(".add-to-cart-btn")?.focus();
}

// Product-card Add to Cart handlers.
document.querySelectorAll(".add-to-cart-btn").forEach((button) => {

  button.addEventListener("click", () => {
    addItem(button.dataset.productId);
  });

});

// Cart button event delegation.
// This survives rebuilding cart rows in render().
elements.cartItems.addEventListener("click", (event) => {

  const button = event.target.closest(
    "button[data-cart-action]"
  );

  if (!button) return;

  const {
    cartAction: action,
    productId: id
  } = button.dataset;

  if (action === "increase") {
    setQty(id, (state.cart[id] || 0) + 1);
  }

  if (action === "decrease") {
    setQty(id, (state.cart[id] || 0) - 1);
  }

  if (action === "remove") {
    removeItem(id);
  }

  // Restore focus after cart rows are replaced.
  const replacement = elements.cartItems.querySelector(
    `button[data-cart-action="${action}"][data-product-id="${id}"]`
  );

  if (replacement && !replacement.disabled) {
    replacement.focus();
  } else if (action === "remove") {
    document.querySelector(
      `.add-to-cart-btn[data-product-id="${id}"]`
    )?.focus();
  } else {
    elements.cartItems.querySelector(
      `input[data-quantity-for="${id}"]`
    )?.focus();
  }
});

// Update totals when a valid quantity is typed.
elements.cartItems.addEventListener("input", (event) => {

  const input = event.target.closest(
    "input[data-quantity-for]"
  );

  if (!input) return;

  const raw = input.value.trim();

  // Allow temporary blank input while editing.
  if (raw === "") return;

  // Only accept non-negative whole numbers.
  if (!/^(0|[1-9]\d*)$/.test(raw)) return;

  const id = input.dataset.quantityFor;

  setQty(id, Number(raw));

  elements.cartItems.querySelector(
    `input[data-quantity-for="${id}"]`
  )?.focus();
});

// Restore previous quantity if an invalid value is left.
elements.cartItems.addEventListener("change", (event) => {

  const input = event.target.closest(
    "input[data-quantity-for]"
  );

  if (!input) return;

  if (!/^(0|[1-9]\d*)$/.test(input.value.trim())) {
    render();
  }
});

// Preserve the customer name in state.
elements.nameInput.addEventListener("input", (event) => {

  state.customerName = event.target.value;

  if (state.customerName.trim()) {

    elements.nameError.textContent = "";

    elements.nameInput.removeAttribute("aria-invalid");

    if (
      elements.checkoutError.textContent ===
      "Please enter your full name."
    ) {
      elements.checkoutError.textContent = "";
    }
  }
});

// Final form and reset handlers.
elements.form.addEventListener("submit", handleSubmit);

elements.startNewOrderButton.addEventListener(
  "click",
  resetOrder
);

// Initial render.
render();
