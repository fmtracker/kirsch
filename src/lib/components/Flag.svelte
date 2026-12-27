<script lang="ts">
  import { countryName } from "#lib/countries.ts";
  import { tip } from "#lib/tip.ts";

  let { country }: { country: string } = $props();

  const name = $derived(countryName(country));
</script>

<!-- One size for all, as a few flags are drawn wider or narrower. -->
<img
  src="/flags/{country}.svg"
  alt={name}
  width="24"
  height="16"
  class="h-4 w-6 shrink-0 rounded-[3px] object-cover outline -outline-offset-1 outline-white/20"
  {@attach tip(name, { anchored: true })}
/>
