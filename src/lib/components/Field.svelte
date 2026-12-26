<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  type Props = { label: string; hint?: string; value?: string } & Omit<
    HTMLInputAttributes,
    "value"
  >;
  let { label, hint, value = $bindable(""), ...rest }: Props = $props();

  const id = $props.id();
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="text-small font-medium text-white">{label}</label>
  <input
    {id}
    class="input"
    bind:value
    aria-describedby={hint ? `${id}-hint` : undefined}
    {...rest}
  />
  {#if hint}
    <span id="{id}-hint" class="text-caption text-smoke">{hint}</span>
  {/if}
</div>
