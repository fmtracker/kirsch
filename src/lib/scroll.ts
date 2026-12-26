/**
 * Brings the current link of a row that scrolls sideways into view. The row must be positioned.
 * `links` is what the row shows, so that an attachment runs again when it changes.
 */
export function showCurrent(row: HTMLElement, links: readonly { current: boolean }[]) {
  const index = links.findIndex((link) => link.current);
  const link = row.children[index];
  if (!(link instanceof HTMLElement)) return;
  row.scrollLeft = link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
}
