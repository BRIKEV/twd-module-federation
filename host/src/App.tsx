import React, { lazy, Suspense, useSyncExternalStore } from 'react';
import { subscribe, getState, reset, instanceId } from '@poc/bus';
import RemoteOutlet from './RemoteOutlet';
import ErrorBoundary from './ErrorBoundary';
import './app.css';

// Contract A. A federated React component behaves exactly like a local one,
// Suspense included, but only because this remote shares the host's React.
const ModernWidget = lazy(() => import('mfe_react_modern/Widget'));

function Loading({ name }: { name: string }) {
  return <div className="outlet-loading">Loading {name}…</div>;
}

/** Shows which remote owns this part of the page, and where it comes from. */
function Boundary({ origin, children }: { origin: string; children: React.ReactNode }) {
  return (
    <div className="boundary">
      <span className="boundary__label">{origin}</span>
      {children}
    </div>
  );
}

export default function App() {
  const snapshot = useSyncExternalStore(subscribe, getState);

  return (
    <div className="page">
      <header className="page__head">
        <h1 className="page__title">Three microfrontends, one page</h1>
        <p className="page__lede">
          A React {React.version} host with a React 19, a React 17 and a Vue 3
          remote. Each one is built, served and tested on its own.
        </p>
      </header>

      <section className="statusbar" aria-label="Shared store">
        <div className="statusbar__item">
          <span className="statusbar__label">shared count</span>
          <output className="statusbar__value statusbar__value--big">
            {snapshot.count}
          </output>
        </div>
        <div className="statusbar__item">
          <span className="statusbar__label">last touched by</span>
          <span className="statusbar__value">{snapshot.lastSource}</span>
        </div>
        <div className="statusbar__item">
          <span className="statusbar__label">host bus instance</span>
          <span className="statusbar__value">{instanceId}</span>
        </div>
        <button
          type="button"
          className="statusbar__reset"
          onClick={() => reset('Host')}
        >
          Reset
        </button>
      </section>

      <main className="grid">
        <Boundary origin="mfe_react_modern :3001">
          <ErrorBoundary name="Modern React remote">
            <Suspense fallback={<Loading name="modern React remote" />}>
              <ModernWidget />
            </Suspense>
          </ErrorBoundary>
        </Boundary>

        <Boundary origin="mfe_react_legacy :3002">
          <RemoteOutlet
            name="Legacy React remote"
            load={() => import('mfe_react_legacy/mount')}
            props={{ hostLabel: 'host (React 19)' }}
          />
        </Boundary>

        <Boundary origin="mfe_vue :3003">
          <RemoteOutlet
            name="Vue remote"
            load={() => import('mfe_vue/mount')}
            props={{ hostLabel: 'host (React 19)' }}
          />
        </Boundary>
      </main>

      <footer className="page__foot">
        <p>
          <strong>Try it.</strong> Click <code>+1</code> in any card. All three
          update, and so does the bar above: three renderers, one store.
        </p>
        <p>
          The <em>bus instance</em> id is the same in all four places, so{' '}
          <code>@poc/bus</code> resolved to one shared module and not to four
          bundled copies.
        </p>
        <p>
          The two React cards show different versions because there really are
          two React instances on this page. See{' '}
          <code>mfe-react-legacy/module-federation.config.ts</code>.
        </p>
      </footer>
    </div>
  );
}
