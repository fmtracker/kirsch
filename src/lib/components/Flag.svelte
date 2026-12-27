<script lang="ts">
  import { countryName } from "#lib/countries.ts";
  import { tip } from "#lib/tip.ts";

  let { country }: { country: string } = $props();

  const name = $derived(countryName(country));
</script>

<!-- As tall as a capital letter beside it, but never tiny. One shape for all, as a few are drawn wider or narrower. -->
<img
  src="/flags/{country}.svg"
  alt={name}
  class="inline-block h-[max(1cap,16px)] w-[max(1.5cap,24px)] shrink-0 rounded-[0.1em] object-cover align-baseline outline -outline-offset-1 outline-white/20"
  {@attach tip(name, { anchored: true })}
/>
