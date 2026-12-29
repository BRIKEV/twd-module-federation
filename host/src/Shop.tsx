import { lazy, Suspense } from 'react';
import Boundary from './Boundary';
import ErrorBoundary from './ErrorBoundary';
import Loading from './Loading';
import RemoteOutlet from './RemoteOutlet';

const Products = lazy(() => import('mfe_react_modern/Products'));

/**
 * One shop, three teams. The host only places the pieces: they talk to each
 * other through the cart in @poc/bus, and nothing passes through here.
 */
export default function Shop() {
  return (
    <>
      <header className="page__head page__head--compact">
        <h1 className="page__title">One shop, three teams</h1>
      </header>

      <main className="shop">
        <div className="shop__products">
          <Boundary origin="mfe_react_modern :3001">
            <ErrorBoundary name="Products">
              <Suspense fallback={<Loading name="products" />}>
                <Products />
              </Suspense>
            </ErrorBoundary>
          </Boundary>
        </div>
        <Boundary origin="mfe_vue :3003">
          <RemoteOutlet name="Your order" load={() => import('mfe_vue/summary')} />
        </Boundary>
        <Boundary origin="mfe_react_legacy :3002">
          <RemoteOutlet name="Checkout" load={() => import('mfe_react_legacy/checkout')} />
        </Boundary>
      </main>
    </>
  );
}
