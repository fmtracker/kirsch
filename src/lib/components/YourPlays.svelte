<script lang="ts">
  import { page } from "$app/state";
  import { date, plural } from "#lib/format.ts";

  type Props = {
    you: { plays: number; first_at: number | null; last_at: number | null } | null;
    timeZone: string;
  };
  let { you, timeZone }: Props = $props();
</script>

{#if !you}
  <p class="text-small text-cloud">
    <a class="link" href="/login?{new URLSearchParams({ next: page.url.pathname })}">Sign in</a> to
    see your own plays.
  </p>
{:else if you.plays === 0 || you.first_at === null || you.last_at === null}
  <p class="text-small text-cloud">You have not played this yet.</p>
{:else}
  <p class="text-small text-cloud">
    You: <span class="font-medium text-white tabular-nums">{plural(you.plays, "play")}</span>, first
    on {date(you.first_at, timeZone)}, last on {date(you.last_at, timeZone)}.
  </p>
{/if}
