import { english } from './messages-en';

export type Locale = 'fi' | 'en';
export type LocaleParams = { params: Promise<{ lang: string }> };
export type Translator = (
  message: string,
  ...values: (string | number | null | undefined)[]
) => string;

export function resolveLocale(lang: string): Locale {
  return lang === 'en' ? 'en' : 'fi';
}

export function createTranslator(locale: Locale): Translator {
  return (message, ...values) => {
    const template =
      locale === 'en' && Object.hasOwn(english, message) ? english[message] : message;
    return values.length
      ? template.replace(/\{(\d+)\}/g, (_, index) => String(values[index]))
      : template;
  };
}

export function localizedPath(locale: Locale, path: string) {
  if (locale === 'fi') return path;
  return path === '/' ? '/en' : `/en${path}`;
}

export function pageAlternates(locale: Locale, canonical: string) {
  const path = canonical.startsWith('https://') ? new URL(canonical).pathname : canonical;
  return {
    canonical: localizedPath(locale, path),
    languages: { fi: path, en: localizedPath('en', path), 'x-default': path },
  };
}

export function formattingLocale(locale: Locale) {
  return locale === 'en' ? 'en-GB' : 'fi-FI';
}
