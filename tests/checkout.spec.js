const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  // Fresh isolated browser context and page for each test.
  await page.goto('/');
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
