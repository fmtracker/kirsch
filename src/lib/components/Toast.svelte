<script lang="ts">
  import { toast } from "#lib/toast.ts";
  import Notice from "./Notice.svelte";

  /** Says something that the server answered. Without scripts it stands where this is. */
  let { text, tone = "error" }: { text: string; tone?: "info" | "error" } = $props();

  $effect(() => toast(text, tone));
</script>

<noscript><Notice {tone}>{text}</Notice></noscript>
