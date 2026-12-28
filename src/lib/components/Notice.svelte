<script lang="ts">
  import type { Snippet } from "svelte";

  /** `bar` and `warning` go across the page. */
  type Props = { tone?: "bar" | "warning" | "info" | "error"; children: Snippet };
  let { tone = "info", children }: Props = $props();
</script>

{#if tone === "bar" || tone === "warning"}
  <div
    class={[
      "px-4 py-2 text-center text-small font-medium text-void",
      tone === "bar" ? "bg-accent" : "bg-fault",
    ]}
  >
    {@render children()}
  </div>
{:else}
  <p
    class={[
      "rounded-lg bg-carbon px-3 py-2 text-small shadow-hairline",
      tone === "error" ? "text-fault" : "text-silver",
    ]}
    role={tone === "error" ? "alert" : "status"}
  >
    {@render children()}
  </p>
{/if}
