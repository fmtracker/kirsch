<script lang="ts">
  import { applyAction, enhance } from "$app/forms";
  import type { Profile } from "#lib/server/femme/schemas.ts";
  import { isStandard } from "#lib/theme.ts";
  import Confirm from "./Confirm.svelte";

  /** Who made the theme of a profile, and a way to take it over. */
  type Props = { profile: Pick<Profile, "username" | "theme">; canCopy: boolean };
  let { profile, canCopy }: Props = $props();
  const { theme } = $derived(profile);
  let busy = $state(false);
  let form = $state<HTMLFormElement>();
  let confirm = $state<Confirm>();
  let confirmed = false;
</script>

{#if !isStandard(theme) && (theme.by || canCopy)}
  <form
    bind:this={form}
    method="POST"
    action="/settings/theme?/copy"
    class="flex flex-wrap gap-x-2 text-small text-cloud"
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
    {#if theme.by}
      <span>Theme by <a class="link" href="/user/{theme.by}">{theme.by}</a></span>
    {/if}
    {#if canCopy}
      <input type="hidden" name="from" value={profile.username} />
      <button type="submit" class="link" aria-disabled={busy}>Use this theme</button>
    {/if}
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
    The font, corners, background, panels and color of your profile become those of
    {profile.username}. What you have now is not kept.
  </Confirm>
{/if}
