<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import Camera from "phosphor-svelte/lib/CameraIcon";
  import PhotoPlus from "phosphor-svelte/lib/ImageSquareIcon";
  import Trash from "phosphor-svelte/lib/TrashIcon";
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import { fileSize } from "#lib/format.ts";
  import { ownImage, type Person } from "#lib/people.ts";
  import {
    bannerShape,
    chosenPicture,
    type PictureKind,
    savePicture,
    still,
  } from "#lib/picture.ts";
  import type { Look } from "#lib/theme.ts";
  import Avatar from "./Avatar.svelte";
  import Cropper from "./Cropper.svelte";
  import ProfilePreview from "./ProfilePreview.svelte";

  /** The banner and the avatar as they stand on the profile, and what is behind it. Each is changed where it is. */
  type Props = {
    user: Person & {
      banner: string | null;
      banner_color: string | null;
      background: string | null;
    };
    /** For the preview of a new picture. */
    look: Look;
    /** Whether the background is blurred, for the form with the id `form`. */
    blur: boolean;
    form: string;
  };
  let { user, look, blur = $bindable(), form }: Props = $props();

  let busy = $state<PictureKind | null>(null);
  let chosen = $state.raw<{ kind: PictureKind; image: ImageBitmap | File } | null>(null);

  const open = $derived(page.data.site.features.pictures);
  const most = $derived(page.data.site.limits.picture_bytes);
  const shapes = { avatar: "", banner: bannerShape, background: "aspect-video" };
  const badge = "absolute grid size-8 place-items-center rounded-full shadow-raised";

  async function choose(kind: PictureKind, file: File) {
    const picture = await chosenPicture(file, most);
    if ("problem" in picture) toast(picture.problem, "error");
    else chosen = { kind, image: "image" in picture ? picture.image : picture.moving };
  }

  async function send(kind: PictureKind, body: Blob | null) {
    busy = kind;
    try {
      await savePicture(kind, body);
      toast(`Your ${kind} is ${body ? "saved" : "removed"}`);
      await refreshAll();
    } catch (cause) {
      toast(cause instanceof Error ? cause.message : "Something broke on our side", "error");
    } finally {
      busy = null;
    }
  }
</script>

{#snippet picture(kind: PictureKind)}
  {const current = $derived(user[kind])}
  <div
    class={[
      kind === "avatar" ? "absolute -bottom-12 left-3 sm:left-6" : "relative",
      busy === kind && "animate-pulse",
    ]}
  >
    <label
      class={[
        "group block has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
        open && "cursor-pointer",
        kind === "avatar" ? "rounded-full bg-obsidian p-1" : "rounded-xl",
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
          class={["w-full rounded-xl object-cover", shapes[kind]]}
        />
      {:else}
        <span
          class={[
            "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-fog bg-carbon text-small text-cloud group-hover:border-cloud group-hover:text-white",
            shapes[kind],
            kind === "banner" && "max-sm:pl-20",
          ]}
          aria-hidden="true"
        >
          {#if open}<PhotoPlus size={20} />Add a {kind}{:else}No {kind}{/if}
        </span>
      {/if}
      {#if open && (current || kind === "avatar")}
        <span
          class={[
            badge,
            "bg-graphite text-white group-hover:bg-ash",
            kind === "avatar" ? "right-0 bottom-0" : "right-2 bottom-2",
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
          kind === "avatar" ? "top-0 right-0" : "right-12 bottom-2",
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
  <div class="flex max-w-sm flex-col gap-2">
    <h3 class="text-small font-medium">Background</h3>
    {@render picture("background")}
    <p class="text-caption text-smoke">
      It fills the window behind your whole profile. The middle is darkened, so that everything can
      be read, and it shows best at the sides of a wide screen.
    </p>
    {#if user.background}
      <label class="flex items-center gap-3 text-white">
        <input type="checkbox" role="switch" name="background_blur" {form} bind:checked={blur} />
        Blur it behind the text
      </label>
    {/if}
  </div>
  {#if open}
    <p class="text-caption text-smoke">
      An animated GIF, WebP or PNG of up to {fileSize(most)} keeps moving. It is not cropped, so its
      middle shows.
    </p>
  {/if}
  <p class="text-caption text-smoke">
    {open
      ? "Click a picture to change it. Before the new one is saved you can crop it, and see it on your profile."
      : "New pictures are turned off for now. You can still remove yours."}
  </p>
</section>

{#if chosen}
  {const { kind, image } = $derived(chosen)}
  {#key chosen}
    <Cropper
      {kind}
      {image}
      onsave={(picture) => send(kind, picture)}
      onclose={() => {
        // It is still on its way out, and another one may be there by then.
        const gone = chosen;
        setTimeout(() => {
          if (chosen === gone) chosen = null;
        }, 200);
      }}
    >
      {#snippet preview(picture, color)}
        <ProfilePreview {user} {look} {blur} {kind} {picture} {color} />
      {/snippet}
    </Cropper>
  {/key}
{/if}
