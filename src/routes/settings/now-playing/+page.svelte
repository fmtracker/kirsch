<script lang="ts">
  import { enhance } from "$app/forms";
  import ColorPicker from "#lib/components/ColorPicker.svelte";
  import Head from "#lib/components/Head.svelte";
  import NowPlayingCard from "#lib/components/NowPlayingCard.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import Select from "#lib/components/Select.svelte";
  import { accentStyle, isColor } from "#lib/accent.ts";
  import { Draft } from "#lib/draft.svelte.ts";
  import { colorFrom } from "#lib/living.svelte.ts";
  import { ownImage } from "#lib/people.ts";
  import { still } from "#lib/picture.ts";
  import { fontAddress, fontStyle, googleFont, themeData } from "#lib/theme.ts";

  let { data } = $props();

  const draft = new Draft(() => data.user.widget);
  const now = $derived(draft.now);
  const custom = $derived(now.color !== "cover" && now.color !== "accent");
  // The colour of the profile, which can come from covers.
  const living = colorFrom(() => data.covers);
  const accent = $derived(data.accent ?? living.current);
  const own = $derived(accent ?? data.site.accent);
  const color = $derived(custom && !isColor(now.color) ? own : now.color);
  const font = $derived(googleFont(data.theme));
</script>

<Head title="Now playing" description="How your profile shows what you are playing." />

<svelte:head>
  {#if font}<link rel="stylesheet" href={fontAddress(font)} />{/if}
</svelte:head>

<h1>Now playing</h1>
<p>How your profile shows what you are playing.</p>

<form method="POST" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
  <section class="card flex flex-col gap-4" aria-labelledby="preview-title">
    <h2 id="preview-title">Preview</h2>
    {#if data.sample}
      <div
        class="themed preview rounded-xl p-5"
        style={[accentStyle(accent), fontStyle(data.theme)].filter(Boolean).join("; ")}
        {...themeData(data.theme)}
      >
        {#if data.user.background}
          <!-- Under the same shade as on the profile. -->
          <img
            {@attach still()}
            src={ownImage(data.user.background)}
            alt=""
            class="absolute inset-0 -z-10 size-full object-cover"
          />
          <div
            class={[
              "absolute inset-0 -z-10 bg-void/85",
              data.user.background_blur && "backdrop-blur-xl",
            ]}
          ></div>
        {/if}
        <NowPlayingCard
          play={data.sample}
          widget={{ ...now, color }}
          {accent}
          class="w-full max-w-84"
        />
      </div>
    {:else}
      <p class="text-small text-cloud">It shows here once you have played something.</p>
    {/if}
  </section>

  <section class="card flex flex-col gap-5">
    <h2>Look</h2>
    <Select
      label="Color"
      name="color"
      options={[
        { value: "cover", name: "From the cover" },
        { value: "accent", name: "Your accent color" },
        { value: "custom", name: "Your own color" },
      ]}
      bind:value={
        () => (custom ? "custom" : now.color),
        (value) => (draft.changes.color = value === "custom" ? own : value)
      }
    />
    {#if custom}
      <ColorPicker
        name="custom"
        bind:value={() => now.color, (value) => (draft.changes.color = value)}
      />
    {/if}
    <Select
      label="Visualizer"
      name="visualizer"
      options={[
        { value: "bars", name: "Bars" },
        { value: "mirror", name: "Mirrored bars" },
        { value: "blocks", name: "Blocks" },
        { value: "dots", name: "Dots" },
        { value: "wave", name: "Wave" },
        { value: "rings", name: "Rings" },
        { value: "none", name: "None" },
      ]}
      bind:value={() => now.visualizer, (value) => (draft.changes.visualizer = value)}
    />
    <Select
      label="Background"
      name="background"
      options={[
        { value: "moving", name: "Moving light" },
        { value: "still", name: "Still light" },
        { value: "none", name: "Plain" },
      ]}
      bind:value={() => now.background, (value) => (draft.changes.background = value)}
    />
    <label class="flex items-center gap-3 text-white">
      <input
        type="checkbox"
        role="switch"
        name="cover"
        bind:checked={() => now.cover, (value) => (draft.changes.cover = value)}
      />
      Show the cover
    </label>
    <label class="flex items-center gap-3 text-white">
      <input
        type="checkbox"
        role="switch"
        name="client"
        bind:checked={() => now.client, (value) => (draft.changes.client = value)}
      />
      Show which player you use
    </label>
  </section>

  <section class="card flex flex-col gap-3">
    <h2>Visibility</h2>
    <Select
      label="Who sees it"
      name="visibility"
      options={[
        { value: "everyone", name: "Everyone" },
        { value: "me", name: "Only you" },
      ]}
      bind:value={() => now.visibility, (value) => (draft.changes.visibility = value)}
    />
    <p class="text-small text-cloud">
      With "Only you", apps cannot read it for others either. A play still shows in your history
      once it counts.
    </p>
  </section>
  <SaveBar {draft} />
</form>
