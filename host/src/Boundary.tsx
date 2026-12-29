import type { ReactNode } from 'react';

/** Shows which remote owns this part of the page, and where it comes from. */
export default function Boundary({ origin, children }: { origin: string; children: ReactNode }) {
  return (
    <div className="boundary">
      <span className="boundary__label">{origin}</span>
      {children}
    </div>
  );
}
