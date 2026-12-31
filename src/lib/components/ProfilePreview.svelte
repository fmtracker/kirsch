<script lang="ts">
  import type { Snippet } from "svelte";
  import { nameOf, ownImage, type Person } from "#lib/people.ts";
  import { type PictureKind, still } from "#lib/picture.ts";

  /** The top of a profile in a wide window, drawn small, with a new picture that is not saved yet. */
  type Props = {
    user: Person & Record<PictureKind, string | null>;
    /** Whether the background is blurred behind the text. */
    blur: boolean;
    kind: PictureKind;
    picture: Snippet;
  };
  let { user, blur, kind, picture }: Props = $props();

  const has = (part: PictureKind) => part === kind || user[part] !== null;
</script>

{#snippet part(name: PictureKind)}
  {#if name === kind}
    {@render picture()}
  {:else if user[name]}
    <img {@attach still()} src={ownImage(user[name])} alt="" class="size-full object-cover" />
  {/if}
{/snippet}

<figure class="flex min-w-0 flex-col gap-2">
  <figcaption class="text-small text-cloud">On your profile</figcaption>
  <!-- The sizes are those of the profile in a window 1600 pixels wide, as parts of it. -->
  <div
    class="@container relative isolate aspect-video overflow-hidden rounded-xl bg-void shadow-hairline"
    aria-hidden="true"
  >
    {#if has("background")}
      <div class="absolute inset-0 overflow-hidden">{@render part("background")}</div>
      <div
        class={["absolute inset-y-0 left-[11%] w-[78%] bg-void/85", blur && "backdrop-blur-sm"]}
      ></div>
    {/if}
    <div class="relative mx-auto flex w-[75cqw] flex-col gap-[1.25cqw] pt-[5cqw]">
      {#if has("banner")}
        <div class="relative aspect-5/1 overflow-hidden rounded-[0.75cqw]">
          {@render part("banner")}
        </div>
      {/if}
      {#if has("avatar") || has("banner")}
        <div
          class={[
            "relative grid size-[7cqw] place-items-center overflow-hidden rounded-full bg-slate text-[3cqw] font-medium text-accent",
            has("banner") && "-mt-[5cqw] ring-[0.25cqw] ring-void",
          ]}
        >
          {#if has("avatar")}{@render part("avatar")}{:else}{[...nameOf(user)][0]}{/if}
        </div>
      {/if}
      <p class="truncate text-[3cqw] leading-tight font-light text-white">{nameOf(user)}</p>
      <div class="grid h-[14cqw] grid-cols-5 gap-[1.25cqw]">
        <span class="col-span-3 rounded-[0.75cqw] bg-obsidian"></span>
        <span class="col-span-2 rounded-[0.75cqw] bg-obsidian"></span>
      </div>
    </div>
  </div>
</figure>
