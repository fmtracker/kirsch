<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "./Button.svelte";
  import Field from "./Field.svelte";
  import Notice from "./Notice.svelte";

  type Props = {
    action: string;
    save: string;
    playlist?: { title: string; description: string | null; is_private: boolean };
    message: string | null;
    oncancel: () => void;
    ondone?: () => void;
  };
  let { action, save, playlist, message, oncancel, ondone }: Props = $props();

  const id = $props.id();
  let busy = $state(false);
</script>

<form
  method="POST"
  {action}
  class="flex flex-col gap-4"
  {@attach enhance(() => {
    busy = true;
    return async ({ result, update }) => {
      await update({ reset: false });
      busy = false;
      if (result.type === "success") ondone?.();
    };
  })}
>
  <Field
    label="Title"
    name="title"
    value={playlist?.title ?? ""}
    maxlength={100}
    autocomplete="off"
    required
  />
  <div class="flex flex-col gap-1">
    <label for="{id}-description" class="text-small font-medium text-white">Description</label>
    <textarea
      id="{id}-description"
      name="description"
      class="input"
      rows="3"
      maxlength={1000}
      value={playlist?.description ?? ""}
    ></textarea>
  </div>
  <label class="flex items-start gap-3 text-small text-silver">
    <input type="checkbox" name="is_private" checked={playlist?.is_private ?? false} />
    <span>
      <span class="block font-medium text-white">Private</span>
      Only you and the people you invite can see it
    </span>
  </label>
  {#if message}<Notice tone="error">{message}</Notice>{/if}
  <div class="flex justify-end gap-2">
    <Button variant="ghost" onclick={oncancel}>Cancel</Button>
    <Button type="submit" variant="secondary" {busy}>{save}</Button>
  </div>
</form>
