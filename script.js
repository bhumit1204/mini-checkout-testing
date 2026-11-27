"use strict";

// Single source of truth for prices. Always calculate integer paise.
const PRODUCTS = Object.freeze({
  notebook: Object.freeze({ name: "Studio Notebook", pricePaise: 24950 }),
  mug: Object.freeze({ name: "Ceramic Mug", pricePaise: 9999 })
});
const MAX_QTY = 10;
const MAX_NAME_LENGTH = 60;
const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR",
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

const state = {
  cart: {}, // product ID -> integer quantity
  customerName: "",
  status: "editing", // editing | submitting | placed
  orderReference: null,
  errors: { cart: null, name: null } // machine-readable error codes
};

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

const ERROR_MESSAGES = Object.freeze({
  cart: { empty: "Your cart is empty. Add at least one item before checkout." },
  name: {
    required: "Full name is required.",
    tooLong: `Full name must be ${MAX_NAME_LENGTH} characters or fewer.`
  }
});

function formatINR(paise) {
  return inrFormatter.format(paise / 100);
}

function totalPaise() {
  return Object.entries(state.cart).reduce(
    (sum, [id, qty]) => sum + PRODUCTS[id].pricePaise * qty, 0
  );
}

function renderErrors() {
  // Live regions stay mounted; empty text means no error.
  elements.checkoutError.textContent = state.errors.cart
    ? ERROR_MESSAGES.cart[state.errors.cart] : "";
  elements.nameError.textContent = state.errors.name
    ? ERROR_MESSAGES.name[state.errors.name] : "";
  if (state.errors.name) elements.nameInput.setAttribute("aria-invalid", "true");
  else elements.nameInput.removeAttribute("aria-invalid");
}

function clearErrors() {
  state.errors = { cart: null, name: null };
  renderErrors();
}

// Update all dependent values WITHOUT replacing a focused quantity input.
function renderSummary() {
  const entries = Object.entries(state.cart);
  const unitCount = entries.reduce((sum, [, qty]) => sum + qty, 0);
  const formattedTotal = formatINR(totalPaise());
  const editing = state.status === "editing";

  elements.cartCount.textContent = String(unitCount);
  elements.subtotal.textContent = formattedTotal;
  elements.orderTotal.textContent = formattedTotal;

  for (const [id, qty] of entries) {
    const lineTotal = elements.cartItems.querySelector(
      `[data-testid="line-total-${id}"]`
    );
    if (lineTotal) lineTotal.textContent = formatINR(PRODUCTS[id].pricePaise * qty);

    const decrease = elements.cartItems.querySelector(
      `button[data-cart-action="decrease"][data-product-id="${id}"]`
    );
    const increase = elements.cartItems.querySelector(
      `button[data-cart-action="increase"][data-product-id="${id}"]`
    );
    const remove = elements.cartItems.querySelector(
      `button[data-cart-action="remove"][data-product-id="${id}"]`
    );
    const quantityInput = elements.cartItems.querySelector(
      `input[data-quantity-for="${id}"]`
    );
    if (decrease) decrease.disabled = !editing || qty <= 1;
    if (increase) increase.disabled = !editing || qty >= MAX_QTY;
    if (remove) remove.disabled = !editing;
    if (quantityInput) quantityInput.disabled = !editing;
  }

  document.querySelectorAll(".add-to-cart-btn").forEach((button) => {
    const qty = state.cart[button.dataset.productId] || 0;
    button.disabled = !editing || qty >= MAX_QTY;
  });
  elements.placeOrderButton.disabled = !editing;
  elements.form.hidden = state.status === "placed";
  elements.confirmation.hidden = state.status !== "placed";
  elements.orderReference.textContent = state.orderReference || "";
}

// Rebuild the cart on structural changes, not while a quantity is being typed.
function render() {
  document.querySelectorAll("[data-price-for]").forEach((label) => {
    const product = PRODUCTS[label.dataset.priceFor];
    if (product) label.textContent = formatINR(product.pricePaise);
  });

  elements.cartItems.replaceChildren();
  const entries = Object.entries(state.cart);
  if (entries.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.id = "empty-cart-row";
    emptyRow.innerHTML = `
      <td colspan="4"><div class="empty-cart">
        <span class="empty-cart-icon" aria-hidden="true">🛒</span>
        <p>Your cart is feeling a little empty.</p>
        <span>Add something you love to get started.</span>
      </div></td>`;
    elements.cartItems.append(emptyRow);
  } else {
    for (const [id, qty] of entries) {
      const product = PRODUCTS[id];
      const row = document.createElement("tr");
      row.dataset.productId = id;
      // Product details are constants defined above, not customer-controlled HTML.
      row.innerHTML = `
        <td><strong>${product.name}</strong>
          <small class="unit-price">${formatINR(product.pricePaise)} each</small></td>
        <td><div class="quantity-control">
          <button type="button" data-cart-action="decrease" data-product-id="${id}">
            <span aria-hidden="true">−</span><span class="sr-only">Decrease quantity for ${product.name}</span>
          </button>
          <input type="number" min="0" max="${MAX_QTY}" step="1"
            value="${qty}" data-quantity-for="${id}" data-testid="quantity-${id}"
            aria-label="Quantity for ${product.name}" />
          <button type="button" data-cart-action="increase" data-product-id="${id}">
            <span aria-hidden="true">+</span><span class="sr-only">Increase quantity for ${product.name}</span>
          </button>
        </div></td>
        <td class="line-total" data-testid="line-total-${id}">${formatINR(product.pricePaise * qty)}</td>
        <td><button type="button" class="remove-item-btn" data-cart-action="remove"
          data-product-id="${id}">Remove<span class="sr-only"> ${product.name}</span></button></td>`;
      elements.cartItems.append(row);
    }
  }
  renderSummary();
}

