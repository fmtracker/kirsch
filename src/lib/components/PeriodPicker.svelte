<script lang="ts">
  import { page } from "$app/state";
  import { type Period, periodNames, periods } from "#lib/period.ts";
  import Tabs from "./Tabs.svelte";

  let { current }: { current: Period } = $props();

  function href(period: Period) {
    const params = new URLSearchParams(page.url.search);
    params.set("period", period);
    params.delete("page");
    return `?${params}`;
  }
</script>

<Tabs
  label="Period"
  tabs={periods.map((period) => ({
    href: href(period),
    name: periodNames[period],
    current: period === current,
  }))}
/>
