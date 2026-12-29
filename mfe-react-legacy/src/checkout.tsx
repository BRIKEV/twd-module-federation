import ReactDOM from 'react-dom';
import CheckoutForm from './CheckoutForm';

/** Same contract as ./mount: a DOM node in, a teardown function out. */
export function mount(el: HTMLElement): () => void {
  ReactDOM.render(<CheckoutForm />, el);

  return () => {
    ReactDOM.unmountComponentAtNode(el);
  };
}
