import { twd, userEvent, screenDom, within, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { getCart, resetCart } from '@poc/bus';
import products from './mocks/products.json';

const mockProducts = () =>
  twd.mockRequest('products', {
    method: 'GET',
    url: '/api/modern/products',
    response: products,
    status: 200,
  });

describe('Shop: products table', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    resetCart();
  });

  it('finds a product by category, sorts by price and adds it to the cart', async () => {
    await mockProducts();
    await twd.visit('/shop');

    await userEvent.type(await screenDom.findByLabelText('Search products'), 'kitchen');
    await userEvent.click(await screenDom.findByRole('button', { name: /^Price/ }));
    const rows = await screenDom.findAllByRole('rowheader');
    expect(rows.map((row) => row.textContent)).to.deep.equal([
      'Enamel mugKitchen',
      'Steel bottleKitchen',
    ]);

    // There is only one bottle, so adding it sells it out.
    await userEvent.click(await screenDom.findByRole('button', { name: 'Add Steel bottle' }));
    const row = within(await screenDom.findByRole('row', { name: /Steel bottle/ }));
    twd.should(await row.findByText('Sold out'), 'be.visible');
    twd.should(await row.findByRole('button', { name: 'Add Steel bottle' }), 'be.disabled');

    // What the other teams will read from the shared cart.
    expect(getCart().lines).to.deep.equal([
      { id: 'p5', name: 'Steel bottle', price: 2400, stock: 1, quantity: 1 },
    ]);
  });

  it('offers to try again when the products do not load', async () => {
    await twd.mockRequest('products', {
      method: 'GET',
      url: '/api/modern/products',
      response: { error: 'Internal server error' },
      status: 500,
    });
    await twd.visit('/shop');
    twd.should(await screenDom.findByRole('alert'), 'contain.text', 'could not be loaded');

    await mockProducts();
    await userEvent.click(await screenDom.findByRole('button', { name: 'Try again' }));

    twd.should(await screenDom.findByRole('row', { name: /Desk lamp/ }), 'be.visible');
    twd.should(await screenDom.findByRole('row', { name: /Wool blanket/ }), 'be.visible');
  });
});
