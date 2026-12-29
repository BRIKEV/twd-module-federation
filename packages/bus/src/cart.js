/**
 * The cart, shared by the three microfrontends of the shop.
 *
 * It is the whole contract between the teams. The products team calls
 * `addToCart`, the checkout team reads the lines and calls `orderPlaced`, and
 * the summary team shows all of it. No team imports code from another one.
 *
 * Same rules as the counter: the snapshot is replaced on every change, never
 * mutated, and it holds plain data that any framework can read.
 */
const empty = { lines: [], lastOrderId: null };

let cart = empty;
const listeners = new Set();

function commit(next) {
  cart = next;
  for (const listener of listeners) listener(cart);
}

export function getCart() {
  return cart;
}

/** Fires immediately with the current cart. Returns an unsubscribe function. */
export function subscribeCart(listener) {
  listeners.add(listener);
  listener(cart);
  return () => {
    listeners.delete(listener);
  };
}

/** Adds one unit. A product that is already in the cart gets one more. */
export function addToCart({ id, name, price, stock }) {
  const line = cart.lines.find((item) => item.id === id);
  if (line) {
    setQuantity(id, line.quantity + 1);
    return;
  }
  commit({ ...cart, lines: [...cart.lines, { id, name, price, stock, quantity: 1 }] });
}

/** A quantity of 0 removes the line. It never goes over the stock. */
export function setQuantity(id, quantity) {
  commit({
    ...cart,
    lines: cart.lines
      .map((line) => (line.id === id ? { ...line, quantity: Math.min(quantity, line.stock) } : line))
      .filter((line) => line.quantity > 0),
  });
}

/** Empties the cart and announces the new order to the other teams. */
export function orderPlaced(orderId) {
  commit({ lines: [], lastOrderId: orderId });
}

export function resetCart() {
  commit(empty);
}

export function cartTotal({ lines }) {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

export function cartCount({ lines }) {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** One price format for the three teams. Prices are in cents. */
export function formatPrice(cents) {
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}
