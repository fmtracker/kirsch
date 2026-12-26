<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { ownImage, type Person } from "#lib/people.ts";
  import { colorOf, fit, type PictureKind } from "#lib/picture.ts";
  import Avatar from "./Avatar.svelte";
  import Button from "./Button.svelte";

  type Props = {
    kind: PictureKind;
    label: string;
    hint: string;
    user: Person;
    current: string | null;
  };
  let { kind, label, hint, user, current }: Props = $props();

  let message = $state("");
  let failed = $state(false);
  let busy = $state(false);

  async function send(file: File | null) {
    busy = true;
    message = "";
    failed = true;
    try {
      const body = file && (await fit(file, kind).catch(() => null));
      if (file && !body) {
        message = "This is not an image your browser can read";
        return;
      }
      // Without its colour a banner still works, and the profile keeps the site's own.
      const color = body && kind === "banner" ? await colorOf(body).catch(() => null) : null;
      const query = color ? `?${new URLSearchParams({ color })}` : "";
      const response = await fetch(`/api/me/${kind}${query}`, {
        method: file ? "PUT" : "DELETE",
        body,
      });
      if (!response.ok) {
        const answer: { message?: string } | null = await response.json().catch(() => null);
        message = answer?.message ?? "Something broke on our side";
        return;
      }
      failed = false;
      message = file ? "Saved" : "Removed";
      await refreshAll();
    } catch {
      message = "Could not reach fmtracker";
    } finally {
      busy = false;
    }
  }
</script>

<div class="flex flex-col gap-3">
  <h3 class="text-small font-medium">{label}</h3>
  {#if kind === "avatar"}
    <Avatar person={user} size={96} />
  {:else if current}
    <img src={ownImage(current)} alt="" class="aspect-4/1 w-full rounded-xl object-cover" />
  {/if}
  <div class="flex flex-wrap items-center gap-3">
    <label
      class="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-graphite px-6 py-2 text-small font-medium text-white shadow-hairline hover:bg-ash has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
    >
      {current ? "Change" : "Choose"} {label.toLowerCase()}
      <input
        type="file"
        accept="image/*"
        class="sr-only"
        disabled={busy}
        onchange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void send(file);
        }}
      />
    </label>
    {#if current}
      <Button variant="ghost" {busy} onclick={() => send(null)}>
        Remove {label.toLowerCase()}
      </Button>
    {/if}
  </div>
  <p role="status" class={["text-caption", failed && message ? "text-fault" : "text-smoke"]}>
    {message || hint}
  </p>
</div>
