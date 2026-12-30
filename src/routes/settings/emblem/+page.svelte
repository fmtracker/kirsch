<script lang="ts">
  import Check from "phosphor-svelte/lib/CheckCircleIcon";
  import { enhance } from "$app/forms";
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import { badges, mostShown } from "#lib/badges.ts";
  import Button from "#lib/components/Button.svelte";
  import Confirm from "#lib/components/Confirm.svelte";
  import Head from "#lib/components/Head.svelte";
  import { asImage, paint } from "#lib/emblem.ts";
  import { type PictureKind, savePicture } from "#lib/picture.ts";
  import { toast } from "#lib/toast.ts";

  let { data } = $props();

  let replacing = $state<PictureKind>("avatar");
  let replace = $state<Confirm>();
  let busy = $state<PictureKind | null>(null);

  const earned = $derived(new Map(data.badges.map((badge) => [badge.kind, badge])));
  const kinds = Object.keys(badges) as (keyof typeof badges)[];
  const missing = $derived(kinds.filter((kind) => !badges[kind].given && !earned.has(kind)));
  let shown = $derived(data.badges.filter((badge) => badge.shown).map((badge) => badge.kind));

  async function use(kind: PictureKind) {
    const svg = kind === "avatar" ? data.emblem.square : data.emblem.wide;
    if (!svg) return;
    busy = kind;
    try {
      await savePicture(kind, await paint(svg));
      toast(`Your emblem is your ${kind}`);
      await refreshAll();
    } finally {
      busy = null;
    }
  }

  function ask(kind: PictureKind) {
    replacing = kind;
    if (data[kind]) replace?.open();
    else
      use(kind).catch((cause: unknown) =>
        toast(cause instanceof Error ? cause.message : "Something broke on our side", "error"),
      );
  }
</script>

<Head title="Emblem and badges" description="Your emblem, and the badges you show." />

<h1>Emblem and badges</h1>

<section class="card flex flex-col gap-4">
  <h2>Emblem</h2>
  {#if data.emblem.square}
    <div class="flex flex-wrap items-center gap-6">
      <img
        src={asImage(data.emblem.square)}
        alt="Your emblem"
        width="192"
        height="192"
        class="rounded-xl"
      />
      <div class="flex min-w-0 flex-1 basis-64 flex-col items-start gap-3">
        <p>
          Drawn from your last half year. Each layer is a genre, the one you play most outermost,
          and it reaches furthest at the hours you listen most, with midnight UTC at the top.
        </p>
        <p>
          To show it on your profile as it changes, add its block under
          <a class="link" href="/settings/layout">Layout</a>.
        </p>
        {#if page.data.site.features.pictures}
          <div class="flex flex-wrap gap-2">
            <Button busy={busy === "avatar"} onclick={() => ask("avatar")}>Use as avatar</Button>
            <Button busy={busy === "banner"} onclick={() => ask("banner")}>Use as banner</Button>
          </div>
          <p class="text-caption text-smoke">
            This saves the emblem as it is today. That picture does not change with your taste.
          </p>
        {/if}
      </div>
    </div>
  {:else}
    <p class="text-small text-cloud">
      There is nothing to draw yet. It takes some plays, and tracks whose genres are known.
    </p>
  {/if}
</section>

<!-- A reset would take the choice away that was just saved. -->
<form
  method="POST"
  class="card flex flex-col gap-4"
  {@attach enhance(
    () =>
      ({ update }) =>
        update({ reset: false }),
  )}
>
  <h2>Badges</h2>
  <p>
    Choose up to {mostShown} for the top of
    <a class="link" href="/user/{data.username}">your profile</a>. Nobody else sees the others.
    Those for plays are counted at most once an hour.
  </p>
  {#if data.badges.length > 0}
    <p class="text-small text-cloud" role="status">{shown.length} of {mostShown} chosen</p>
    <ul class="grid gap-3 sm:grid-cols-2" aria-label="Your badges">
      {#each kinds as kind (kind)}
        {const badge = $derived(earned.get(kind))}
        {#if badge}
          {const { icon: Mark, title, feat } = $derived(badges[kind])}
          <li>
            <label
              class="group relative flex h-full items-center gap-3 rounded-xl border-2 border-transparent bg-graphite p-4 hover:bg-ash has-checked:border-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent has-disabled:opacity-50 has-disabled:hover:bg-graphite"
            >
              <!-- The whole tile is the box to tick. -->
              <input
                type="checkbox"
                name="shown"
                value={kind}
                bind:group={shown}
                disabled={shown.length >= mostShown && !shown.includes(kind)}
                class="absolute inset-0 size-full opacity-0 disabled:cursor-default"
              />
              <Mark size={24} class="shrink-0 text-accent" aria-hidden="true" />
              <span class="min-w-0 flex-1">
                <span class="block text-white">{title(badge)}</span>
                <span class="block text-small text-cloud">{feat}</span>
              </span>
              <Check
                size={20}
                weight="fill"
                class="invisible shrink-0 text-accent group-has-checked:visible"
                aria-hidden="true"
              />
            </label>
          </li>
        {/if}
      {/each}
    </ul>
    <Button type="submit" class="self-start">Save badges</Button>
  {:else}
    <p class="text-cloud">You have no badges yet.</p>
  {/if}
  {#if missing.length > 0}
    <details class="text-small text-cloud">
      <summary class="link w-fit">Badges you can still earn</summary>
      <ul class="mt-3 flex flex-col gap-2">
        {#each missing as kind (kind)}
          {const { icon: Mark, feat } = $derived(badges[kind])}
          <li class="flex items-center gap-2">
            <Mark size={18} class="shrink-0 text-smoke" aria-hidden="true" />{feat}
          </li>
        {/each}
      </ul>
    </details>
  {/if}
</form>

<Confirm
  bind:this={replace}
  title="Replace your {replacing}?"
  confirm="Replace"
  onconfirm={() => use(replacing)}
>
  Your emblem takes the place of the {replacing} you have, which cannot be brought back.
</Confirm>
