<script lang="ts">
  import { countryName } from "#lib/countries.ts";
  import { tip } from "#lib/tip.ts";

  type Props = {
    country: string;
    /** The name stands beside it, maybe in a long list: only a flag that is seen loads. */
    decorative?: boolean;
  };
  let { country, decorative = false }: Props = $props();

  const name = $derived(decorative ? "" : countryName(country));
</script>

<!-- A bit smaller than a capital letter beside it and level with its middle, but never tiny. One shape for all, as a few are drawn wider or narrower. -->
<img
  src="/flags/{country}.svg"
  alt={name}
  loading={decorative ? "lazy" : undefined}
  class="inline-block aspect-3/2 h-(--h) shrink-0 rounded-[calc(var(--h)*0.25)] object-cover align-[calc((1cap-var(--h))/2)] outline -outline-offset-1 outline-white/20 [--h:max(0.8cap,14px)]"
  {@attach !decorative && tip(name, { anchored: true })}
/>
