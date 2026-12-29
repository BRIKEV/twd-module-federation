import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach } from 'twd-js/runner';
import { addToCart, getCart, resetCart } from '@poc/bus';

const fill = async (label: string, value: string) =>
  userEvent.type(await screenDom.findByLabelText(label), value);

describe('Shop: checkout form', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    resetCart();
    // The products team is not here, so the test does its part of the contract.
    addToCart({ id: 'p3', name: 'Enamel mug', price: 1290, stock: 24 });
    addToCart({ id: 'p3', name: 'Enamel mug', price: 1290, stock: 24 });
  });

  it('checks the form and then sends the order', async () => {
    await twd.mockRequest('placeOrder', {
      method: 'POST',
      url: '/api/legacy/orders',
      response: { id: 'A-1042' },
      status: 201,
    });
    await twd.visit('/shop');

    await fill('Full name', 'Ada Lovelace');
    await fill('Email', 'ada');
    await userEvent.click(await screenDom.findByRole('button', { name: /^Place order/ }));
    twd.should(await screenDom.findByText('Enter a valid email'), 'be.visible');
    twd.should(await screenDom.findByText('Enter an address'), 'be.visible');

    await fill('Email', '@example.com');
    await fill('Delivery address', '12 St James Square');
    await userEvent.click(await screenDom.findByRole('button', { name: /^Place order/ }));

    const { request } = await twd.waitForRequest('placeOrder');
    expect(request).to.deep.equal({
      customer: { name: 'Ada Lovelace', email: 'ada@example.com', address: '12 St James Square' },
      items: [{ productId: 'p3', quantity: 2 }],
    });
    twd.should(await screenDom.findByRole('status'), 'have.text', 'Order A-1042 is on its way.');
    expect(getCart()).to.deep.equal({ lines: [], lastOrderId: 'A-1042' });
  });

  it('keeps the cart and the form when the order fails', async () => {
    await twd.mockRequest('placeOrder', {
      method: 'POST',
      url: '/api/legacy/orders',
      response: { error: 'Internal server error' },
      status: 500,
    });
    await twd.visit('/shop');

    await fill('Full name', 'Ada Lovelace');
    await fill('Email', 'ada@example.com');
    await fill('Delivery address', '12 St James Square');
    await userEvent.click(await screenDom.findByRole('button', { name: /^Place order/ }));

    twd.should(await screenDom.findByRole('alert'), 'contain.text', 'The order was not placed');
    twd.should(await screenDom.findByLabelText('Full name'), 'have.value', 'Ada Lovelace');
    expect(getCart().lines).to.have.length(1);
  });
});
