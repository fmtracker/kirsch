<script lang="ts">
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
  import type { Snippet } from "svelte";
  import Button from "#lib/components/Button.svelte";
  import Confirm from "#lib/components/Confirm.svelte";
  import { actionHere } from "#lib/page.ts";

  /** A button for one of the page's actions that asks first, where there are scripts. */
  type Props = {
    action: string;
    /** What the form sends. */
    fields?: Record<string, string | number>;
    button: string;
    /** For a button among others of the same name. */
    label?: string;
    title: string;
    confirm: string;
    danger?: boolean;
    children: Snippet;
  };
  let {
    action,
    fields = {},
    button,
    label,
    title,
    confirm,
    danger = true,
    children,
  }: Props = $props();

  let form: HTMLFormElement;
  let dialog: Confirm;
  let sure = false;
  let busy = $state(false);
</script>

<form
  bind:this={form}
  method="POST"
  action={actionHere(page.url, action)}
  class="shrink-0"
  {@attach enhance(({ cancel }) => {
    if (!sure) {
      cancel();
      dialog.open();
      return;
    }
    sure = false;
    busy = true;
    return async ({ update }) => {
      await update();
      busy = false;
    };
  })}
>
  {#each Object.entries(fields) as [name, value] (name)}
    <input type="hidden" {name} {value} />
  {/each}
  <Button type="submit" variant={danger ? "danger" : "secondary"} small {busy} aria-label={label}>
    {button}
  </Button>
</form>
<Confirm
  bind:this={dialog}
  {title}
  {confirm}
  onconfirm={() => {
    sure = true;
    form.requestSubmit();
  }}
  {children}
/>
