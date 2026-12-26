<script lang="ts">
  import { refreshAll } from "$app/navigation";
  import { call, messageOf } from "#lib/api.ts";
  import Button from "./Button.svelte";

  type Props = { username: string; name: string; follows: boolean };
  let { username, name, follows }: Props = $props();

  let busy = $state(false);
  let error = $state("");

  async function toggle() {
    busy = true;
    error = "";
    try {
      await call(follows ? "DELETE" : "PUT", `/api/following/${username}`);
      await refreshAll();
    } catch (cause) {
      error = messageOf(cause);
    } finally {
      busy = false;
    }
  }
</script>

<span class="inline-flex items-center gap-2">
  <Button
    small
    variant={follows ? "secondary" : "primary"}
    {busy}
    onclick={toggle}
    aria-label="{follows ? 'Unfollow' : 'Follow'} {name}"
  >
    {follows ? "Unfollow" : "Follow"}
  </Button>
  {#if error}<span class="text-caption text-fault" role="alert">{error}</span>{/if}
</span>
