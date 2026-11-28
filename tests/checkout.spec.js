const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  // Fresh isolated browser context and page for each test.
  await page.goto('/');
  await expect(page.getByTestId('order-total')).toHaveText('₹0.00');
  await expect(page.getByText('Your cart is feeling a little empty.')).toBeVisible();
});

test('TC-01: successful checkout shows exactly one confirmation with a reference', async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
  await page.getByLabel('Full name').fill('Asha Test');
  await expect(page.getByTestId('order-total')).toHaveText('₹249.50');
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(page.getByRole('heading', { name: 'Order confirmed!' })).toBeVisible();
  await expect(page.getByTestId('order-reference')).toHaveText(/^LUM-[A-Z0-9]+$/);
  await expect(page.getByTestId('order-confirmation')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to Cart – Studio Notebook' })).toBeDisabled();
});

test('TC-02: missing name blocks checkout and preserves cart', async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(page.locator('#name-error')).toBeVisible();
  await expect(page.locator('#name-error')).toHaveText('Full name is required.');
  await expect(page.getByLabel('Full name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByTestId('order-total')).toHaveText('₹249.50');
  await expect(page.getByTestId('quantity-notebook')).toHaveValue('1');
  await expect(page.getByTestId('order-confirmation')).toBeHidden();
  await expect(page.getByTestId('order-reference')).toBeEmpty();
});

test('TC-03: quantity change updates the exact line and order totals', { tag: '@required' }, async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
  await page.getByRole('button', { name: 'Add to Cart – Ceramic Mug' }).click();
  await expect(page.getByTestId('order-total')).toHaveText('₹349.49');
  await page.getByRole('spinbutton', { name: 'Quantity for Ceramic Mug' }).fill('3');
  await expect(page.getByTestId('line-total-mug')).toHaveText('₹299.97');
  await expect(page.getByTestId('line-total-notebook')).toHaveText('₹249.50');
  await expect(page.getByTestId('subtotal')).toHaveText('₹549.47');
  await expect(page.getByTestId('order-total')).toHaveText('₹549.47');
});

test('REG-01: each catalog price matches the single JS price source', async ({ page }) => {
  await expect(page.locator('[data-price-for="notebook"]')).toHaveText('₹249.50');
  await expect(page.locator('[data-price-for="mug"]')).toHaveText('₹99.99');
  await expect(page.locator('[data-price-for="notebook"]')).toHaveCount(1);
  await expect(page.locator('[data-price-for="mug"]')).toHaveCount(1);
  await expect(page.getByText('₹499.00')).toHaveCount(0);
  await expect(page.getByText('₹799.00')).toHaveCount(0);
});

test('REG-02: both errors appear for empty cart and empty name', async ({ page }) => {
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(page.getByTestId('checkout-error'))
    .toHaveText('Your cart is empty. Add at least one item before checkout.');
  await expect(page.locator('#name-error')).toHaveText('Full name is required.');
  await expect(page.getByTestId('order-confirmation')).toBeHidden();
});

test('REG-03: typing 10 does not destroy input focus', async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Cart – Ceramic Mug' }).click();
  const quantity = page.getByRole('spinbutton', { name: 'Quantity for Ceramic Mug' });
  await quantity.fill('');
  await quantity.pressSequentially('10');
  await expect(quantity).toBeFocused();
  await expect(quantity).toHaveValue('10');
  await expect(page.getByTestId('order-total')).toHaveText('₹999.90');
});

test('REG-04: entering zero waits for change before removing the row', async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Cart – Ceramic Mug' }).click();
  const quantity = page.getByRole('spinbutton', { name: 'Quantity for Ceramic Mug' });
  await quantity.fill('0');
  await expect(quantity).toBeVisible();
  await page.getByLabel('Full name').click();
  await expect(page.getByTestId('quantity-mug')).toHaveCount(0);
  await expect(page.getByTestId('order-total')).toHaveText('₹0.00');
});

test('order integrity: two submits in the same tick create one order', async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
  await page.getByLabel('Full name').fill('Asha Test');
  await page.evaluate(() => {
    const form = document.getElementById('checkout-form');
    form.requestSubmit();
    form.requestSubmit();
  });
  const reference = page.getByTestId('order-reference');
  await expect(reference).toHaveText(/^LUM-[A-Z0-9]+$/);
  const first = await reference.innerText();
  await page.locator('#checkout-form').dispatchEvent('submit');
  await expect(reference).toHaveText(first);
});

