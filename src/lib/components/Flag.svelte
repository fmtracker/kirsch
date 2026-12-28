<script lang="ts">
  import { countryName } from "#lib/countries.ts";
  import { tip } from "#lib/tip.ts";

  let { country }: { country: string } = $props();

  const name = $derived(countryName(country));
</script>

<!-- A bit smaller than a capital letter beside it and level with its middle, but never tiny. One shape for all, as a few are drawn wider or narrower. -->
<img
  src="/flags/{country}.svg"
  alt={name}
  class="inline-block aspect-3/2 h-(--h) shrink-0 rounded-[calc(var(--h)*0.25)] object-cover align-[calc((1cap-var(--h))/2)] outline -outline-offset-1 outline-white/20 [--h:max(0.8cap,14px)]"
  {@attach tip(name, { anchored: true })}
/>
