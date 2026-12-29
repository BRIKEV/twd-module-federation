import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { startTWD } from '../../tooling/start-twd';

const rootEl = document.getElementById('root');
if (rootEl) {
  const root = ReactDOM.createRoot(rootEl);
  let visits = 0;

  // A new key per navigation mounts the page again, remotes included. The
  // containers stay loaded: only the UI starts over.
  const render = () =>
    root.render(
      <React.StrictMode key={visits++}>
        <App />
      </React.StrictMode>,
    );

  render();
  window.addEventListener('popstate', render);
}

/**
 * The one and only TWD of the composed page.
 *
 * The remotes start TWD in their standalone entries, which the host never
 * loads, so this suite and this service worker are alone here. The remotes run
 * on the host's origin, so this worker answers their requests too.
 */
if (import.meta.env.DEV) {
  void startTWD(
    // What `import.meta.glob` is in Vite.
    import.meta.webpackContext('./', { recursive: true, regExp: /\.twd\.test\.ts$/ }),
  );
}
