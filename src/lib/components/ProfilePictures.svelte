<script lang="ts">
  import Camera from "@tabler/icons-svelte-runes/icons/camera";
  import PhotoPlus from "@tabler/icons-svelte-runes/icons/photo-plus";
  import Trash from "@tabler/icons-svelte-runes/icons/trash";
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import { fileSize } from "#lib/format.ts";
  import { ownImage, type Person } from "#lib/people.ts";
  import { colorOf, isAnimated, type PictureKind, still } from "#lib/picture.ts";
  import Avatar from "./Avatar.svelte";
  import Cropper from "./Cropper.svelte";

  /** The banner and the avatar as they stand on the profile. Each is changed where it is. */
  let { user }: { user: Person & { banner: string | null } } = $props();

  let message = $state("");
  let failed = $state(false);
  let busy = $state<PictureKind | null>(null);
  let chosen = $state.raw<{ kind: PictureKind; image: ImageBitmap } | null>(null);

  const open = $derived(page.data.site.features.pictures);
  const most = $derived(page.data.site.limits.picture_bytes);
  const badge = "absolute grid size-8 place-items-center rounded-full shadow-raised";

  async function choose(kind: PictureKind, file: File) {
    const image = await createImageBitmap(file).catch(() => null);
    failed = !image;
    message = image ? "" : "This is not an image your browser can read";
    if (!image) return;
    if (!isAnimated(new Uint8Array(await file.arrayBuffer()))) {
      chosen = { kind, image };
      return;
    }
    image.close();
    if (file.size > most) {
      failed = true;
      message = `An animated picture is at most ${fileSize(most)}, and this one is ${fileSize(file.size)}`;
      return;
    }
    await send(kind, file);
  }

  async function send(kind: PictureKind, body: Blob | null) {
    busy = kind;
    message = "";
    failed = true;
    try {
      // Without its colour a banner still works, and the profile keeps the site's own.
      const color = body && kind === "banner" ? await colorOf(body).catch(() => null) : null;
      const query = color ? `?${new URLSearchParams({ color })}` : "";
      const response = await fetch(`/api/me/${kind}${query}`, {
        method: body ? "PUT" : "DELETE",
        body,
      });
      if (!response.ok) {
        const answer: { message?: string } | null = await response.json().catch(() => null);
        message = answer?.message ?? "Something broke on our side";
        return;
      }
      failed = false;
      message = `Your ${kind} is ${body ? "saved" : "removed"}`;
      await refreshAll();
    } catch {
      message = "Could not reach the site";
    } finally {
      busy = null;
    }
  }
</script>

{#snippet picture(kind: PictureKind)}
  {const current = $derived(user[kind])}
  <div
    class={[
      kind === "banner" ? "relative" : "absolute -bottom-12 left-3 sm:left-6",
      busy === kind && "animate-pulse",
    ]}
  >
    <label
      class={[
        "group block has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
        open && "cursor-pointer",
        kind === "banner" ? "rounded-xl" : "rounded-full bg-obsidian p-1",
      ]}
    >
      <span class="sr-only">{current ? "Change" : "Choose"} {kind}</span>
      {#if kind === "avatar"}
        <Avatar person={user} size={96} class="align-top" />
      {:else if current}
        <img
          {@attach still()}
          src={ownImage(current)}
          alt=""
          class="aspect-4/1 w-full rounded-xl object-cover"
        />
      {:else}
        <span
          class="flex aspect-4/1 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-fog bg-carbon text-small text-cloud group-hover:border-cloud group-hover:text-white max-sm:pl-20"
          aria-hidden="true"
        >
          {#if open}<PhotoPlus size={20} />Add a banner{:else}No banner{/if}
        </span>
      {/if}
      {#if open && (current || kind === "avatar")}
        <span
          class={[
            badge,
            "bg-graphite text-white group-hover:bg-ash",
            kind === "banner" ? "right-2 bottom-2" : "right-0 bottom-0",
          ]}
          aria-hidden="true"
        >
          <Camera size={16} />
        </span>
      {/if}
      <input
        type="file"
        accept="image/*"
        class="sr-only"
        disabled={busy !== null || !open}
        onchange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void choose(kind, file);
        }}
      />
    </label>
    {#if current}
      <button
        type="button"
        aria-label="Remove {kind}"
        class={[
          badge,
          "bg-graphite text-fault hover:bg-ash",
          kind === "banner" ? "right-12 bottom-2" : "top-0 right-0",
        ]}
        disabled={busy !== null}
        onclick={() => send(kind, null)}
      >
        <Trash size={16} aria-hidden="true" />
      </button>
    {/if}
  </div>
{/snippet}

<section class="card flex flex-col gap-4">
  <h2>Pictures</h2>
  <div class="relative mb-12">
    {@render picture("banner")}
    {@render picture("avatar")}
  </div>
  {#if open}
    <p class="text-caption text-smoke">
      An animated GIF, WebP or PNG of up to {fileSize(most)} keeps moving. It is not cropped, so its
      middle shows.
    </p>
  {/if}
  <p role="status" class={["text-caption", failed && message ? "text-fault" : "text-smoke"]}>
    {message ||
      (open
        ? "Click a picture to change it. You can crop the new one before it is saved."
        : "New pictures are turned off for now. You can still remove yours.")}
  </p>
</section>

{#if chosen}
  {const { kind, image } = $derived(chosen)}
  <Cropper
    {kind}
    {image}
    onsave={(picture) => send(kind, picture)}
    onclose={() => {
      // It is still on its way out.
      setTimeout(() => (chosen = null), 200);
    }}
  />
{/if}
