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

/** An action of the current page that comes back to the same query parameters. */
export function actionHere(url: { search: string }, action: string): string {
  const params = new URLSearchParams(url.search);
  // Without scripts the page of an answer still has the last action in its address.
  for (const key of Array.from(params.keys())) if (key.startsWith("/")) params.delete(key);
  const search = params.toString();
  return `?${search ? `${search}&` : ""}/${action}`;
}
