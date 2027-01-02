/**
 * For text that someone wrote: a click on the link that stands for an embedded page puts the page
 * there. It runs its scripts in a sandbox without our origin, so it has no session, cannot send
 * forms, open windows or leave this page.
 */
export function embeds(element: HTMLElement) {
  function load(event: MouseEvent) {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-embed]");
    // With a key held the link opens as any link does.
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.referrerPolicy = "no-referrer";
    frame.title = link.title;
    frame.style.aspectRatio = link.dataset.embed!;
    frame.src = link.href;
    link.replaceWith(frame);
    frame.focus();
  }
  element.addEventListener("click", load);
  return () => element.removeEventListener("click", load);
}
