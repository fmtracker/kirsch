let box: HTMLElement | undefined;

/**
 * Puts the messages in front of everything. An open dialog makes what is outside of it inert, for
 * screen readers too, so they go into the dialog and come out as it closes.
 */
function place() {
  if (!box) return;
  const dialog = [...document.querySelectorAll<HTMLDialogElement>("dialog:modal")].at(-1);
  const home = dialog ?? document.body;
  if (box.parentElement !== home) {
    home.append(box);
    dialog?.addEventListener("close", place, { once: true });
  }
  box.hidePopover();
  if (box.childElementCount > 0) box.showPopover();
}

/** Says something for a while, longer for more text, and not less than while someone points at it. */
export function toast(text: string, tone: "info" | "error" = "info") {
  if (!box) {
    box = document.createElement("div");
    box.className = "toasts";
    box.popover = "manual";
  }
  for (const shown of box.children) if (shown.textContent === text) shown.remove();
  if (box.childElementCount > 3) box.firstElementChild?.remove();

  const item = document.createElement("div");
  item.className = "toast";
  item.dataset.tone = tone;
  item.setAttribute("role", tone === "error" ? "alert" : "status");
  const words = document.createElement("p");
  const close = document.createElement("button");
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss");
  item.append(words, close);
  box.append(item);
  place();
  // After it is there, as screen readers tell what changes.
  words.textContent = text;

  let timer: ReturnType<typeof setTimeout>;
  const gone = () => {
    clearTimeout(timer);
    item.remove();
    if (box?.childElementCount === 0) box.hidePopover();
  };
  const wait = () => {
    clearTimeout(timer);
    timer = setTimeout(gone, (tone === "error" ? 6000 : 3000) + text.length * 60);
  };
  const hold = () => clearTimeout(timer);
  item.addEventListener("pointerenter", hold);
  item.addEventListener("pointerleave", wait);
  item.addEventListener("focusin", hold);
  item.addEventListener("focusout", wait);
  close.addEventListener("click", gone);
  wait();
}
