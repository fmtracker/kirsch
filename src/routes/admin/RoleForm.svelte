<script lang="ts">
  import { enhance } from "$app/forms";
  import type { Snippet } from "svelte";
  import Button from "#lib/components/Button.svelte";
  import Select from "#lib/components/Select.svelte";
  import type { Role } from "#lib/server/femme/schemas.ts";

  /** Gives a role. `children` is the field for who gets it, when that is not known yet. */
  type Props = {
    username?: string;
    role: Role | null;
    button: string;
    children?: Snippet;
  };
  let { username, role, button, children }: Props = $props();

  // Of the role someone has, until another one is chosen.
  let chosen = $derived<Role | "none">(role ?? (username ? "none" : "moderator"));
</script>

<form
  method="POST"
  action="?/role"
  class="flex flex-col items-start gap-4"
  {@attach enhance(
    () =>
      ({ update }) =>
        update({ reset: username === undefined }),
  )}
>
  {#if username}<input type="hidden" name="username" value={username} />{/if}
  {@render children?.()}
  <div class="w-full">
    <Select
      label="Role"
      name="role"
      options={[
        ...(username ? [{ value: "none" as const, name: "None" }] : []),
        { value: "moderator" as const, name: "Moderator" },
        { value: "owner" as const, name: "Owner" },
      ]}
      bind:value={chosen}
    />
  </div>
  <Button type="submit" variant={username ? "secondary" : "primary"}>{button}</Button>
</form>
