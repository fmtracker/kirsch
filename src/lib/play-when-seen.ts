/**
 * Keeps the first animations of a chart for when it is scrolled into view. Without this script they
 * run as soon as the page is there, so a chart never stays empty.
 */
export function playWhenSeen(chart: Element) {
  let held: Animation[] | null = null;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.at(-1)!.isIntersecting) {
        for (const animation of held ?? []) animation.play();
        observer.disconnect();
      } else if (!held) {
        // They may have ended before this script came, and an ended one cannot be found any more.
        chart.toggleAttribute("data-rewind", true);
        chart.getAnimations({ subtree: true });
        chart.toggleAttribute("data-rewind", false);
        held = chart.getAnimations({ subtree: true });
        for (const animation of held) {
          animation.pause();
          animation.currentTime = 0;
        }
      }
    },
    // Not at its first pixel, or it would be over before anyone sees the rest.
    { rootMargin: "0px 0px -15% 0px" },
  );
  observer.observe(chart);
  return () => observer.disconnect();
}
