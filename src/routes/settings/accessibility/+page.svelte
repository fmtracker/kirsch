<script lang="ts">
  import { enhance } from "$app/forms";
  import { type Aid, aids, showAids } from "#lib/aids.svelte.ts";
  import Head from "#lib/components/Head.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import { Draft } from "#lib/draft.svelte.ts";

  let { data } = $props();

  const draft = new Draft(() => data.aids);
  const id = $props.id();

  const show = (chosen: Record<Aid, boolean>) =>
    showAids(aids.map(({ value }) => value).filter((value) => chosen[value]));
  // The page shows a choice at once, and goes back when someone leaves without saving.
  // Before the save bar comes in, so that it already keeps still.
  $effect.pre(() => {
    const saved = data.aids;
    show(draft.now);
    return () => show(saved);
  });
</script>

<Head title="Accessibility" description="Make the site easier to see and use." />

<h1>Accessibility</h1>
<p>
  Make the site easier to see and use. This is kept in this browser, and changes nothing for others.
</p>

<form method="POST" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
  <section class="card flex flex-col gap-5" aria-label="Aids">
    {#each aids as { value, name, hint } (value)}
      <div class="flex flex-col gap-1">
        <label class="flex items-center gap-3 text-white">
          <input
            type="checkbox"
            role="switch"
            name={value}
            aria-describedby="{id}-{value}"
            bind:checked={() => draft.now[value], (on) => (draft.changes[value] = on)}
          />
          {name}
        </label>
        <p id="{id}-{value}" class="pl-12 text-small text-cloud">{hint}</p>
      </div>
    {/each}
  </section>
  <SaveBar {draft} />
</form>
