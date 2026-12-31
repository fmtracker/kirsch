/**
 * Keeps the first animations of a chart for when it is scrolled into view. Without this script they
 * run as soon as the page is there, so a chart never stays empty.
 */
export function playWhenSeen(chart: Element) {
  let held: Animation[] | null = null;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.at(-1)!.isIntersecting) {
        for (const animation of held ?? []) animation.currentTime = 0;
        observer.disconnect();
      } else if (!held) {
        // They may have ended before this script came, and an ended one cannot be found any more.
        chart.toggleAttribute("data-rewind", true);
        chart.getAnimations({ subtree: true });
        chart.toggleAttribute("data-rewind", false);
        held = chart.getAnimations({ subtree: true });
        // Far before their start and not paused: while a mark of a drawing is paused, Chrome runs
        // every other animation of the page in its script thread, frame by frame.
        for (const animation of held) animation.currentTime = -1e9;
      }
    },
    // Not at its first pixel, or it would be over before anyone sees the rest.
    { rootMargin: "0px 0px -15% 0px" },
  );
  observer.observe(chart);
  return () => observer.disconnect();
}
