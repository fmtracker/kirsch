let box: HTMLElement | undefined;
/** Takes the tip away from whatever shows it. There is one at a time. */
let hide = () => {};

function show(text: string, picture?: string) {
  if (!box) {
    box = document.createElement("div");
    box.className = "tip";
    box.setAttribute("role", "tooltip");
    box.popover = "manual";
    document.body.append(box);
    document.addEventListener("scroll", () => hide(), { capture: true, passive: true });
    // A finger never leaves, so the next touch takes the tip of the last one away.
    document.addEventListener("pointerdown", () => hide(), { capture: true, passive: true });
  }
  box.textContent = text;
  if (picture) {
    const image = new Image();
    image.src = picture;
    box.prepend(image);
  }
  // Shown anew each time, so that it lies above a dialog that opened since.
  box.hidePopover();
  box.showPopover();
}

/** Puts the tip above a point, or below the other one where the sticky header would be behind it. */
function place(x: number, above: number, below: number) {
  if (!box) return;
  // Not its box on screen, which is smaller while it comes in.
  const { offsetWidth: width, offsetHeight: height } = box;
  const right = document.documentElement.clientWidth - width - 8;
  const left = Math.max(8, Math.min(right, x - width / 2));
  const under = above - height < 68;
  // The arrow stays off the round corners.
  const arrow = Math.max(14, Math.min(width - 14, x - left));
  box.style.left = `${left}px`;
  box.style.top = `${under ? below : above - height}px`;
  box.style.setProperty("--arrow", `${arrow}px`);
  box.toggleAttribute("data-under", under);
  box.style.transformOrigin = `${arrow}px ${under ? "0%" : "100%"}`;
}

/**
 * A line of text at the pointer while it is on an element, in place of the browser's `title`.
 * Screen readers do not get it, so it only repeats or adds detail. `touch` shows it for a tap too,
 * for what does nothing else when tapped. `anchored` points at the element and not at the pointer,
 * for small ones. `picture` is the address of one to stand before the text.
 */
export const tip =
  (
    text: string,
    {
      touch = false,
      anchored = false,
      picture,
    }: { touch?: boolean; anchored?: boolean; picture?: string } = {},
  ) =>
  (element: Element) => {
    let shown = false;
    const gone = () => {
      shown = false;
      box?.hidePopover();
    };
    const listeners = new AbortController();
    const on = (name: string, listener: (event: PointerEvent) => void) =>
      element.addEventListener(
        name,
        (event) => {
          if (event instanceof PointerEvent) listener(event);
        },
        { signal: listeners.signal },
      );
    const follow = ({ clientX, clientY }: PointerEvent) => {
      if (!anchored) return place(clientX, clientY - 12, clientY + 20);
      const { left, width, top, bottom } = element.getBoundingClientRect();
      place(left + width / 2, top - 10, bottom + 10);
    };

    on("pointerenter", (event) => {
      // A tap enters before it presses, and the press would hide the tip again.
      if (event.pointerType === "touch") return;
      hide = gone;
      shown = true;
      show(text, picture);
      follow(event);
    });
    on("pointermove", (event) => {
      if (shown && event.pointerType !== "touch") follow(event);
    });
    on("pointerleave", (event) => {
      if (shown && event.pointerType !== "touch") gone();
    });
    if (touch) {
      on("pointerup", (event) => {
        if (event.pointerType !== "touch") return;
        hide = gone;
        shown = true;
        show(text, picture);
        follow(event);
      });
    }
    return () => {
      if (shown) gone();
      listeners.abort();
    };
  };

/** Keeps the arrow of an open popup at the button it belongs to, on whichever side of it the popup is. */
export const pointAt = (button: () => Element | null) => (popup: HTMLElement) => {
  const point = () => {
    const from = button()?.getBoundingClientRect();
    if (!from || !popup.matches(":popover-open")) return;
    const { x, y, width } = popup.getBoundingClientRect();
    // It may still be small while it comes in, around this point of it.
    const origin = parseFloat(getComputedStyle(popup).transformOrigin);
    const left = x - origin * (1 - width / popup.offsetWidth);
    const arrow = Math.max(18, Math.min(popup.offsetWidth - 18, from.x + from.width / 2 - left));
    popup.style.setProperty("--arrow", `${arrow}px`);
    popup.toggleAttribute("data-under", y > from.y);
  };
  const size = new ResizeObserver(point);
  size.observe(popup);
  const listeners = new AbortController();
  const options = { capture: true, passive: true, signal: listeners.signal };
  window.addEventListener("scroll", point, options);
  window.addEventListener("resize", point, options);
  return () => {
    size.disconnect();
    listeners.abort();
  };
};
