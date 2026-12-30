<script lang="ts">
  import Send from "phosphor-svelte/lib/PaperPlaneTiltIcon";
  import Note from "phosphor-svelte/lib/MusicNotesIcon";
  import Vinyl from "phosphor-svelte/lib/VinylRecordIcon";
  import X from "phosphor-svelte/lib/XIcon";
  import { enhance } from "$app/forms";
  import { refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import { nameOf } from "#lib/people.ts";
  import type { Shout, ShoutItem } from "#lib/server/femme/schemas.ts";
  import Avatar from "./Avatar.svelte";
  import Button from "./Button.svelte";
  import Confirm from "./Confirm.svelte";
  import MusicSearch from "./MusicSearch.svelte";
  import ShoutMusic from "./ShoutMusic.svelte";
  import Time from "./Time.svelte";

  type Props = {
    items: (Shout & { html: string })[];
    /** Whose profile it is. */
    profile: { username: string; display_name: string | null };
    /** Who is looking. */
    viewer: string | null;
    now: number;
    timeZone: string;
  };
  let { items, profile, viewer, now, timeZone }: Props = $props();

  const id = $props.id();
  let removal = $state<Confirm>();
  let chosen = $state<Shout | null>(null);
  let empty = $state(false);
  let busy = $state(false);
  /** What goes with the shout, and what is being looked for to go with it. */
  let item = $state<ShoutItem | null>(null);
  let finding = $state<ShoutItem["kind"] | null>(null);
  const kinds = [
    { kind: "tracks", name: "Add a track", short: "Track", icon: Note },
    { kind: "albums", name: "Add an album", short: "Album", icon: Vinyl },
  ] as const;

  const site = $derived(page.data.site);
  const login = $derived(`/login?${new URLSearchParams({ next: page.url.pathname })}`);

  async function remove() {
    const response = await fetch(`/api/shouts/${chosen?.id}`, { method: "DELETE" }).catch(
      () => null,
    );
    if (!response?.ok) {
      const answer: { message?: string } | null = await response?.json().catch(() => null);
      throw new Error(answer?.message ?? "Could not reach the site");
    }
    await refreshAll();
  }
</script>

<div class="card flex flex-col gap-5">
  {#if !site.features.shouts}
    <p class="text-cloud">New shouts are turned off for now.</p>
  {:else if viewer}
    <form
      method="POST"
      action="?/shout"
      class="flex flex-col items-start gap-3"
      {@attach enhance(() => {
        busy = true;
        return async ({ result, update }) => {
          await update();
          if (result.type === "success") item = finding = null;
          busy = false;
        };
      })}
    >
      <label class="sr-only" for="{id}-body">Shout at {nameOf(profile)}</label>
      <textarea
        id="{id}-body"
        name="body"
        class="input"
        rows="3"
        maxlength={site.limits.shout_length}
        required={!item}
        placeholder={
          viewer === profile.username
            ? "Write something on your profile"
            : `Leave ${nameOf(profile)} a shout`
        }
        aria-invalid={empty ? "true" : undefined}
        aria-describedby={empty ? `${id}-error` : `${id}-hint`}
        oninput={() => (empty = false)}
        oninvalid={(event) => {
          event.preventDefault();
          empty = true;
          event.currentTarget.focus();
        }}
      ></textarea>
      {#if empty}
        <span id="{id}-error" class="text-caption text-fault" role="alert">Fill this in</span>
      {/if}
      <div class="flex w-full flex-wrap items-center gap-2">
        {#if item}
          <input type="hidden" name="item_kind" value={item.kind} />
          <input type="hidden" name="item_id" value={item.id} />
          <div class="flex max-w-full items-center gap-3 rounded-lg bg-graphite p-2">
            <ShoutMusic {item} />
            <button
              type="button"
              class="inline-flex size-9 shrink-0 items-center justify-center rounded-button text-smoke hover:text-white"
              aria-label="Remove {item.title}"
              onclick={() => (item = null)}
            >
              <X weight="bold" size={18} aria-hidden="true" />
            </button>
          </div>
        {:else}
          {#each kinds as { kind, name, short, icon: Mark } (kind)}
            <Button
              small
              variant="ghost"
              aria-label={name}
              aria-expanded={finding === kind}
              onclick={() => (finding = finding === kind ? null : kind)}
            >
              <Mark size={16} aria-hidden="true" />{short}
            </Button>
          {/each}
        {/if}
        <Button type="submit" small {busy} class="ml-auto">
          <Send size={16} aria-hidden="true" />Shout
        </Button>
      </div>
      {#if finding}
        {const kind = $derived(finding)}
        {#key kind}
          <div class="w-full">
            <MusicSearch
              {kind}
              has={new Set()}
              onadd={({ id, name, artist }) => {
                if (artist) item = { kind, id, title: name, artist };
                finding = null;
                empty = false;
              }}
            />
          </div>
        {/key}
      {/if}
      <p id="{id}-hint" class="text-caption text-smoke">
        Markdown works: **bold**, *italic*, [a link](https://…), lists and quotes.
      </p>
    </form>
  {:else}
    <p class="text-cloud"><a class="link" href={login}>Sign in</a> to leave a shout.</p>
  {/if}

  {#if items.length === 0}
    <p class="text-cloud">No shouts yet.</p>
  {:else}
    <ul class="flex flex-col gap-5">
      {#each items as shout (shout.id)}
        <li class="flex items-start gap-3">
          <Avatar person={shout.author} size={40} />
          <div class="min-w-0 flex-1">
            <p class="flex flex-wrap items-baseline gap-x-2 text-small">
              <a
                class="quiet-link max-w-full truncate font-medium text-white"
                href="/user/{shout.author.username}"
              >
                {nameOf(shout.author)}
              </a>
              <span class="text-caption text-smoke">
                <Time at={shout.created_at} {now} {timeZone} />
              </span>
              {#if viewer && (viewer === profile.username || viewer === shout.author.username)}
                <button
                  type="button"
                  class="ml-auto rounded-md px-2 text-caption text-smoke hover:text-fault"
                  aria-label="Delete the shout by {nameOf(shout.author)}"
                  onclick={() => {
                    chosen = shout;
                    removal?.open();
                  }}
                >
                  Delete
                </button>
              {/if}
            </p>
            {#if shout.body}
              <div class="about about-small" dir="auto">
                <!-- eslint-disable-next-line svelte/no-at-html-tags -- `renderShout` made it safe -->
                {@html shout.html}
              </div>
            {/if}
            {#if shout.item}
              <div class="mt-2 inline-block max-w-full rounded-lg bg-graphite p-2 pr-4">
                <ShoutMusic item={shout.item} />
              </div>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<Confirm bind:this={removal} title="Delete this shout?" confirm="Delete" onconfirm={remove}>
  {#if chosen}What {nameOf(chosen.author)} wrote is removed for good.{/if}
</Confirm>
