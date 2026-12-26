<script lang="ts">
  import Trash from "@tabler/icons-svelte-runes/icons/trash";
  import { refreshAll } from "$app/navigation";
  import { plural } from "#lib/format.ts";
  import Button from "./Button.svelte";
  import Confirm from "./Confirm.svelte";

  type Props = { kind: "artist" | "album" | "track"; id: number; plays: number; name: string };
  let { kind, id, plays, name }: Props = $props();

  let confirm = $state<Confirm>();

  async function remove() {
    const response = await fetch(`/api/scrobbles?${kind}=${id}`, { method: "DELETE" }).catch(
      () => null,
    );
    if (!response?.ok) {
      const answer: { message?: string } | null = await response?.json().catch(() => null);
      throw new Error(answer?.message ?? "Could not reach fmtracker");
    }
    await refreshAll();
  }
</script>

<Button variant="danger" small onclick={() => confirm?.open()}>
  <Trash size={16} aria-hidden="true" />Delete all my plays of this
</Button>
<Confirm
  bind:this={confirm}
  title="Delete {plural(plays, 'play')}?"
  confirm="Delete"
  word="delete"
  onconfirm={remove}
>
  Every play of {name} leaves your history for good.
</Confirm>
