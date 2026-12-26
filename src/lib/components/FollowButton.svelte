<script lang="ts">
  import UserCheck from "@tabler/icons-svelte-runes/icons/user-check";
  import UserMinus from "@tabler/icons-svelte-runes/icons/user-minus";
  import UserPlus from "@tabler/icons-svelte-runes/icons/user-plus";
  import Users from "@tabler/icons-svelte-runes/icons/users";
  import { tick } from "svelte";
  import { refreshAll } from "$app/navigation";
  import { call, messageOf } from "#lib/api.ts";
  import Button from "./Button.svelte";

  type Props = {
    username: string;
    name: string;
    follows: boolean;
    followedBy: boolean;
    /** For what the page's own data does not cover. */
    onchange?: () => Promise<void>;
  };
  /** Says how the visitor and this person follow each other, and changes the visitor's side of it. */
  let { username, name, follows, followedBy, onchange }: Props = $props();

  let busy = $state(false);
  let error = $state("");
  /** The button is pointed at, so it says what it would do. Not right after it was used. */
  let pointed = $state(false);

  const bonds = {
    none: { text: "Follow", icon: UserPlus },
    followedBy: { text: "Follow back", icon: UserPlus },
    follows: { text: "Following", icon: UserCheck },
    friends: { text: "Friends", icon: Users },
  };
  const bond = $derived(
    bonds[follows ? (followedBy ? "friends" : "follows") : followedBy ? "followedBy" : "none"],
  );
  const leaving = $derived(follows && pointed);

  async function toggle() {
    const focused = document.activeElement;
    busy = true;
    error = "";
    try {
      await call(follows ? "DELETE" : "PUT", `/api/following/${username}`);
      await Promise.all([onchange?.(), refreshAll()]);
    } catch (cause) {
      error = messageOf(cause);
    } finally {
      busy = false;
      await tick();
      // A busy button is disabled, which takes the keyboard's place on the page away.
      if (document.activeElement === document.body && focused instanceof HTMLElement) {
        focused.focus({ preventScroll: true });
      }
      pointed = false;
    }
  }

  function press(event: MouseEvent) {
    // A finger cannot point first, so its first tap only asks.
    const touch = event instanceof PointerEvent && event.pointerType === "touch";
    if (touch && follows && !pointed) pointed = true;
    else void toggle();
  }
</script>

<span class="inline-flex items-center gap-2">
  <Button
    small
    variant={leaving ? "danger" : follows ? "secondary" : "primary"}
    {busy}
    onclick={press}
    onpointerenter={(event) => {
      if (event.pointerType !== "touch") pointed = true;
    }}
    onpointerleave={(event) => {
      if (event.pointerType !== "touch") pointed = false;
    }}
    onfocus={(event) => {
      if (event.currentTarget.matches(":focus-visible")) pointed = true;
    }}
    onblur={() => (pointed = false)}
    aria-label={follows ? `${bond.text}. Unfollow ${name}` : `${bond.text}: ${name}`}
  >
    <!-- Both texts lie in one place, so that the button keeps its width. -->
    <span class="grid justify-items-center">
      <span class={["col-start-1 row-start-1 flex items-center gap-2", leaving && "invisible"]}>
        <bond.icon size={16} aria-hidden="true" />{bond.text}
      </span>
      {#if follows}
        <span class={["col-start-1 row-start-1 flex items-center gap-2", !leaving && "invisible"]}>
          <UserMinus size={16} aria-hidden="true" />Unfollow
        </span>
      {/if}
    </span>
  </Button>
  {#if error}<span class="text-caption text-fault" role="alert">{error}</span>{/if}
</span>
