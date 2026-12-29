import type { MouseEvent } from 'react';
import Shop from './Shop';
import Wiring from './Wiring';
import './app.css';

const PAGES = [
  { path: '/', label: 'Shared counter' },
  { path: '/shop', label: 'Shop' },
];

/** bootstrap.tsx renders again on `popstate`, so this is all the router we need. */
function navigate(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  window.history.pushState({}, '', event.currentTarget.href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export default function App() {
  const { pathname } = window.location;

  return (
    <div className="page">
      <nav className="nav" aria-label="Pages">
        {PAGES.map(({ path, label }) => (
          <a
            key={path}
            href={path}
            aria-current={pathname === path ? 'page' : undefined}
            onClick={navigate}
          >
            {label}
          </a>
        ))}
      </nav>
      {pathname === '/shop' ? <Shop /> : <Wiring />}
    </div>
  );
}