test.describe('Validation', () => {
  test('VAL-01: empty cart blocks checkout and keeps the typed name', async ({ page }) => {
    const nameInput = page.getByLabel('Full name');

    await nameInput.fill('Asha Test');
    await page.getByRole('button', { name: 'Place Order' }).click();

    await expect(page.getByTestId('checkout-error')).toHaveText(
      'Your cart is empty. Add at least one item before checkout.'
    );
    await expect(nameInput).toHaveValue('Asha Test');
    await expect(page.locator('#name-error')).toBeHidden();
    await expect(page.getByTestId('order-confirmation')).toBeHidden();
  });

  test('VAL-02: a name of only spaces is treated as blank', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
    await page.getByLabel('Full name').fill('   ');
    await page.getByRole('button', { name: 'Place Order' }).click();

    await expect(page.locator('#name-error')).toHaveText('Full name is required.');
    await expect(page.locator('#name-error')).toBeVisible();
    await expect(page.getByLabel('Full name')).toHaveValue('   ');
    await expect(page.getByTestId('order-total')).toHaveText('₹249.50');
    await expect(page.getByTestId('order-confirmation')).toBeHidden();
  });

  test('VAL-03: errors clear once the customer fixes them', async ({ page }) => {
    const nameInput = page.getByLabel('Full name');
    const cartError = page.getByTestId('checkout-error');
    const nameError = page.locator('#name-error');

    await page.getByRole('button', { name: 'Place Order' }).click();
    await expect(cartError).toBeVisible();
    await expect(nameError).toBeVisible();
    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');

    await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
    await expect(cartError).toBeHidden();
    await expect(nameError).toHaveText('Full name is required.');

    await nameInput.fill('Asha Test');
    await expect(nameError).toBeHidden();
    await expect(nameInput).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByTestId('order-total')).toHaveText('₹249.50');
  });
});

test.describe('Cart maths', () => {
  test('CART-01: + and − buttons update the total; − is disabled at 1', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to Cart – Ceramic Mug' }).click();

    const decrease = page.getByRole('button', { name: 'Decrease quantity for Ceramic Mug' });
    const increase = page.getByRole('button', { name: 'Increase quantity for Ceramic Mug' });
    const quantity = page.getByRole('spinbutton', { name: 'Quantity for Ceramic Mug' });

    await expect(decrease).toBeDisabled();
    await increase.click();
    await increase.click();
    await expect(quantity).toHaveValue('3');
    await expect(page.getByTestId('line-total-mug')).toHaveText('₹299.97');
    await expect(page.getByTestId('order-total')).toHaveText('₹299.97');

    await decrease.click();
    await expect(quantity).toHaveValue('2');
    await expect(page.getByTestId('line-total-mug')).toHaveText('₹199.98');
    await expect(page.getByTestId('order-total')).toHaveText('₹199.98');
  });

  test('CART-02: removing every item shows the empty cart again', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
    await page.getByRole('button', { name: 'Add to Cart – Ceramic Mug' }).click();
    await expect(page.getByTestId('order-total')).toHaveText('₹349.49');

    await page.getByRole('button', { name: 'Remove Studio Notebook' }).click();
    await expect(page.getByTestId('order-total')).toHaveText('₹99.99');
    await expect(page.getByTestId('quantity-notebook')).toHaveCount(0);

    await page.getByRole('button', { name: 'Remove Ceramic Mug' }).click();
    await expect(page.getByTestId('order-total')).toHaveText('₹0.00');
    await expect(page.locator('#empty-cart-row')).toBeVisible();
    await expect(page.getByText('Your cart is feeling a little empty.')).toBeVisible();
    await expect(page.locator('#cart-count')).toHaveText('0');
  });

  test('CART-03: quantity is capped at 10', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to Cart – Ceramic Mug' }).click();

    const quantity = page.getByRole('spinbutton', { name: 'Quantity for Ceramic Mug' });
    await quantity.fill('50');

    await expect(quantity).toHaveValue('10');
    await expect(page.getByTestId('line-total-mug')).toHaveText('₹999.90');
    await expect(page.getByTestId('order-total')).toHaveText('₹999.90');
    await expect(page.getByRole('button', {
      name: 'Increase quantity for Ceramic Mug'
    })).toBeDisabled();
    await expect(page.getByRole('button', {
      name: 'Add to Cart – Ceramic Mug'
    })).toBeDisabled();
  });

  test('CART-04: invalid quantity is restored after leaving the field', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to Cart – Ceramic Mug' }).click();

    const quantity = page.getByRole('spinbutton', { name: 'Quantity for Ceramic Mug' });
    await quantity.fill('3');
    await expect(page.getByTestId('order-total')).toHaveText('₹299.97');

    await quantity.fill('');
    await page.getByLabel('Full name').click();

    await expect(quantity).toHaveValue('3');
    await expect(page.getByTestId('line-total-mug')).toHaveText('₹299.97');
    await expect(page.getByTestId('order-total')).toHaveText('₹299.97');
  });
});

