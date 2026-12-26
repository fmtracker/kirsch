import { AsyncLocalStorage } from "node:async_hooks";
import { useLocale } from "#lib/format.ts";

/** Numbers are formatted deep inside pages, so the reader's locale travels with the request. */
const reader = new AsyncLocalStorage<string>();
useLocale(() => reader.getStore() ?? "en");

export const withLocale = <T>(locale: string, work: () => T): T => reader.run(locale, work);

/**
 * The first language a browser asks for. Resolved to one that Intl has, so that made-up tags cannot
 * fill the cache of formatters.
 */
export function readerLocale(acceptLanguage: string | null): string {
  const first = acceptLanguage?.split(",")[0]?.split(";")[0]?.trim();
  if (!first) return "en";
  try {
    const [known] = Intl.NumberFormat.supportedLocalesOf(first);
    return known ? new Intl.NumberFormat(known).resolvedOptions().locale : "en";
  } catch {
    return "en";
  }
}
