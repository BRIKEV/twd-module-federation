import React from 'react';
import { cartTotal, formatPrice, getCart, orderPlaced, subscribeCart } from '@poc/bus';
import type { CartSnapshot } from '@poc/bus';
import './shop.css';

type Field = 'name' | 'email' | 'address';
type Values = Record<Field, string>;

interface State {
  cart: CartSnapshot;
  values: Values;
  errors: Partial<Values>;
  sending: boolean;
  message: { kind: 'ok' | 'error'; text: string } | null;
}

const EMPTY: Values = { name: '', email: '', address: '' };

const FIELDS: Array<{ name: Field; label: string; type: string; autoComplete: string }> = [
  { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'address', label: 'Delivery address', type: 'text', autoComplete: 'street-address' },
];

export function validate(values: Values): Partial<Values> {
  const errors: Partial<Values> = {};
  if (!values.name.trim()) errors.name = 'Enter your name';
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) errors.email = 'Enter a valid email';
  if (!values.address.trim()) errors.address = 'Enter an address';
  return errors;
}

/**
 * The checkout team, still on React 17: a class, `this.setState` and no hooks.
 * It reads the shared cart, sends the order to its own API and tells the other
 * teams with `orderPlaced`.
 */
export default class CheckoutForm extends React.Component<Record<string, never>, State> {
  state: State = { cart: getCart(), values: EMPTY, errors: {}, sending: false, message: null };

  private unsubscribe?: () => void;
  private mounted = false;

  componentDidMount() {
    this.mounted = true;
    this.unsubscribe = subscribeCart((cart) => this.setState({ cart }));
  }

  componentWillUnmount() {
    this.mounted = false;
    this.unsubscribe?.();
  }

  handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const field = event.target.name as Field;
    const { value } = event.target;
    this.setState((state) => ({
      values: { ...state.values, [field]: value },
      errors: { ...state.errors, [field]: undefined },
    }));
  };

  handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const { cart, values, sending } = this.state;
    if (sending) return;

    const errors = validate(values);
    this.setState({ errors, message: null });
    if (Object.keys(errors).length > 0) return;

    this.setState({ sending: true });
    try {
      const res = await fetch('/api/legacy/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: {
            name: values.name.trim(),
            email: values.email.trim(),
            address: values.address.trim(),
          },
          items: cart.lines.map(({ id, quantity }) => ({ productId: id, quantity })),
        }),
      });
      if (!res.ok) throw new Error(`Orders answered ${res.status}`);
      const order: { id: string } = await res.json();
      if (this.mounted) {
        this.setState({
          values: EMPTY,
          sending: false,
          message: { kind: 'ok', text: `Order ${order.id} is on its way.` },
        });
      }
      orderPlaced(order.id);
    } catch {
      if (this.mounted) {
        this.setState({
          sending: false,
          message: { kind: 'error', text: 'The order was not placed. Your cart is still here, try again.' },
        });
      }
    }
  };

  render() {
    const { cart, values, errors, sending, message } = this.state;
    const isEmpty = cart.lines.length === 0;

    return (
      <section className="shop-checkout" aria-label="Checkout">
        <h2>Checkout</h2>
        <form noValidate onSubmit={this.handleSubmit}>
          {FIELDS.map(({ name, label, type, autoComplete }) => {
            const error = errors[name];
            return (
              <div className="shop-checkout__field" key={name}>
                <label htmlFor={`checkout-${name}`}>{label}</label>
                <input
                  id={`checkout-${name}`}
                  name={name}
                  type={type}
                  autoComplete={autoComplete}
                  value={values[name]}
                  onChange={this.handleChange}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `checkout-${name}-error` : undefined}
                />
                {error ? (
                  <p id={`checkout-${name}-error`} className="shop-checkout__error">
                    {error}
                  </p>
                ) : null}
              </div>
            );
          })}

          <button type="submit" disabled={isEmpty || sending}>
            {sending
              ? 'Placing order…'
              : isEmpty
                ? 'Your cart is empty'
                : `Place order · ${formatPrice(cartTotal(cart))}`}
          </button>
        </form>

        {message ? (
          <p
            role={message.kind === 'ok' ? 'status' : 'alert'}
            className={`shop-checkout__message shop-checkout__message--${message.kind}`}
          >
            {message.text}
          </p>
        ) : null}
      </section>
    );
  }
}
