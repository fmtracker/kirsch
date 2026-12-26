<script lang="ts">
  import { dateFormat, playedAt } from "#lib/format.ts";

  type Props = { at: number; now: number; timeZone: string };
  let { at, now, timeZone }: Props = $props();

  const full = $derived(
    dateFormat(timeZone, { dateStyle: "full", timeStyle: "short" }).format(at * 1000),
  );
</script>

<time datetime={new Date(at * 1000).toISOString()} title={full}>{playedAt(at, now, timeZone)}</time>
