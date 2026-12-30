<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import { picturesOf } from "#lib/eras.ts";
  import { chosenPicture, still } from "#lib/picture.ts";
  import type { Era } from "#lib/server/femme/schemas.ts";
  import { toast } from "#lib/toast.ts";
  import Button from "./Button.svelte";
  import Cropper from "./Cropper.svelte";

  /** The banner of an era, or the covers that stand in for it, and how to change it. */
  let { era }: { era: Era } = $props();

  let busy = $state(false);
  let image = $state.raw<ImageBitmap | null>(null);
  const open = $derived(page.data.site.features.pictures);

  async function choose(file: File) {
    const chosen = await chosenPicture(file, page.data.site.limits.picture_bytes);
    if ("problem" in chosen) toast(chosen.problem, "error");
    else if ("image" in chosen) image = chosen.image;
    else await send(file);
  }

  async function send(body: Blob | null) {
    busy = true;
    try {
      const response = await fetch(`/api/eras/${era.id}/banner`, {
        method: body ? "PUT" : "DELETE",
        body,
      });
      if (!response.ok) {
        const answer: { message?: string } | null = await response.json().catch(() => null);
        toast(answer?.message ?? "Something broke on our side", "error");
        return;
      }
      toast(`The banner is ${body ? "saved" : "removed"}`);
      await refreshAll();
    } catch {
      toast("Could not reach the site", "error");
    } finally {
      busy = false;
    }
  }
</script>

<div class="flex flex-col gap-3">
  <div
    class={["flex aspect-4/1 overflow-hidden rounded-lg bg-carbon", busy && "animate-pulse"]}
    aria-hidden="true"
  >
    {#each picturesOf(era) as src (src)}
      <img {@attach still()} {src} alt="" class="h-full min-w-0 flex-1 object-cover" />
    {/each}
  </div>
  <div class="flex flex-wrap gap-2">
    {#if open}
      <label
        class="inline-flex min-h-8 cursor-pointer items-center rounded-button bg-graphite px-3 text-small font-medium text-white shadow-hairline hover:bg-ash has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
      >
        {era.banner ? "Change banner" : "Add a banner"}
        <span class="sr-only">of {era.title}</span>
        <input
          type="file"
          accept="image/*"
          class="sr-only"
          disabled={busy}
          onchange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void choose(file);
          }}
        />
      </label>
    {/if}
    {#if era.banner}
      <Button small {busy} onclick={() => send(null)} aria-label="Remove the banner of {era.title}">
        Remove banner
      </Button>
    {/if}
  </div>
</div>

{#if image}
  <Cropper
    kind="banner"
    {image}
    onsave={(picture) => send(picture)}
    onclose={() => {
      // It is still on its way out.
      setTimeout(() => (image = null), 200);
    }}
  />
{/if}
