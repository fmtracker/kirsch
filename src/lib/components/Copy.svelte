<script lang="ts">
  import Check from "@tabler/icons-svelte-runes/icons/check";
  import CopyIcon from "@tabler/icons-svelte-runes/icons/copy";
  import Button from "./Button.svelte";

  let { value, label }: { value: string; label: string } = $props();

  let copied = $state(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }
</script>

<span class="flex min-w-0 flex-wrap items-center gap-2">
  <code
    class="min-w-0 rounded-lg bg-carbon px-3 py-2 font-mono text-small text-white shadow-hairline"
  >
    {value}
  </code>
  <Button small onclick={copy} aria-label="Copy {label}">
    {#if copied}
      <Check size={16} aria-hidden="true" />Copied
    {:else}
      <CopyIcon size={16} aria-hidden="true" />Copy
    {/if}
  </Button>
</span>
