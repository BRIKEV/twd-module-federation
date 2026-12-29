import { twd, userEvent, screenDom, within, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { resetCart } from '@poc/bus';
import products from './mocks/products.json';

const findRegion = async (name: string) =>
  within(await screenDom.findByRole('region', { name }));

const oldOrder = { id: 'A-1041', createdAt: '2026-12-02T10:15:00Z', status: 'shipped', total: 7200 };
const newOrder = { id: 'A-1042', createdAt: '2026-12-29T09:00:00Z', status: 'preparing', total: 7190 };

const mockOrders = (response: unknown) =>
  twd.mockRequest('orders', {
    method: 'GET',
    url: '/api/vue/orders',
    response,
    status: 200,
  });

describe('Shop: the three teams together', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    resetCart();
  });

  it('buys two products across three microfrontends', async () => {
    // Three teams, three APIs, one service worker: the host's.
    await twd.mockRequest('products', {
      method: 'GET',
      url: '/api/modern/products',
      response: products,
      status: 200,
    });
    await mockOrders([oldOrder]);
    await twd.mockRequest('placeOrder', {
      method: 'POST',
      url: '/api/legacy/orders',
      response: { id: newOrder.id },
      status: 201,
    });
    await twd.visit('/shop');

    // React 19
    const table = await findRegion('Products');
    await userEvent.click(await table.findByRole('button', { name: 'Add Canvas backpack' }));
    await userEvent.click(await table.findByRole('button', { name: 'Add Enamel mug' }));

    // Vue 3
    const summary = await findRegion('Your order');
    twd.should(await summary.findByRole('tab', { name: 'Cart (2)' }), 'be.visible');
    twd.should(await summary.findByText('€71.90'), 'be.visible');

    // React 17
    const checkout = await findRegion('Checkout');
    await userEvent.type(await checkout.findByLabelText('Full name'), 'Ada Lovelace');
    await userEvent.type(await checkout.findByLabelText('Email'), 'ada@example.com');
    await userEvent.type(await checkout.findByLabelText('Delivery address'), '12 St James Square');
    await mockOrders([newOrder, oldOrder]);
    await userEvent.click(await checkout.findByRole('button', { name: 'Place order · €71.90' }));

    const { request } = await twd.waitForRequest('placeOrder');
    expect(request).to.have.deep.property('items', [
      { productId: 'p1', quantity: 1 },
      { productId: 'p3', quantity: 1 },
    ]);
    twd.should(await checkout.findByText('Order A-1042 is on its way.'), 'be.visible');
    // Vue heard about it and loaded the orders again.
    twd.should(await summary.findByText('A-1042'), 'be.visible');
  });
});
