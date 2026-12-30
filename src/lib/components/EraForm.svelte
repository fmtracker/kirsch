<script lang="ts">
  import { untrack } from "svelte";
  import { enhance } from "$app/forms";
  import type { Era } from "#lib/server/femme/schemas.ts";
  import Button from "./Button.svelte";
  import ColorPicker from "./ColorPicker.svelte";
  import DateField from "./DateField.svelte";
  import Field from "./Field.svelte";

  type Props = {
    /** Without one it makes a new era. */
    era?: Era;
    /** The last day that can be chosen, such as 2026-03-29. */
    today: string;
    onsaved: () => void;
  };
  let { era, today, onsaved }: Props = $props();

  const id = $props.id();
  // What is filled in stays when the page loads its data again.
  const start = untrack(() => era);
  let title = $state(start?.title ?? "");
  let from = $state(start?.from ?? "");
  let to = $state(start?.to ?? "");
  let note = $state(start?.note ?? "");
  let own = $state(start?.color != null);
  let color = $state(start?.color ?? "#ffb454");
  let busy = $state(false);
</script>

<form
  method="POST"
  action={era ? "?/change" : "?/add"}
  class="flex flex-col gap-4"
  {@attach enhance(() => {
    busy = true;
    return async ({ result, update }) => {
      await update({ reset: false });
      busy = false;
      if (result.type === "success") onsaved();
    };
  })}
>
  {#if era}<input type="hidden" name="id" value={era.id} />{/if}
  <Field label="Title" name="title" bind:value={title} maxlength={60} required />
  <div class="grid gap-4 sm:grid-cols-2">
    <DateField label="First day" name="from" bind:value={from} max={today} />
    <DateField
      label="Last day"
      name="to"
      bind:value={to}
      max={today}
      hint="Empty when it goes on"
    />
  </div>
  <div class="flex flex-col gap-1">
    <label class="text-small font-medium text-white" for="{id}-note">A few words</label>
    <textarea
      id="{id}-note"
      name="note"
      class="input"
      rows="3"
      maxlength={300}
      bind:value={note}
    ></textarea>
  </div>
  <label class="flex items-center gap-3 text-small text-white">
    <input type="checkbox" name="own" bind:checked={own} class="size-4 accent-accent" />
    Its own color, instead of that of its picture
  </label>
  {#if own}<ColorPicker name="color" bind:value={color} />{/if}
  <div><Button type="submit" {busy}>{era ? "Save" : "Add era"}</Button></div>
</form>
