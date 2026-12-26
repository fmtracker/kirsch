<script lang="ts">
  import type { Snippet } from "svelte";
  import { permissions } from "#lib/scopes.ts";
  import Button from "./Button.svelte";

  type Props = { username: string; scope: string; message?: string | undefined; children: Snippet };
  let { username, scope, message, children }: Props = $props();
</script>

<!-- A plain form post: without a script the answer redirects the whole page to the app. -->
<form method="POST" class="card flex flex-col gap-5">
  {@render children()}
  <div>
    <p class="text-small text-smoke">If you approve, it can:</p>
    <ul class="list-disc pl-5">
      {#each permissions(scope) as permission (permission)}
        <li>{permission}</li>
      {/each}
    </ul>
  </div>
  <p class="text-small text-smoke">Signed in as <span class="text-white">{username}</span></p>
  {#if message}
    <p class="text-small text-fault" role="alert">{message}</p>
  {/if}
  <div class="flex gap-3">
    <Button type="submit" name="decision" value="approve" variant="primary">Approve</Button>
    <Button type="submit" name="decision" value="deny">Deny</Button>
  </div>
</form>
