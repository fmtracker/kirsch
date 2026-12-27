<script lang="ts">
  import { countryName } from "#lib/countries.ts";
  import { tip } from "#lib/tip.ts";

  let { country }: { country: string } = $props();

  const name = $derived(countryName(country));
</script>

<!-- As tall as the text it stands in. One shape for all, as a few are drawn wider or narrower. -->
<img
  src="/flags/{country}.svg"
  alt={name}
  class="inline-block h-[1em] w-[1.5em] shrink-0 rounded-[0.15em] object-cover align-[-0.14em] outline -outline-offset-1 outline-white/20"
  {@attach tip(name, { anchored: true })}
/>
