let box: HTMLElement | undefined;
/** Takes the tip away from whatever shows it. There is one at a time. */
let hide = () => {};

function show(text: string) {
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
  // Shown anew each time, so that it lies above a dialog that opened since.
  box.hidePopover();
  box.showPopover();
}

function place({ clientX, clientY }: PointerEvent) {
  if (!box) return;
  // Not its box on screen, which is smaller while it comes in.
  const { offsetWidth: width, offsetHeight: height } = box;
  const right = document.documentElement.clientWidth - width - 8;
  // Under the pointer where the sticky header would be behind it.
  const top = clientY - height - 12;
  box.style.left = `${Math.max(8, Math.min(right, clientX - width / 2))}px`;
  box.style.top = `${top < 68 ? clientY + 20 : top}px`;
  box.style.transformOrigin = top < 68 ? "top" : "bottom";
}

/**
 * A line of text at the pointer while it is on an element, in place of the browser's `title`.
 * Screen readers do not get it, so it only repeats or adds detail. `touch` shows it for a tap too,
 * for what does nothing else when tapped.
 */
export const tip =
  (text: string, { touch = false } = {}) =>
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

    on("pointerenter", (event) => {
      // A tap enters before it presses, and the press would hide the tip again.
      if (event.pointerType === "touch") return;
      hide = gone;
      shown = true;
      show(text);
      place(event);
    });
    on("pointermove", (event) => {
      if (shown && event.pointerType !== "touch") place(event);
    });
    on("pointerleave", (event) => {
      if (shown && event.pointerType !== "touch") gone();
    });
    if (touch) {
      on("pointerup", (event) => {
        if (event.pointerType !== "touch") return;
        hide = gone;
        shown = true;
        show(text);
        place(event);
      });
    }
    return () => {
      if (shown) gone();
      listeners.abort();
    };
  };