function addItem(id) {
  if (state.status !== "editing" || !Object.hasOwn(PRODUCTS, id)) return;
  state.cart[id] = Math.min((state.cart[id] || 0) + 1, MAX_QTY);
  if (state.errors.cart && Object.keys(state.cart).length) {
    state.errors.cart = null;
    renderErrors();
  }
  render();
}

function setQty(id, qty) {
  if (state.status !== "editing" || !Object.hasOwn(state.cart, id)) return;
  if (!Number.isInteger(qty) || qty < 0) { render(); return; }
  if (qty === 0) { removeItem(id); return; }
  state.cart[id] = Math.min(qty, MAX_QTY);
  render();
}

function removeItem(id) {
  if (state.status !== "editing" || !Object.hasOwn(state.cart, id)) return;
  delete state.cart[id];
  render();
}

function validate() {
  state.errors.cart = Object.keys(state.cart).length ? null : "empty";
  const trimmed = state.customerName.trim();
  state.errors.name = !trimmed ? "required"
    : (trimmed.length > MAX_NAME_LENGTH ? "tooLong" : null);
  renderErrors();

  if (state.errors.cart) elements.checkoutError.focus();
  else if (state.errors.name) elements.nameInput.focus();
  return !state.errors.cart && !state.errors.name;
}

function createOrderReference() {
  const suffix = globalThis.crypto?.randomUUID?.()
    ?.replaceAll("-", "").slice(0, 12)
    || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  return `LUM-${suffix.toUpperCase()}`;
}

function handleSubmit(event) {
  if (state.status !== "editing") { event.preventDefault(); return; }
  event.preventDefault();
  state.customerName = elements.nameInput.value;
  if (!validate()) return;
  // Lock synchronously before any side effect, including ID creation.
  state.status = "submitting";
  renderSummary();
  state.orderReference = createOrderReference();
  state.status = "placed";
  render();
  elements.confirmationHeading.focus();
}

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

// Handlers on static product buttons.
document.querySelectorAll(".add-to-cart-btn").forEach((button) => {
  button.addEventListener("click", () => addItem(button.dataset.productId));
});

// Delegate cart actions because render() replaces cart rows.
elements.cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-cart-action]");
  if (!button) return;
  const { cartAction: action, productId: id } = button.dataset;
  if (action === "increase") setQty(id, (state.cart[id] || 0) + 1);
  if (action === "decrease") setQty(id, (state.cart[id] || 0) - 1);
  if (action === "remove") removeItem(id);

  const replacement = elements.cartItems.querySelector(
    `button[data-cart-action="${action}"][data-product-id="${id}"]`
  );
  if (replacement && !replacement.disabled) replacement.focus();
  else if (action === "remove") {
    document.querySelector(`.add-to-cart-btn[data-product-id="${id}"]`)?.focus();
  } else {
    elements.cartItems.querySelector(`input[data-quantity-for="${id}"]`)?.focus();
  }
});

// During typing, keep the focused input mounted and only update dependent text.
elements.cartItems.addEventListener("input", (event) => {
  const input = event.target.closest("input[data-quantity-for]");
  if (!input || state.status !== "editing") return;
  const raw = input.value.trim();
  if (!/^(0|[1-9]\d*)$/.test(raw)) return;
  const id = input.dataset.quantityFor;
  const n = Number(raw);
  if (n === 0) return; // Remove only on change/commit, not on the first keystroke.
  if (!Number.isSafeInteger(n)) return;
  const qty = Math.min(n, MAX_QTY);
  if (qty !== n) input.value = String(qty);
  state.cart[id] = qty;
  renderSummary();
});

// On commit/blur, remove zero or restore invalid, incomplete values.
elements.cartItems.addEventListener("change", (event) => {
  const input = event.target.closest("input[data-quantity-for]");
  if (!input || state.status !== "editing") return;
  const id = input.dataset.quantityFor;
  const raw = input.value.trim();
  if (raw === "0") { removeItem(id); return; }
  if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
    render();
    return;
  }
  state.cart[id] = Math.min(Number(raw), MAX_QTY);
  render();
});

elements.nameInput.addEventListener("input", (event) => {
  state.customerName = event.target.value;
  if (state.customerName.trim() && state.customerName.trim().length <= MAX_NAME_LENGTH) {
    if (state.errors.name) {
      state.errors.name = null;
      renderErrors();
    }
  }
});

elements.form.addEventListener("submit", handleSubmit);
elements.startNewOrderButton.addEventListener("click", resetOrder);
render();
