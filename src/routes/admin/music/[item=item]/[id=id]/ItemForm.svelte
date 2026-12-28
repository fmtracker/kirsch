<script lang="ts">
  import { enhance } from "$app/forms";
  import type { HTMLInputAttributes } from "svelte/elements";
  import Field from "#lib/components/Field.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import { Draft } from "#lib/draft.svelte.ts";

  /** The fields of one item. Another item needs another form, so that it does not get the changes. */
  let { values }: { values: Record<string, string> } = $props();

  const draft = new Draft(() => values);

  type Input = { label: string; hint?: string; unfit?: string } & Pick<
    HTMLInputAttributes,
    "pattern" | "required" | "inputmode" | "maxlength"
  >;
  const inputs: Record<string, Input> = {
    name: { label: "Name", required: true },
    title: { label: "Title", required: true },
    country: {
      label: "Country",
      hint: "Its two letters, such as GB, or empty",
      unfit: "Two capital letters, such as GB",
      pattern: "[A-Z]{2}",
      maxlength: 2,
    },
    release_year: {
      label: "Release year",
      hint: "Such as 2007, or empty",
      unfit: "A year, such as 2007",
      pattern: "\\d{1,4}",
      inputmode: "numeric",
    },
    duration: {
      label: "Length",
      hint: "Minutes and seconds, such as 3:45, or empty",
      unfit: "Minutes and seconds, such as 3:45",
      pattern: "(\\d+:)?\\d+:[0-5]\\d",
    },
    genres: {
      label: "Genres",
      hint: "Up to 10, with commas between them",
      unfit: "At most 10 genres",
      pattern: "[^,]*(,[^,]*){0,9}",
    },
    mbid: {
      label: "MusicBrainz id",
      hint: "The long id at the end of its address on musicbrainz.org, or empty",
      unfit: "Like 9ddce51c-2b75-4b3e-ac8c-1db09e7c89c6",
      pattern: "[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}",
    },
  };
</script>

<form
  method="POST"
  action="?/edit"
  class="card flex flex-col gap-4"
  aria-labelledby="edit-title"
  {@attach enhance(draft.submit)}
>
  <div>
    <h2 id="edit-title">Details</h2>
    <p class="text-small text-cloud">Once you save, MusicBrainz no longer changes them.</p>
  </div>
  {#each Object.entries(values) as [key, stored] (key)}
    <input type="hidden" name="was:{key}" value={stored} />
    <Field
      {...inputs[key]!}
      name={key}
      autocomplete="off"
      spellcheck="false"
      bind:value={() => draft.now[key] ?? "", (value) => (draft.changes[key] = value)}
    />
  {/each}
  <SaveBar {draft} />
</form>
