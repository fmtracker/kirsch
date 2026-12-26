/** The `page` query parameter, from 1. */
export function pageNumber(url: { searchParams: { get(name: string): string | null } }): number {
  const page = Number(url.searchParams.get("page") ?? 1);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

/** The current address with some query parameters changed; `null` drops one. */
export function withQuery(
  url: { pathname: string; search: string },
  changes: Record<string, string | number | null>,
): string {
  const params = new URLSearchParams(url.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) params.delete(key);
    else params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `?${search}` : url.pathname;
}
