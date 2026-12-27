<script lang="ts">
  import { tick } from "svelte";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import { accentStyle } from "#lib/accent.ts";
  import { call } from "#lib/api.ts";
  import { compactCount, date } from "#lib/format.ts";
  import { nameOf, ownImage } from "#lib/people.ts";
  import type { PersonCard } from "../../routes/api/people/[username=username]/+server.ts";
  import Avatar from "./Avatar.svelte";
  import Flag from "./Flag.svelte";
  import FollowButton from "./FollowButton.svelte";
  import Meter from "./Meter.svelte";

  /**
   * A look at someone while the pointer or the keyboard is on their name or picture. The layout has
   * the only one, which finds people by the address of a link, so that no page has to ask for it.
   * It repeats what the profile says, so fingers go without.
   */
  let { timeZone }: { timeZone: string } = $props();

  const openAfter = 350;
  /** Long enough to move onto the card. */
  const closeAfter = 200;
  const freshFor = 30_000;

  let box: HTMLElement;
  let card = $state<PersonCard | null>(null);
  /** Whose card is open or on its way. */
  let wanted: string | null = null;
  /** What the card is about, where the keyboard returns to. */
  let source: HTMLElement | null = null;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let closing: ReturnType<typeof setTimeout> | undefined;
  const known = new Map<string, { at: number; card: Promise<PersonCard> }>();

  /** The person an element stands for. The menus and the profile that is open need no card. */
  function personAt(target: EventTarget | null) {
    if (!(target instanceof Element)) return null;
    const element = target.closest<HTMLElement>("a, [data-person]");
    if (!element || element.closest("header, footer, nav, [popover]")) return null;
    const username =
      element instanceof HTMLAnchorElement
        ? element.origin === location.origin
          ? /^\/user\/([\w-]{2,32})$/.exec(element.pathname)?.[1]
          : undefined
        : element.dataset.person;
    if (!username || username.toLowerCase() === page.params.username?.toLowerCase()) return null;
    return { username, element };
  }

  function look(username: string) {
    const found = known.get(username);
    if (found && Date.now() - found.at < freshFor) return found.card;
    const answer = call("GET", `/api/people/${username}`) as Promise<PersonCard>;
    known.set(username, { at: Date.now(), card: answer });
    return answer;
  }

  function hide() {
    clearTimeout(opening);
    clearTimeout(closing);
    wanted = null;
    box.hidePopover();
  }

  /** Gets the card again after the visitor followed or unfollowed. */
  async function renew() {
    known.clear();
    if (!card) return;
    const found = await look(card.username).catch(() => null);
    if (found?.username === card.username) card = found;
  }

  async function open(username: string, element: HTMLElement) {
    // Someone who is gone or private has no card.
    const found = await look(username).catch(() => null);
    if (!found || wanted !== username || !element.isConnected) return;
    card = found;
    await tick();
    source = element;
    // With its source, the Tab key goes from the name into the card.
    box.showPopover({ source: element });
    const at = element.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const left = Math.min(at.left, clientWidth - box.offsetWidth - 8);
    const below = at.bottom + 8;
    const fits = below + box.offsetHeight <= clientHeight - 8;
    box.style.left = `${Math.max(8, left)}px`;
    box.style.top = `${fits ? below : Math.max(8, at.top - box.offsetHeight - 8)}px`;
    box.style.transformOrigin = fits ? "top left" : "bottom left";
  }

  const isOpen = () => box.matches(":popover-open");

  /** The pointer or the keyboard went to `target`. */
  function point(target: EventTarget | null) {
    const person = personAt(target);
    const stays = target instanceof Node && box.contains(target);
    if (stays || (person && person.username === wanted)) {
      clearTimeout(closing);
    } else if (person) {
      hide();
      wanted = person.username;
      opening = setTimeout(() => void open(person.username, person.element), openAfter);
    } else if (isOpen()) {
      clearTimeout(closing);
      closing = setTimeout(hide, closeAfter);
    } else if (wanted) {
      hide();
    }
  }

  afterNavigate(() => {
    hide();
    // The page before may have changed who follows whom.
    known.clear();
  });
</script>

<svelte:document
  onpointerover={(event) => {
    if (event.pointerType !== "touch") point(event.target);
  }}
  onpointerleave={() => point(null)}
  onpointerdowncapture={(event) => {
    if (event.target instanceof Node && !box.contains(event.target)) hide();
  }}
  onfocusin={(event) => {
    if (event.target instanceof Element && event.target.matches(":focus-visible")) {
      point(event.target);
    }
  }}
  onfocusout={(event) => {
    if (event.relatedTarget === null && !box.matches(":hover")) point(null);
  }}
  onkeydown={(event) => {
    if (event.key !== "Escape") return;
    if (box.contains(document.activeElement)) source?.focus();
    hide();
  }}
  onscrollcapture={() => {
    if (isOpen()) hide();
  }}
/>

<div
  bind:this={box}
  popover="manual"
  role="group"
  aria-label={card ? `About ${nameOf(card)}` : undefined}
  data-testid="person-card"
  class="person-card"
  style={accentStyle(card?.accent_color ?? null)}
>
  {#if card}
    {#if card.banner}
      <img src={ownImage(card.banner)} alt="" class="h-20 w-full object-cover" />
    {/if}
    <div class="flex flex-col gap-3 p-4">
      <div class="flex items-center gap-3">
        <Avatar
          person={card}
          size={56}
          class={card.banner ? "-mt-10 self-start ring-4 ring-graphite" : ""}
        />
        <div class="min-w-0 flex-1">
          <p class="flex items-center gap-2 font-medium text-white">
            <span class="truncate">{nameOf(card)}</span>
            {#if card.country}<Flag country={card.country} />{/if}
          </p>
          <p class="truncate text-caption text-smoke">
            {#if card.display_name}@{card.username} ·{/if}
            Since {date(card.created_at, timeZone)}
          </p>
        </div>
      </div>
      {#if card.canFollow}
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          {#key card.username}
            <FollowButton
              username={card.username}
              name={nameOf(card)}
              follows={card.you?.follows ?? false}
              followedBy={card.you?.followed_by ?? false}
              onchange={renew}
            />
          {/key}
          {#if card.sharedTaste !== null}
            <span class="text-small text-accent">{Math.round(card.sharedTaste)}% shared taste</span>
          {/if}
        </div>
      {/if}
      {#if card.now_playing}
        <p class="flex items-center gap-2 text-small text-white">
          <Meter />
          <span class="min-w-0">
            <span class="block truncate">{card.now_playing.track.title}</span>
            <span class="block truncate text-caption text-cloud">
              {card.now_playing.artist.name}
            </span>
          </span>
        </p>
      {/if}
      <ul class="flex gap-5 text-caption text-cloud">
        {#each
          [
            { value: card.plays, name: card.plays === 1 ? "play" : "plays" },
            { value: card.followers, name: card.followers === 1 ? "follower" : "followers" },
            { value: card.following, name: "following" },
          ] as { value, name } (name)
        }
          <li>
            <span class="text-small font-medium text-white tabular-nums">
              {compactCount(value)}
            </span>
            {name}
          </li>
        {/each}
      </ul>
      {#if card.artists.length > 0}
        <p class="text-small text-silver">
          <span class="block text-caption text-smoke">Most played in 30 days</span>
          {card.artists.join(", ")}
        </p>
      {/if}
    </div>
  {/if}
</div>
