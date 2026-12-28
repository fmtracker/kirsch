<script lang="ts">
  import Button from "#lib/components/Button.svelte";

  type Props = {
    label: string;
    q: string;
    /** Other query parameters that stay. */
    keep?: Record<string, string | null>;
  };
  let { label, q, keep = {} }: Props = $props();
</script>

<form role="search" class="flex max-w-xl gap-2" data-sveltekit-keepfocus>
  <input
    class="input"
    type="search"
    name="q"
    value={q}
    aria-label={label}
    placeholder={label}
    autocomplete="off"
    spellcheck="false"
  />
  {#each Object.entries(keep) as [name, value] (name)}
    {#if value}<input type="hidden" {name} {value} />{/if}
  {/each}
  <Button type="submit">Search</Button>
</form>
