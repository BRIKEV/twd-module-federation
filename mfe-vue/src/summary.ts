import { createApp } from 'vue';
import OrderSummary from './OrderSummary.vue';
import './shop.css';

/** Same contract as ./mount: a DOM node in, a teardown function out. */
export function mount(el: HTMLElement): () => void {
  const app = createApp(OrderSummary);
  app.mount(el);

  return () => {
    app.unmount();
  };
}
