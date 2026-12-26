<script lang="ts">
  import Button from "./Button.svelte";
</script>

<ol class="grid gap-5 md:grid-cols-2">
  <li class="card flex flex-col items-start gap-3">
    <h2>Connect a player</h2>
    <p>Make a token and give it to your music player. New plays appear as you listen.</p>
    <Button href="/settings/players" variant="primary">Connect a player</Button>
  </li>
  <li class="card flex flex-col items-start gap-3">
    <h2>Import your history</h2>
    <p>Bring what you played elsewhere, from Last.fm, ListenBrainz or Spotify.</p>
    <Button href="/settings/import">Import a file</Button>
  </li>
</ol>
