import ReactDOM from 'react-dom';
import LegacyWidget from './LegacyWidget';
import CheckoutForm from './CheckoutForm';
import './widget.css';
import './standalone.css';
import { startTWD } from '../../tooling/start-twd';

/**
 * Standalone harness — open http://localhost:3002 directly.
 * Uses the same React 17 `ReactDOM.render` the exposed mount() uses.
 */
const rootEl = document.getElementById('root');
if (rootEl) {
  let visits = 0;

  // A new key per navigation mounts the widget again, so every `twd.visit()`
  // starts from a fresh component. See mfe-react-modern/src/bootstrap.tsx.
  const render = () =>
    ReactDOM.render(
      <main className="standalone" key={visits++}>
        <p className="standalone__note">
          Running standalone on :3002. The host is not involved.
        </p>
        {window.location.pathname === '/shop' ? (
          <CheckoutForm />
        ) : (
          <LegacyWidget />
        )}
      </main>,
      rootEl,
    );

  render();
  window.addEventListener('popstate', render);
}

/**
 * TWD lives in the standalone harness, never in the exposed module — see the
 * note in mfe-react-modern/src/bootstrap.tsx for why.
 *
 * Worth noting that TWD renders its sidebar with Preact, so it does not care
 * that this app is on React 17. The same version of twd-js drives the React 19
 * remote next door.
 */
if (import.meta.env.DEV) {
  void startTWD(
    // What `import.meta.glob` is in Vite.
    import.meta.webpackContext('./', { recursive: true, regExp: /\.twd\.test\.ts$/ }),
  );
}
