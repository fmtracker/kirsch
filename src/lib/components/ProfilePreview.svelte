<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { accentStyle, isColor } from "#lib/accent.ts";
  import { colorFrom } from "#lib/living.svelte.ts";
  import { nameOf, ownImage, type Person } from "#lib/people.ts";
  import { type PictureKind, still } from "#lib/picture.ts";
  import { fontAddress, fontStyle, googleFont, type Look, themeData } from "#lib/theme.ts";

  /** The top of a profile in a wide window, drawn small, with a new picture that is not saved yet. */
  type Props = {
    user: Person & Record<PictureKind, string | null> & { banner_color: string | null };
    look: Look;
    /** Whether the background is blurred behind the text. */
    blur: boolean;
    kind: PictureKind;
    picture: Snippet;
    /** What stands out in the new picture, when it is a banner. */
    color: string | null;
  };
  let { user, look, blur, kind, picture, color }: Props = $props();

  const has = (part: PictureKind) => part === kind || user[part] !== null;

  const played = $derived(
    look.accent === "cover" || look.accent === "week" ? look.covers[look.accent] : [],
  );
  const covers = colorFrom(() => {
    // A banner from before there were accents has no colour yet.
    const old = look.accent === "banner" && kind !== "banner" && !user.banner_color;
    return old && user.banner ? [ownImage(user.banner)] : played;
  });
  const accent = $derived.by(() => {
    if (isColor(look.accent)) return look.accent;
    const banner = kind === "banner" ? color : user.banner_color;
    return (look.accent === "banner" && banner) || covers.current || page.data.site.accent;
  });
  const font = $derived(googleFont(look.theme));
  /** As the radius of a panel in the stylesheet. */
  const corner = $derived({ standard: 0.75, square: 0, round: 1.75 }[look.theme.corners]);
</script>

<svelte:head>
  {#if font}<link rel="stylesheet" href={fontAddress(font)} />{/if}
</svelte:head>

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
    class={[
      "themed preview @container aspect-video rounded-[12px] shadow-hairline",
      // Lines as thin as that would melt into stripes.
      look.theme.texture === "dots" && "after:[zoom:0.4]",
    ]}
    style={[accentStyle(accent), fontStyle(look.theme), `--corner: ${corner}cqw`]
      .filter(Boolean)
      .join("; ")}
    {...themeData(look.theme)}
    aria-hidden="true"
  >
    {#if has("background")}
      <div class="absolute inset-0 -z-10 overflow-hidden">{@render part("background")}</div>
      <div
        class={[
          "absolute inset-y-0 left-[11%] -z-10 w-[78%] bg-void/85",
          blur && "backdrop-blur-sm",
        ]}
      ></div>
    {:else if played.length > 0 || has("banner")}
      <!-- As in Backdrop.svelte. A banner is stretched to its height, which nobody sees in the blur. -->
      <div
        class="absolute inset-x-0 top-0 -z-10 h-[40cqw] overflow-hidden mask-b-from-30% mask-b-to-100%"
      >
        <div
          class="relative flex aspect-5/1 origin-top scale-x-125 scale-y-200 opacity-30 blur-[3cqw] saturate-150"
        >
          {#each played as src (src)}
            <img {src} alt="" class="h-full min-w-0 flex-1 object-cover" />
          {:else}
            {@render part("banner")}
          {/each}
        </div>
      </div>
    {/if}
    <div class="relative mx-auto flex w-[75cqw] flex-col gap-[1.25cqw] pt-[5cqw]">
      {#if has("banner")}
        <div class="relative aspect-5/1 overflow-hidden rounded-(--corner)">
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
      <div class="grid grid-cols-5 gap-x-[1.25cqw] gap-y-[0.75cqw]">
        <!-- Larger than on the profile, or nobody could read them. -->
        <p class="col-span-3 flex items-baseline justify-between text-[2cqw] leading-tight">
          <span class="font-medium text-white">Last plays</span>
          <span class="text-accent">All plays</span>
        </p>
        <p class="col-span-2 text-[2cqw] leading-tight font-medium text-white">Shouts</p>
        <span class="card col-span-3 h-[12cqw] rounded-(--corner) p-0"></span>
        <span class="card col-span-2 rounded-(--corner) p-0"></span>
      </div>
    </div>
  </div>
</figure>
