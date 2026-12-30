<script lang="ts">
  import Palette from "phosphor-svelte/lib/PaletteIcon";
  import { applyAction, enhance } from "$app/forms";
  import { tip } from "#lib/tip.ts";
  import Button from "./Button.svelte";
  import Confirm from "./Confirm.svelte";

  /** Takes over the theme of a profile. */
  let { username }: { username: string } = $props();
  let busy = $state(false);
  let form = $state<HTMLFormElement>();
  let confirm = $state<Confirm>();
  let confirmed = false;
</script>

<form
  bind:this={form}
  method="POST"
  action="/settings/theme?/copy"
  class="flex"
  {@attach enhance(({ cancel }) => {
    if (!confirmed) {
      cancel();
      confirm?.open();
      return;
    }
    confirmed = false;
    busy = true;
    // This is another page than the one that does it.
    return async ({ result }) => {
      await applyAction(result);
      busy = false;
    };
  })}
>
  <input type="hidden" name="from" value={username} />
  <span class="flex" {@attach tip("Use this theme", { anchored: true })}>
    <Button type="submit" small {busy} aria-label="Use this theme">
      <Palette size={16} aria-hidden="true" />
    </Button>
  </span>
</form>
<Confirm
  bind:this={confirm}
  title="Use this theme?"
  confirm="Use theme"
  onconfirm={() => {
    confirmed = true;
    form?.requestSubmit();
  }}
>
  The font, corners, background, panels and color of your profile become those of {username}. What
  you have now is not kept.
</Confirm>
