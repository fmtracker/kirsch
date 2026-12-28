<script lang="ts">
  import { page } from "$app/state";
  import { untrack } from "svelte";
  import { canReadPixels, cropAround, fit, type PictureKind, pictures } from "#lib/picture.ts";
  import Button from "./Button.svelte";

  /** Shows from the start. `onclose` takes it away again, whether or not `onsave` was called. */
  type Props = {
    kind: PictureKind;
    image: ImageBitmap;
    onsave: (picture: Blob) => void;
    onclose: () => void;
  };
  let { kind, image, onsave, onclose }: Props = $props();

  const id = $props.id();
  let dialog: HTMLDialogElement;
  let zoom = $state(1);
  let middle = $state.raw(untrack(() => ({ x: image.width / 2, y: image.height / 2 })));
  let problem = $state("");

  const crop = $derived(cropAround(image, kind, zoom, middle));

  /** By parts of the frame, which the picture follows. */
  function move(right: number, down: number) {
    const { x, y, width, height } = crop;
    middle = { x: x + width / 2 - right * width, y: y + height / 2 - down * height };
  }

  let held: PointerEvent | null = null;

  function onpointermove(event: PointerEvent & { currentTarget: HTMLElement }) {
    if (held?.pointerId !== event.pointerId) return;
    const { clientWidth, clientHeight } = event.currentTarget;
    move(
      (event.clientX - held.clientX) / clientWidth,
      (event.clientY - held.clientY) / clientHeight,
    );
    held = event;
  }

  function onkeydown(event: KeyboardEvent) {
    const step = {
      ArrowLeft: [-0.05, 0],
      ArrowRight: [0.05, 0],
      ArrowUp: [0, -0.05],
      ArrowDown: [0, 0.05],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    move(step[0]!, step[1]!);
  }

  async function save() {
    if (!canReadPixels()) {
      problem =
        "Your browser keeps this site from reading pictures, to protect you from trackers. Allow it with the picture icon in the address bar, then save again.";
      return;
    }
    const { picture_bytes } = page.data.site.limits;
    const picture = await fit(image, kind, crop, picture_bytes).catch(() => null);
    if (!picture) {
      problem = "Your browser could not crop this picture";
      return;
    }
    onsave(picture);
    dialog.close();
  }

  /** Phones cannot draw a photo of their own camera in full size. */
  function draw(canvas: HTMLCanvasElement) {
    const scale = Math.min(1, 2048 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, image.width * scale);
    canvas.height = Math.max(1, image.height * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
</script>

<dialog
  bind:this={dialog}
  {@attach (element) => element.showModal()}
  {onclose}
  aria-labelledby="{id}-title"
  class="w-[min(40rem,calc(100vw-2rem))] rounded-xl bg-obsidian p-6 shadow-raised"
>
  <div class="flex flex-col gap-4">
    <h2 id="{id}-title">Crop your {kind}</h2>
    <button
      type="button"
      aria-label="Position. Drag the picture, or move it with the arrow keys"
      class={[
        "relative block w-full cursor-grab touch-none overflow-hidden bg-void active:cursor-grabbing",
        kind === "avatar" ? "mx-auto max-w-72 rounded-full" : "rounded-xl",
      ]}
      style:aspect-ratio="{pictures[kind].width} / {pictures[kind].height}"
      onpointerdown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        held = event;
      }}
      {onpointermove}
      onlostpointercapture={() => (held = null)}
      {onkeydown}
    >
      <canvas
        {@attach draw}
        class="pointer-events-none absolute max-w-none"
        style:width="{(image.width / crop.width) * 100}%"
        style:left="{(-crop.x / crop.width) * 100}%"
        style:top="{(-crop.y / crop.height) * 100}%"
      ></canvas>
    </button>
    <label class="flex flex-col gap-2 text-small text-cloud">
      Zoom
      <input
        type="range"
        class="slider"
        min="1"
        max="4"
        step="0.01"
        bind:value={zoom}
        style:--track="var(--color-graphite)"
      />
    </label>
    <p class="text-caption text-smoke">Drag the picture to move it.</p>
    {#if problem}
      <p class="text-small text-fault" role="alert">{problem}</p>
    {/if}
    <div class="flex justify-end gap-2">
      <Button variant="ghost" onclick={() => dialog.close()}>Cancel</Button>
      <Button variant="primary" onclick={save}>Save {kind}</Button>
    </div>
  </div>
</dialog>
