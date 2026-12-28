<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import Button from "./Button.svelte";

  let { track, has }: { track: number; has: boolean } = $props();

  const id = $props.id();
  const open = $derived(page.data.site.features.pictures);
  let file = $state<File | null>(null);
  let preview = $state<string | null>(null);
  let message = $state("");
  let failed = $state(false);
  let busy = $state(false);

  function choose(event: Event & { currentTarget: HTMLInputElement }) {
    if (preview) URL.revokeObjectURL(preview);
    file = event.currentTarget.files?.[0] ?? null;
    preview = file ? URL.createObjectURL(file) : null;
    message = "";
  }

  async function send(method: "PUT" | "DELETE") {
    failed = false;
    if (method === "PUT" && file && file.size > 1024 * 1024) {
      failed = true;
      message = "A cover is at most 1 MB";
      return;
    }
    busy = true;
    const response = await fetch(`/api/covers/${track}`, {
      method,
      body: method === "PUT" ? file : null,
    }).catch(() => null);
    busy = false;
    if (!response?.ok) {
      const answer: { message?: string } | null = await response?.json().catch(() => null);
      failed = true;
      message = answer?.message ?? "Could not reach the site";
      return;
    }
    message = method === "PUT" ? "Your cover is set" : "Your cover is removed";
    if (preview) URL.revokeObjectURL(preview);
    preview = null;
    file = null;
    await refreshAll();
  }
</script>

<section class="card flex flex-col gap-3">
  <h2 id="{id}-title">Set your own cover</h2>
  <p class="text-small text-cloud">
    {#if open}
      A JPEG, PNG or WebP image of at most 1 MB. Only your plays show it.
    {:else}
      New covers are turned off for now.
    {/if}
  </p>
  <div class="flex flex-wrap items-center gap-3">
    {#if open}
      <label
        class="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-graphite px-6 py-2 text-small font-medium text-white shadow-hairline hover:bg-ash has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
      >
        {preview ? "Choose another image" : "Choose an image"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onchange={choose}
          class="sr-only"
        />
      </label>
    {/if}
    {#if preview}
      <img
        src={preview}
        alt="Preview of the chosen cover"
        class="size-16 rounded-xl object-cover"
      />
      <Button {busy} onclick={() => send("PUT")}>Use this cover</Button>
    {/if}
    {#if has}
      <Button variant="ghost" {busy} onclick={() => send("DELETE")}>Remove your cover</Button>
    {/if}
  </div>
  <p role="status" class={["text-small", failed ? "text-fault" : "text-silver"]}>{message}</p>
</section>
