<script lang="ts">
  import { fromHsv, isColor, toHsv } from "#lib/accent.ts";
  import Field from "./Field.svelte";

  /** `value` may be unfinished while someone types it. */
  let { name, value = $bindable() }: { name: string; value: string } = $props();

  // Kept apart from the value, as a grey or a black has no hue to come back to.
  let hsv = $state(toHsv(isColor(value) ? value : "#58bfff"));
  const pure = $derived(fromHsv({ h: hsv.h, s: 100, v: 100 }));
  const sliders = $derived([
    {
      key: "h" as const,
      label: "Hue",
      most: 360,
      track: "red, yellow, lime, cyan, blue, magenta, red",
    },
    {
      key: "s" as const,
      label: "Saturation",
      most: 100,
      track: `${fromHsv({ ...hsv, s: 0 })}, ${fromHsv({ ...hsv, s: 100 })}`,
    },
    { key: "v" as const, label: "Brightness", most: 100, track: `black, ${pure}` },
  ]);

  function typed(text: string) {
    value = text;
    if (isColor(text)) hsv = toHsv(text);
  }
</script>

<div class="flex w-full max-w-sm flex-col gap-4">
  {#each sliders as { key, label, most, track } (key)}
    <label class="flex flex-col gap-2 text-small text-cloud">
      {label}
      <input
        type="range"
        class="slider"
        min="0"
        max={most}
        value={hsv[key]}
        style:--track="linear-gradient(to right, {track})"
        oninput={(event) => {
          hsv[key] = event.currentTarget.valueAsNumber;
          value = fromHsv(hsv);
        }}
      />
    </label>
  {/each}
  <Field
    label="Color code"
    {name}
    bind:value={() => value, typed}
    unfit="Write it like #58bfff. Pure black and white do not work"
    pattern={"(?!#(0{6}|[fF]{6})$)#[0-9A-Fa-f]{6}"}
    maxlength={7}
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    required
  />
</div>
