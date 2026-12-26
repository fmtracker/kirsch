let box: HTMLElement | undefined;

function hide() {
  box?.hidePopover();
}

function show(element: Element, text: string) {
  if (!box) {
    box = document.createElement("div");
    box.className = "tip";
    box.setAttribute("role", "tooltip");
    document.body.append(box);
    document.addEventListener("scroll", hide, { capture: true, passive: true });
  }
  box.textContent = text;
  // Shown anew each time, so that it lies above a dialog that opened since.
  box.popover = "manual";
  hide();
  box.showPopover();
  const around = element.getBoundingClientRect();
  const { width, height } = box.getBoundingClientRect();
  const left = around.x + around.width / 2 - width / 2;
  const above = around.y - height - 6;
  box.style.left = `${Math.max(8, Math.min(document.documentElement.clientWidth - width - 8, left))}px`;
  box.style.top = `${above < 8 ? around.bottom + 6 : above}px`;
}

/**
 * A line of text over an element while the mouse is on it, in place of the browser's `title`. It
 * only repeats or adds detail: fingers and screen readers do not get it.
 */
export const tip = (text: string) => (element: Element) => {
  let shown = false;
  const enter = (event: Event) => {
    if (event instanceof PointerEvent && event.pointerType === "touch") return;
    shown = true;
    show(element, text);
  };
  const leave = () => {
    if (shown) hide();
    shown = false;
  };
  element.addEventListener("pointerenter", enter);
  element.addEventListener("pointerleave", leave);
  return () => {
    leave();
    element.removeEventListener("pointerenter", enter);
    element.removeEventListener("pointerleave", leave);
  };
};
