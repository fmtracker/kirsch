<script lang="ts">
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
  const kinds = $derived(
    (Object.keys(badges) as (keyof typeof badges)[]).filter(
      (kind) => !badges[kind].given || earned.has(kind),
    ),
  );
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

<form method="POST" class="card flex flex-col gap-4" {@attach enhance()}>
  <h2>Badges</h2>
  <p>
    Choose up to {mostShown} for the top of
    <a class="link" href="/user/{data.username}">your profile</a>. Nobody else sees the others.
    Those for plays are counted at most once an hour.
  </p>
  <ul class="flex flex-col gap-1">
    {#each kinds as kind (kind)}
      {const badge = $derived(earned.get(kind))}
      {const { icon: Mark, title, feat } = $derived(badges[kind])}
      <li>
        <label class={["flex items-center gap-3 rounded-lg py-2", !badge && "text-smoke"]}>
          <input
            type="checkbox"
            name="shown"
            value={kind}
            bind:group={shown}
            disabled={!badge || (shown.length >= mostShown && !shown.includes(kind))}
          />
          <Mark
            size={24}
            class={["shrink-0", badge ? "text-accent" : "text-smoke"]}
            aria-hidden="true"
          />
          <span class="min-w-0">
            <span class={["block", badge && "text-white"]}>
              {badge ? title(badge) : "Not earned yet"}
            </span>
            <span class="block text-small text-cloud">{feat}</span>
          </span>
        </label>
      </li>
    {/each}
  </ul>
  {#if data.badges.length > 0}
    <Button type="submit" class="self-start">Save badges</Button>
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
