import React from 'react';
import ReactDOM from 'react-dom/client';
import Widget from './Widget';
import Products from './Products';
import './standalone.css';
import { startTWD } from '../../tooling/start-twd';

/**
 * Standalone harness. Every remote must run on its own so a team can develop
 * it without booting the host — open http://localhost:3001 directly.
 * The host never loads this file; it only loads the exposed `./Widget`.
 */
const isShop = () => window.location.pathname === '/shop';

const rootEl = document.getElementById('root');
if (rootEl) {
  const root = ReactDOM.createRoot(rootEl);
  let visits = 0;

  // A new key per navigation mounts the widget again. `twd.visit()` navigates,
  // so every test starts from a fresh component instead of the last test's.
  const render = () =>
    root.render(
      <React.StrictMode key={visits++}>
        <main className={isShop() ? 'standalone standalone--wide' : 'standalone'}>
          <p className="standalone__note">
            Running standalone on :3001. The host is not involved.
          </p>
          {isShop() ? <Products /> : <Widget />}
        </main>
      </React.StrictMode>,
    );

  render();
  window.addEventListener('popstate', render);
}

/**
 * TWD lives in the standalone harness, never in the exposed module.
 *
 * Under federation all three remotes run on the *host's* origin, and every
 * `initTWD()` call appends its own `#twd-sidebar-root`. Wiring this into
 * Widget.tsx would give the host page one sidebar per remote on top of the
 * host's own. Here on :3001 this microfrontend owns the whole origin, including
 * its own `/mock-sw.js`. The composed page has its own suite in host/.
 */
if (import.meta.env.DEV) {
  void startTWD(
    // What `import.meta.glob` is in Vite.
    import.meta.webpackContext('./', { recursive: true, regExp: /\.twd\.test\.ts$/ }),
  );
}
