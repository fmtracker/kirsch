<script lang="ts">
  import { enhance } from "$app/forms";
  import Button from "#lib/components/Button.svelte";
  import ColorPicker from "#lib/components/ColorPicker.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import Select from "#lib/components/Select.svelte";
  import { Draft } from "#lib/draft.svelte.ts";
  import { count } from "#lib/format.ts";
  import type { Setting } from "#lib/server/femme/schemas.ts";
  import { labelOf } from "./labels.ts";

  let { data } = $props();

  const id = $props.id();

  /** As a form sends it. */
  const written = (value: Setting["value"]) =>
    typeof value === "boolean" ? (value ? "on" : "") : String(value);

  const stored = $derived(
    Object.fromEntries(data.settings.map(({ key, value }) => [key, written(value)])),
  );
  const draft = new Draft<Record<string, string>>(() => stored);

  const groups = $derived(
    (["Site", "Features", "Limits", "Other"] as const)
      .map((name) => ({
        name,
        settings: data.settings.filter(({ key }) => labelOf(key).group === name),
      }))
      .filter(({ settings }) => settings.length > 0),
  );

  const choices: Record<string, string> = { info: "Information", warning: "Warning" };
  const megabytes = (bytes: number) => `${Number((bytes / (1024 * 1024)).toFixed(2))} MB`;

  function hint(setting: Setting): string {
    const parts = [labelOf(setting.key).text];
    if (setting.type === "number") {
      const bytes = setting.key.endsWith("_bytes");
      const amount = (value: number) =>
        bytes ? `${count(value)} (${megabytes(value)})` : count(value);
      if (setting.min != null && setting.max != null)
        parts.push(`From ${amount(setting.min)} to ${amount(setting.max)}.`);
      if (bytes) parts.push(`Now ${megabytes(Number(draft.now[setting.key]))}.`);
      parts.push(`Default: ${amount(setting.default)}.`);
    } else if (setting.type === "switch") {
      parts.push(`Default: ${setting.default ? "on" : "off"}.`);
    } else {
      if (setting.type === "text" && setting.max != null)
        parts.push(`Up to ${count(setting.max)} characters.`);
      if (setting.default) parts.push(`Default: ${choices[setting.default] ?? setting.default}.`);
      else parts.push("Default: empty.");
    }
    return parts.filter(Boolean).join(" ");
  }
</script>

{#snippet control(setting: Setting)}
  {const { key } = $derived(setting)}
  {const label = $derived(labelOf(key))}
  {const value = $derived(draft.now[key] ?? "")}
  {const change = (next: unknown) => (draft.changes[key] = String(next ?? ""))}
  <input type="hidden" name="was:{key}" value={stored[key]} />
  {#if setting.type === "switch"}
    <label class="flex items-start gap-3 text-small text-silver">
      <input
        type="checkbox"
        role="switch"
        name={key}
        bind:checked={() => value === "on", (on) => change(on ? "on" : "")}
      />
      <span>
        <span class="block font-medium text-white">{label.name}</span>
        {hint(setting)}
      </span>
    </label>
  {:else if setting.type === "color"}
    <fieldset class="flex flex-col gap-3">
      <legend class="mb-3 text-small font-medium text-white">
        {label.name}
        <span class="block text-caption font-normal text-smoke">{hint(setting)}</span>
      </legend>
      <ColorPicker name={key} bind:value={() => value, change} />
    </fieldset>
  {:else if setting.type === "choice"}
    <Select
      label={label.name}
      name={key}
      options={setting.choices.map((choice) => ({
        value: choice,
        name: choices[choice] ?? choice,
      }))}
      bind:value={() => value, change}
    />
    <p class="text-caption text-smoke">{hint(setting)}</p>
  {:else if "long" in label && label.long && setting.type === "text"}
    <div class="flex flex-col gap-1">
      <label for="{id}-{key}" class="text-small font-medium text-white">{label.name}</label>
      <textarea
        id="{id}-{key}"
        name={key}
        class="input"
        rows="3"
        maxlength={setting.max ?? undefined}
        aria-describedby="{id}-{key}-hint"
        bind:value={() => value, change}
      ></textarea>
      <span id="{id}-{key}-hint" class="text-caption text-smoke">{hint(setting)}</span>
    </div>
  {:else if setting.type === "number"}
    <Field
      label={label.name}
      name={key}
      type="number"
      min={setting.min ?? undefined}
      max={setting.max ?? undefined}
      step={1}
      hint={hint(setting)}
      autocomplete="off"
      required
      bind:value={() => value, change}
    />
  {:else}
    <Field
      label={label.name}
      name={key}
      maxlength={setting.max ?? undefined}
      hint={hint(setting)}
      autocomplete="off"
      required={setting.default !== ""}
      bind:value={() => value, change}
    />
  {/if}
  {#if value !== written(setting.default)}
    <Button
      small
      class="self-start"
      aria-label="Use the default for {label.name}"
      onclick={() => change(written(setting.default))}
    >
      Use the default
    </Button>
  {/if}
{/snippet}

<Head title="Site settings" description="Texts, features and limits of this server." />

<h1>Settings</h1>
<p>They work within a few seconds, without a restart.</p>

<form method="POST" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
  {#each groups as group (group.name)}
    <section class="card flex flex-col gap-6" aria-labelledby="{id}-{group.name}">
      <h2 id="{id}-{group.name}">{group.name}</h2>
      <div class={["grid gap-6", group.name === "Limits" && "lg:grid-cols-2"]}>
        {#each group.settings as setting (setting.key)}
          <div class="flex min-w-0 flex-col gap-2">{@render control(setting)}</div>
        {/each}
      </div>
    </section>
  {/each}
  <SaveBar {draft} />
</form>
