<script lang="ts">
  import UserPlus from "@tabler/icons-svelte-runes/icons/user-plus";
  import UserMinus from "@tabler/icons-svelte-runes/icons/user-minus";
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
    {#if follows}
      <UserMinus size={16} aria-hidden="true" />Unfollow
    {:else}
      <UserPlus size={16} aria-hidden="true" />Follow
    {/if}
  </Button>
  {#if error}<span class="text-caption text-fault" role="alert">{error}</span>{/if}
</span>
