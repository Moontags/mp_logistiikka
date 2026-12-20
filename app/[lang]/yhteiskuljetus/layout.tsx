import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { YHTEISKULJETUS_ENABLED } from '@/lib/features';
import { localizedPath, resolveLocale } from '@/lib/i18n';

// Kun palvelu on piilotettu (lib/features.ts), vanhat linkit ohjataan etusivulle.
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  if (!YHTEISKULJETUS_ENABLED) redirect(localizedPath(resolveLocale((await params).lang), '/'));
  return children;
}
