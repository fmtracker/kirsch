<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import Select from "#lib/components/Select.svelte";

  let { data, form } = $props();

  let kind = $derived(data.start.kind);
  const failed = $derived(form && "message" in form ? form : null);
  const kept = $derived(failed && "from_artist" in failed ? failed : null);
  const names = { artists: "Artist", albums: "Album", tracks: "Track" };
  const options = (["artists", "albums", "tracks"] as const).map((value) => ({
    value,
    name: names[value],
  }));
  const written = (name: { artist: string; title?: string | null | undefined }) =>
    name.title ? `${name.title} by ${name.artist}` : name.artist;
</script>

<Head title="Corrections" description="Names {data.site.name} always replaces in your plays." />

<h1>Corrections</h1>

<form method="POST" action="?/add" class="card flex flex-col gap-4" {@attach enhance()}>
  <h2>Always correct a name</h2>
  <p class="text-small text-cloud">
    Past and new plays change. Plays that were corrected cannot be told apart from the others again.
  </p>
  <Select label="Kind" name="kind" {options} bind:value={kind} />
  <div class="grid gap-3 md:grid-cols-2">
    <fieldset class="flex flex-col gap-3">
      <legend class="mb-2 font-medium text-white">From</legend>
      <Field
        label="Artist"
        name="from_artist"
        value={kept?.from_artist ?? data.start.artist}
        required
      />
      {#if kind !== "artists"}
        <Field
          label="{names[kind]} title"
          name="from_title"
          value={kept?.from_title ?? data.start.title}
          required
        />
      {/if}
    </fieldset>
    <fieldset class="flex flex-col gap-3">
      <legend class="mb-2 font-medium text-white">To</legend>
      <Field
        label="Artist"
        name="to_artist"
        value={kept?.to_artist ?? data.start.artist}
        required
      />
      {#if kind !== "artists"}
        <Field
          label="{names[kind]} title"
          name="to_title"
          value={kept?.to_title ?? data.start.title}
          required
        />
      {/if}
    </fieldset>
  </div>
  {#if failed}
    <Notice tone="error">{failed.message}</Notice>
  {:else if form && "added" in form}
    <Notice>Correction added</Notice>
  {/if}
  <div><Button type="submit">Add correction</Button></div>
</form>

<section class="card flex flex-col gap-3">
  <h2>Your corrections</h2>
  {#if data.corrections.length === 0}
    <p class="text-cloud">None yet.</p>
  {:else}
    <ul>
      {#each data.corrections as correction (correction.id)}
        <li class="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-graphite">
          <span class="min-w-0 flex-1">
            <span class="block text-white">
              {written(correction.from)} becomes {written(correction.to)}
            </span>
            <span class="text-caption text-smoke">{names[correction.kind]}</span>
          </span>
          <form method="POST" action="?/delete" {@attach enhance()}>
            <input type="hidden" name="id" value={correction.id} />
            <Button
              type="submit"
              variant="danger"
              small
              aria-label="Delete the correction of {written(correction.from)}"
            >
              Delete
            </Button>
          </form>
        </li>
      {/each}
    </ul>
    <p class="text-small text-smoke">Deleting a correction does not bring the old names back.</p>
  {/if}
</section>
