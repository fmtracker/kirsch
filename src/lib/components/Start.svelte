<script lang="ts">
  import { page } from "$app/state";
  import FileImport from "@tabler/icons-svelte-runes/icons/file-import";
  import Title from "#lib/components/Title.svelte";
  import Headphones from "@tabler/icons-svelte-runes/icons/headphones";
  import Button from "./Button.svelte";
</script>

<ol class="grid gap-5 md:grid-cols-2">
  <li class="card flex flex-col items-start gap-3">
    <Title icon={Headphones}>Connect a player</Title>
    <p>Make a token and give it to your music player. New plays appear as you listen.</p>
    <Button href="/settings/players" variant="primary">Connect a player</Button>
  </li>
  {#if page.data.site.features.imports}
    <li class="card flex flex-col items-start gap-3">
      <Title icon={FileImport}>Import your history</Title>
      <p>Bring what you played elsewhere, from Last.fm, ListenBrainz or Spotify.</p>
      <Button href="/settings/import">Import a file</Button>
    </li>
  {/if}
</ol>
