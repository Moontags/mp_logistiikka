'use client';

import { useSyncExternalStore } from 'react';

// Joulutervehdys etusivulla. Jokainen rivinvaihto (\n) tekstissä aloittaa oman rivin.
// Piilottaa itsensä loppiaisen jälkeen (poista komponentti ensi syksynä).
const SHOW_UNTIL = Date.UTC(2027, 0, 7); // 7.1.2027
const noSubscribe = () => () => {};

export default function SeasonGreeting({ text, className }: { text: string; className?: string }) {
  // Palvelimella aina näkyvissä, selaimessa vain ennen päättymispäivää.
  const visible = useSyncExternalStore(
    noSubscribe,
    () => Date.now() < SHOW_UNTIL,
    () => true,
  );
  if (!visible) return null;
  return (
    <p className={className} role="note">
      {text.split('\n').map((line, i) => (
        <span key={i} style={{ display: 'block' }}>
          {line}
        </span>
      ))}
    </p>
  );
}
