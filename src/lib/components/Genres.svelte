<script lang="ts">
  let { genres }: { genres: { id: number; name: string }[] } = $props();
</script>

{#if genres.length > 0}
  <ul class="flex flex-wrap gap-2" aria-label="Genres">
    {#each genres.slice(0, 8) as genre (genre.id)}
      <li><a class="chip" href="/genres/{genre.id}">{genre.name}</a></li>
    {/each}
  </ul>
{/if}