test('ORD-01: Two submits in the same tick create one order', async ({ page }) => {
  await page.getByRole('button', {
    name: 'Add to Cart – Studio Notebook'
  }).click();

  await page.getByLabel('Full name').fill('Asha Test');

  await expect(page.getByTestId('order-total'))
    .toHaveText('₹249.50');

  const references = await page.evaluate(() => {
    const form = document.querySelector('#checkout-form');
    const reference = document.querySelector('#order-reference');

    form.requestSubmit();
    const first = reference.textContent;

    form.requestSubmit();
    const second = reference.textContent;

    return { first, second };
  });

  expect(references.first).toMatch(/^LUM-[A-Z0-9]+$/);
  expect(references.second).toBe(references.first);

  await expect(page.getByTestId('order-confirmation'))
    .toBeVisible();

  await expect(page.getByTestId('order-confirmation'))
    .toHaveCount(1);

  await expect(page.getByTestId('order-reference'))
    .toHaveText(references.first);

  await expect(page.getByRole('heading', {
    name: 'Order confirmed!'
  })).toHaveCount(1);

  await expect(page.locator('#checkout-form'))
    .toBeHidden();
});


test.describe('Order integrity', () => {
  test('ORD-02: Start New Order returns to a clean checkout', async ({ page }) => {
    await page.getByRole('button', { name: 'Add to Cart – Studio Notebook' }).click();
    await page.getByLabel('Full name').fill('Asha Test');
    await page.getByRole('button', { name: 'Place Order' }).click();

    await expect(page.getByTestId('order-confirmation')).toBeVisible();
    await expect(page.getByTestId('order-reference')).toHaveText(/^LUM-[A-Z0-9]+$/);
    await page.getByRole('button', { name: 'Start New Order' }).click();

    await expect(page.getByTestId('order-total')).toHaveText('₹0.00');
    await expect(page.locator('#cart-count')).toHaveText('0');
    await expect(page.locator('#empty-cart-row')).toBeVisible();
    await expect(page.getByLabel('Full name')).toHaveValue('');
    await expect(page.locator('#checkout-form')).toBeVisible();
    await expect(page.getByTestId('order-confirmation')).toBeHidden();
    await expect(page.getByTestId('order-reference')).toBeEmpty();
    await expect(page.getByRole('button', {
      name: 'Add to Cart – Studio Notebook'
    })).toBeEnabled();
    await expect(page.getByRole('button', {
      name: 'Add to Cart – Ceramic Mug'
    })).toBeEnabled();
    await expect(page.getByRole('button', { name: 'Place Order' })).toBeEnabled();
  });
});


test('ORD-03: rapid double-click on Place Order shows one confirmation', async ({ page }) => {
  await page.getByRole('button', {
    name: 'Add to Cart – Studio Notebook'
  }).click();
  await page.getByLabel('Full name').fill('Asha Test');
  await expect(page.getByTestId('order-total'))
    .toHaveText('₹249.50');
  const placeOrderButton = page.getByRole('button', {
    name: 'Place Order'
  });
  await placeOrderButton.dblclick();
  const confirmation = page.getByTestId('order-confirmation');
  const reference = page.getByTestId('order-reference');
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toHaveCount(1);
  await expect(page.getByRole('heading', {
    name: 'Order confirmed!'
  })).toBeVisible();
  await expect(reference).toHaveText(/^LUM-[A-Z0-9]+$/);
  const originalReference = await reference.textContent();
  await expect(page.locator('#checkout-form')).toBeHidden();
  await expect(reference).toHaveText(originalReference);
  await expect(page.getByTestId('order-confirmation'))
    .toHaveCount(1);
});
