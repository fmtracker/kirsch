<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import EraBanner from "#lib/components/EraBanner.svelte";
  import EraForm from "#lib/components/EraForm.svelte";
  import Head from "#lib/components/Head.svelte";
  import { daysOf } from "#lib/eras.ts";
  import { plural } from "#lib/format.ts";
  import { calendarDate } from "#lib/period.ts";

  let { data } = $props();

  const today = $derived(calendarDate(data.now, data.timeZone).toISOString().slice(0, 10));
  let editing = $state<number | null>(null);
  /** How many were added. Each gives the form for the next one, which is empty. */
  let added = $state(0);
</script>

<Head title="Eras" description="Stretches of your history, by name." />

<h1>Eras</h1>
<p>
  Name a stretch of your history, such as “The shoegaze winter”. It shows on
  <a class="link" href="/user/{data.username}">your profile</a> with what you played then, and has a
  page of its own.
</p>

<section class="card flex flex-col gap-4">
  <h2>A new era</h2>
  {#key added}<EraForm {today} onsaved={() => (added += 1)} />{/key}
</section>

{#each data.eras as era (era.id)}
  <section class="card flex flex-col gap-4" aria-label={era.title}>
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="truncate">
          <a class="quiet-link" href="/user/{data.username}/era/{era.id}">{era.title}</a>
        </h2>
        <p class="text-small text-cloud">{daysOf(era)} · {plural(era.plays, "play")}</p>
      </div>
      <div class="flex gap-2">
        <Button
          small
          aria-expanded={editing === era.id}
          aria-label="Edit {era.title}"
          onclick={() => (editing = editing === era.id ? null : era.id)}
        >
          Edit
        </Button>
        <form method="POST" action="?/delete" {@attach enhance()}>
          <input type="hidden" name="id" value={era.id} />
          <Button type="submit" variant="danger" small aria-label="Delete {era.title}">
            Delete
          </Button>
        </form>
      </div>
    </div>
    <EraBanner {era} />
    {#if editing === era.id}<EraForm {era} {today} onsaved={() => (editing = null)} />{/if}
  </section>
{/each}
