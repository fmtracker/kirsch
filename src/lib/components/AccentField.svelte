<script lang="ts">
  import Play from "phosphor-svelte/lib/PlayIcon";
  import { page } from "$app/state";
  import { accentStyle, isColor, readable } from "#lib/accent.ts";
  import { ownImage } from "#lib/people.ts";
  import { colorOf } from "#lib/picture.ts";
  import ColorPicker from "./ColorPicker.svelte";

  type Props = {
    user: { banner: string | null; banner_color: string | null };
    /** `default`, `banner`, `cover`, `week` or a colour, which may be unfinished while someone types it. */
    value: string;
  };
  let { user, value = $bindable() }: Props = $props();

  const site = $derived(page.data.site);

  /** For colours nobody can know yet. */
  const rainbow = "conic-gradient(#ff8f85, #ffd166, #7ddc8a, #58bfff, #b48cff, #ff8f85)";

  const choice = $derived(
    ["default", "banner", "cover", "week"].includes(value) ? value : "custom",
  );
  /** Where the own colour starts, or was before another choice. */
  let last = $state("#ffb454");
  const custom = $derived(choice === "custom" ? value : last);

  function choose(next: string) {
    last = custom;
    value = next === "custom" ? last : next;
  }

  // A banner from before there were accents, or from another app, has no colour yet.
  let found = $state<{ banner: string; color: string } | null>(null);
  $effect(() => {
    const banner = user.banner;
    if (!banner || user.banner_color) return;
    void colorOf(ownImage(banner)).then(
      (color) => (found = { banner, color }),
      () => {},
    );
  });
  const bannerColor = $derived(
    user.banner_color ?? (found && found.banner === user.banner ? found.color : null),
  );

  const options = $derived([
    {
      value: "default",
      name: "Default",
      text: `The color of ${site.name}`,
      color: site.accent,
    },
    {
      value: "banner",
      name: "From your banner",
      text: user.banner
        ? "The color that stands out in it, also when you change it"
        : "You have no banner, so this is the default for now",
      color: bannerColor ?? site.accent,
    },
    {
      value: "cover",
      name: "From what you play",
      text: "The page takes the light of the cover and changes with every song",
      color: null,
      swatch: rainbow,
    },
    {
      value: "week",
      name: "From your week",
      text: "The page takes the light of your top albums of the last 7 days",
      color: null,
      swatch: rainbow,
    },
    {
      value: "custom",
      name: "Your own color",
      text: "Any color but pure black and white",
      color: isColor(custom) ? custom : null,
    },
  ]);
  const color = $derived(options.find((option) => option.value === choice)?.color ?? null);
  const lightened = $derived(color !== null && readable(color) !== color.toLowerCase());
</script>

<section class="card flex flex-col items-start gap-5">
  <h2>Accent color</h2>
  <fieldset class="flex w-full flex-col gap-2">
    <legend class="mb-3 text-small text-cloud">
      For links, charts and buttons on your profile, as everyone sees it.
    </legend>
    {#each options as option (option.value)}
      <label
        class="flex cursor-pointer items-center gap-3 rounded-lg p-3 has-checked:bg-graphite hover:bg-graphite has-focus-visible:outline-2 has-focus-visible:outline-accent"
      >
        <input
          type="radio"
          name="accent"
          value={option.value}
          checked={choice === option.value}
          onchange={() => choose(option.value)}
          class="sr-only"
        />
        <span
          class={[
            "size-8 shrink-0 rounded-full shadow-hairline",
            choice === option.value && "ring-2 ring-white ring-offset-2 ring-offset-graphite",
          ]}
          style:background={option.swatch ?? (option.color ? readable(option.color) : "none")}
          aria-hidden="true"
        ></span>
        <span class="min-w-0">
          <span class="block font-medium text-white">{option.name}</span>
          <span class="block text-small text-cloud">{option.text}</span>
        </span>
      </label>
    {/each}
  </fieldset>
  {#if bannerColor}<input type="hidden" name="banner_color" value={bannerColor} />{/if}
  {#if choice === "custom"}<ColorPicker name="custom" bind:value />{/if}

  {#if color}
    <div class="flex w-full flex-col gap-2">
      <div
        class="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg bg-void p-4"
        style={accentStyle(color)}
        data-testid="accent-preview"
      >
        <span
          class="flex size-10 items-center justify-center rounded-full bg-slate font-medium text-accent"
          aria-hidden="true"
        >
          A
        </span>
        <span class="text-small text-accent">A link</span>
        <span
          class="inline-flex min-h-8 items-center gap-2 rounded-full bg-accent px-3 text-small font-medium text-void"
        >
          <Play weight="fill" size={16} aria-hidden="true" />A button
        </span>
        <span class="h-1 min-w-24 flex-1 rounded-full bg-graphite" aria-hidden="true">
          <span class="block h-full w-2/3 rounded-full bg-accent"></span>
        </span>
      </div>
      {#if lightened}
        <p class="text-caption text-smoke">
          Shown a little lighter than you chose, so that text in it can be read.
        </p>
      {/if}
    </div>
  {/if}
</section>
