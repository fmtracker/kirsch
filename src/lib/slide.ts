import { prefersReducedMotion } from "svelte/motion";

/**
 * Makes the mark behind the current link of a row slide over from the link that was current before.
 * The attachment goes on the mark, which is a child of its link. The row must be positioned.
 */
export function slider() {
  let from: HTMLElement | null = null;
  return (mark: HTMLElement) => {
    const to = mark.parentElement;
    if (!to) return;
    // A link that is gone was of another row, such as the tabs of another profile.
    if (from?.isConnected && from !== to && !prefersReducedMotion.current) {
      const x = from.offsetLeft - to.offsetLeft;
      const y = from.offsetTop - to.offsetTop;
      mark.animate(
        [
          {
            transform: `translate(${x}px, ${y}px)`,
            width: `${from.offsetWidth}px`,
            height: `${from.offsetHeight}px`,
          },
          {
            transform: "none",
            width: `${to.offsetWidth}px`,
            height: `${to.offsetHeight}px`,
          },
        ],
        { duration: 280, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)" },
      );
    }
    from = to;
  };
}
