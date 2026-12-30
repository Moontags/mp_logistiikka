import type { ReactNode } from 'react';

// Näkyvyys ratkaistaan sivukohtaisesti:
// - /ulkomaat: lib/ulkomaat-config.ts (tuotannossa 404, kunnes published: true; vain suomeksi)
// - /ulkomaat/hinnoittelu ja artikkelit: lib/features.ts ULKOMAAT_ENABLED (piilossa: ohjaus etusivulle)
export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
