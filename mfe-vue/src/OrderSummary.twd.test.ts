import { twd, userEvent, screenDom, within, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { addToCart, orderPlaced, resetCart } from '@poc/bus';
import orders from './mocks/orders.json';

const mockOrders = (response: unknown) =>
  twd.mockRequest('orders', {
    method: 'GET',
    url: '/api/vue/orders',
    response,
    status: 200,
  });

describe('Shop: order summary', () => {
  beforeEach(async () => {
    twd.clearRequestMockRules();
    resetCart();
    await mockOrders(orders);
  });

  it('changes quantities and keeps the total up to date', async () => {
    await twd.visit('/shop');
    twd.should(await screenDom.findByText('Your cart is empty.'), 'be.visible');

    // The products team is not here, so the test does its part of the contract.
    addToCart({ id: 'p2', name: 'Desk lamp', price: 3450, stock: 2 });
    addToCart({ id: 'p3', name: 'Enamel mug', price: 1290, stock: 24 });
    twd.should(await screenDom.findByRole('tab', { name: 'Cart (2)' }), 'be.visible');

    await userEvent.click(await screenDom.findByRole('button', { name: 'One more Desk lamp' }));
    twd.should(await screenDom.findByText('€81.90'), 'be.visible');
    // Two lamps is all there is.
    twd.should(await screenDom.findByRole('button', { name: 'One more Desk lamp' }), 'be.disabled');

    await userEvent.click(await screenDom.findByRole('button', { name: 'One less Enamel mug' }));
    twd.should(await screenDom.findByRole('tab', { name: 'Cart (2)' }), 'be.visible');
    expect(screenDom.queryByText('Enamel mug')).to.equal(null);
  });

  it('opens the orders tab when another team places an order', async () => {
    await twd.visit('/shop');
    addToCart({ id: 'p2', name: 'Desk lamp', price: 3450, stock: 5 });
    await userEvent.hover(await screenDom.findByRole('tab', { name: 'Cart (1)' }));

    await mockOrders([
      { id: 'A-1042', createdAt: '2026-12-29T09:00:00Z', status: 'preparing', total: 3450 },
      ...orders,
    ]);
    orderPlaced('A-1042');

    twd.should(
      await screenDom.findByRole('tab', { name: 'Orders' }),
      'have.attr',
      'aria-selected',
      'true',
    );
    const panel = within(await screenDom.findByRole('tabpanel', { name: 'Orders' }));
    await userEvent.hover(await panel.findByText('A-1042'));
    twd.should(await panel.findByText('29 Dec · preparing'), 'be.visible');
    twd.should(await screenDom.findByRole('tab', { name: 'Cart (0)' }), 'be.visible');
  });
});
