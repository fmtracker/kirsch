<script lang="ts">
  import { enhance } from "$app/forms";
  import ColorPicker from "#lib/components/ColorPicker.svelte";
  import Head from "#lib/components/Head.svelte";
  import NowPlayingCard from "#lib/components/NowPlayingCard.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import Select from "#lib/components/Select.svelte";
  import { isColor } from "#lib/accent.ts";
  import { Draft } from "#lib/draft.svelte.ts";

  let { data } = $props();

  const draft = new Draft(() => data.user.widget);
  const now = $derived(draft.now);
  const custom = $derived(now.color !== "cover" && now.color !== "accent");
  const own = $derived(data.accent ?? data.site.accent);
  const color = $derived(custom && !isColor(now.color) ? own : now.color);
</script>

<Head title="Now playing" description="How your profile shows what you are playing." />

<h1>Now playing</h1>
<p>How your profile shows what you are playing.</p>

<form method="POST" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
  <section class="card flex flex-col gap-4" aria-labelledby="preview-title">
    <h2 id="preview-title">Preview</h2>
    {#if data.sample}
      <NowPlayingCard
        play={data.sample}
        widget={{ ...now, color }}
        accent={data.accent}
        class="w-full max-w-84"
      />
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
