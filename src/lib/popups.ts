import { prefersReducedMotion } from "svelte/motion";

/** Takes a popup that is on its way out away at once. */
const leaving = new Map<HTMLElement, () => void>();

const small = (box: HTMLElement) => (box instanceof HTMLDialogElement ? 0.95 : 0.9);

function enter(box: HTMLElement) {
  const gone = leaving.get(box);
  // It is still there, such as the tip that goes from one bar of a chart to the next.
  if (gone) return gone();
  box.animate(
    { opacity: [0, 1], scale: [small(box), 1] },
    { duration: 220, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
  );
  const button = box.id && document.querySelector(`[popovertarget="${box.id}"]`);
  if (!button) return;
  // Out of the arrow or the dots of its button, on whichever side of it there was room. It has its
  // place in the next frame, where it is still small around its middle.
  box.style.transformOrigin = "";
  requestAnimationFrame(() => {
    const from = ([...button.querySelectorAll("svg")].at(-1) ?? button).getBoundingClientRect();
    const to = box.getBoundingClientRect();
    const left = to.x + to.width / 2 - box.offsetWidth / 2;
    const x = Math.max(0, Math.min(box.offsetWidth, from.x + from.width / 2 - left));
    box.style.transformOrigin = `${x}px ${from.y < to.y ? "0%" : "100%"}`;
  });
}

function leave(box: HTMLElement) {
  // Closed early, it is still small on screen. Its text needs the place of its full size.
  const seen = box.getBoundingClientRect();
  const style = getComputedStyle(box);
  const scale = seen.width / parseFloat(style.width);
  const [left = 0, top = 0] = style.transformOrigin.split(" ").map(parseFloat);
  const place = {
    x: seen.x - left * (1 - scale),
    y: seen.y - top * (1 - scale),
    // Rounded down by a hair, the last word would go to a line of its own.
    width: Math.ceil(seen.width / scale),
    height: seen.height / scale,
  };
  const { opacity } = style;
  for (const [name, length] of Object.entries(place))
    box.style.setProperty(`--leaving-${name}`, `${length}px`);
  box.toggleAttribute("data-leaving", true);
  const out = box.animate(
    { opacity: [opacity, "0"], scale: [scale, small(box)] },
    { duration: 160, easing: "ease-in", fill: "forwards" },
  );
  // Only a picture of itself from here on, but not before the focus went back to where it was.
  const frame = requestAnimationFrame(() => (box.inert = true));
  const gone = () => {
    cancelAnimationFrame(frame);
    box.inert = false;
    out.cancel();
    box.toggleAttribute("data-leaving", false);
    leaving.delete(box);
  };
  out.onfinish = gone;
  leaving.set(box, gone);
}

/**
 * Animates every popover and dialog of the site in and out, but those with `data-still`. Firefox
 * cannot delay that a closed one disappears, so `data-leaving` keeps it where it was for a moment.
 */
export function animatePopups() {
  const toggled = (event: ToggleEvent) => {
    const box = event.target;
    if (!(box instanceof HTMLElement) || "still" in box.dataset || prefersReducedMotion.current)
      return;
    if (event.newState === "open") enter(box);
    else leave(box);
  };
  document.addEventListener("beforetoggle", toggled, { capture: true });
  return () => document.removeEventListener("beforetoggle", toggled, { capture: true });
}
