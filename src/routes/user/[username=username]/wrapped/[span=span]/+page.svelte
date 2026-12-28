<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import Story from "#lib/components/wrapped/Story.svelte";
  import { spanKey, spanName } from "#lib/wrapped.ts";

  let { data, params } = $props();
</script>

<Head
  title="{params.username}'s {spanName(data.span)} Wrapped"
  description="What {params.username} listened to in {spanName(data.span)}"
/>

{#key `${params.username} ${spanKey(data.span)}`}
  <Story
    username={params.username}
    name={spanName(data.span)}
    running={data.running}
    slides={data.slides}
    accent={data.profile.accent_color ?? data.site.accent}
    address={data.site.address}
    back="/user/{params.username}/wrapped"
  />
{/key}
