<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import { page } from "$app/state";
  import { type Snippet, untrack } from "svelte";
  import {
    canReadPixels,
    colorIn,
    colorOf,
    cropAround,
    fit,
    type PictureKind,
    pictures,
    still,
  } from "#lib/picture.ts";
  import Button from "./Button.svelte";

  /** Shows from the start. `onclose` takes it away again, whether or not `onsave` was called. */
  type Props = {
    kind: PictureKind;
    /** A file is one that moves. It is not cropped, as that would stop it. */
    image: ImageBitmap | File;
    /**
     * Shows the picture where it will be. It gets the picture, which fills a box of its shape, and for a banner the
     * colour that stands out in it.
     */
    preview?: Snippet<[picture: Snippet, color: string | null]>;
    onsave: (picture: Blob) => void;
    onclose: () => void;
  };
  let { kind, image, preview, onsave, onclose }: Props = $props();

  const id = $props.id();
  let dialog: HTMLDialogElement;
  let zoom = $state(1);
  let middle = $state.raw(
    untrack(() =>
      image instanceof File ? { x: 0, y: 0 } : { x: image.width / 2, y: image.height / 2 },
    ),
  );

  const crop = $derived(
    image instanceof File
      ? { x: 0, y: 0, width: 1, height: 1 }
      : cropAround(image, kind, zoom, middle),
  );

  let color = $state<string | null>(null);
  $effect(() => {
    if (kind !== "banner" || !preview) return;
    const part = crop;
    let current = true;
    const found = (now: string) => {
      if (current) color = now;
    };
    // Not for every step of a picture that is being dragged.
    const timer = setTimeout(
      () => {
        if (image instanceof File) colorOf(image).then(found, () => {});
        else if (canReadPixels()) found(colorIn(image, part));
      },
      untrack(() => color) ? 120 : 0,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  });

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
    if (image instanceof File) {
      onsave(image);
      dialog.close();
      return;
    }
    if (!canReadPixels()) {
      toast(
        "Your browser keeps this site from reading pictures, to protect you from trackers. Allow it with the picture icon in the address bar, then save again.",
        "error",
      );
      return;
    }
    const { picture_bytes } = page.data.site.limits;
    const picture = await fit(image, kind, crop, picture_bytes).catch(() => null);
    if (!picture) {
      toast("Your browser could not crop this picture", "error");
      return;
    }
    onsave(picture);
    dialog.close();
  }

  /** Phones cannot draw a photo of their own camera in full size. */
  const draw = (image: ImageBitmap) => (canvas: HTMLCanvasElement) => {
    const scale = Math.min(1, 2048 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, image.width * scale);
    canvas.height = Math.max(1, image.height * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  };

  const load = (file: File) => (picture: HTMLImageElement) => {
    const address = URL.createObjectURL(file);
    picture.src = address;
    return () => URL.revokeObjectURL(address);
  };
</script>

{#snippet drawn()}
  {#if image instanceof File}
    <img {@attach still()} {@attach load(image)} alt="" class="size-full object-cover" />
  {:else}
    <canvas
      {@attach draw(image)}
      class="pointer-events-none absolute max-w-none"
      style:width="{(image.width / crop.width) * 100}%"
      style:left="{(-crop.x / crop.width) * 100}%"
      style:top="{(-crop.y / crop.height) * 100}%"
    ></canvas>
  {/if}
{/snippet}

<dialog
  bind:this={dialog}
  {@attach (element) => element.showModal()}
  {onclose}
  aria-labelledby="{id}-title"
  class={[
    "rounded-xl bg-obsidian p-6 shadow-raised",
    preview && !(image instanceof File)
      ? "w-[min(40rem,calc(100vw-2rem))] lg:w-[64rem]"
      : "w-[min(40rem,calc(100vw-2rem))]",
  ]}
>
  <div class="flex flex-col gap-4">
    <h2 id="{id}-title">{image instanceof File ? `Your new ${kind}` : `Crop your ${kind}`}</h2>
    <div class={["grid gap-6", preview && !(image instanceof File) && "lg:grid-cols-2"]}>
      {#if !(image instanceof File)}
        <div class="flex min-w-0 flex-col gap-4">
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
            {@render drawn()}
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
        </div>
      {/if}
      {@render preview?.(drawn, color)}
    </div>
    <div class="flex justify-end gap-2">
      <Button variant="ghost" onclick={() => dialog.close()}>Cancel</Button>
      <Button variant="primary" onclick={save}>Save {kind}</Button>
    </div>
  </div>
</dialog>
