<script lang="ts" generics="Value extends string">
  import type { Snippet } from "svelte";
  import Check from "phosphor-svelte/lib/CheckIcon";
  import ChevronDown from "phosphor-svelte/lib/CaretDownIcon";
  import Flag from "./Flag.svelte";

  type Props = {
    label: string;
    name: string;
    options: { value: Value; name: string }[];
    value: Value;
    /** The values are codes of countries, or empty for none. */
    flags?: boolean;
    /** Stands before the name of an option. */
    icon?: Snippet<[Value]>;
  };
  let { label, name, options, value = $bindable(), flags = false, icon }: Props = $props();

  const id = $props.id();
  let button: HTMLButtonElement;
  let popup: HTMLElement;
  let open = $state(false);
  let active = $state(0);

  const chosen = $derived(options.findIndex((option) => option.value === value));

  /** What was typed in a row, to find an option by more than its first letter. */
  let typed = "";
  let typedAt = 0;
  function find(event: KeyboardEvent): number {
    if (event.timeStamp - typedAt > 700) typed = "";
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || (event.key === " " && !typed))
      return -1;
    typedAt = event.timeStamp;
    typed += event.key.toLowerCase();
    return options.findIndex((option) => option.name.toLowerCase().startsWith(typed));
  }

  function point(index: number) {
    active = index;
    popup.children[index]?.scrollIntoView({ block: "nearest" });
  }

  function choose(index: number) {
    const option = options[index];
    if (option) value = option.value;
    popup.hidePopover();
  }

  // The focus stays on the button; `active` is the option the keyboard is on.
  function onkeydown(event: KeyboardEvent) {
    const last = options.length - 1;
    const letter = find(event);
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        // A click, unlike showPopover, also ties the list to the button's place.
        button.click();
      } else if (letter >= 0) {
        // A space inside a name would press the button.
        event.preventDefault();
        choose(letter);
      }
      return;
    }
    if (event.key === "ArrowDown") point(Math.min(last, active + 1));
    else if (event.key === "ArrowUp") point(Math.max(0, active - 1));
    else if (event.key === "Home") point(0);
    else if (event.key === "End") point(last);
    else if (letter >= 0) point(letter);
    else if (event.key === "Enter" || event.key === " ") choose(active);
    else {
      if (event.key === "Tab") choose(active);
      return;
    }
    event.preventDefault();
  }
</script>

{#snippet shown(option: { value: Value; name: string })}
  <span class="flex min-w-0 items-center gap-2">
    {#if flags && option.value}<Flag country={option.value} decorative />{/if}
    {@render icon?.(option.value)}
    <span class="truncate">{option.name}</span>
  </span>
{/snippet}

<div class="flex max-w-xs flex-col gap-1">
  <span id="{id}-label" class="text-small font-medium text-white">{label}</span>
  <input type="hidden" {name} {value} />
  <button
    bind:this={button}
    type="button"
    role="combobox"
    popovertarget="{id}-options"
    aria-labelledby="{id}-label"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls="{id}-options"
    aria-activedescendant={open ? `${id}-${active}` : undefined}
    class="input flex items-center justify-between gap-3 text-left"
    {onkeydown}
  >
    {#if options[chosen]}{@render shown(options[chosen])}{/if}
    <ChevronDown
      size={18}
      aria-hidden="true"
      class="text-cloud transition-transform motion-reduce:transition-none {open
        ? 'rotate-180'
        : ''}"
    />
  </button>
  <ul
    bind:this={popup}
    id="{id}-options"
    popover="auto"
    role="listbox"
    aria-labelledby="{id}-label"
    class="popup max-h-80 w-[anchor-size(width)] overflow-y-auto overscroll-contain [position-area:bottom]"
    ontoggle={(event) => {
      open = event.newState === "open";
      if (open) point(Math.max(0, chosen));
    }}
  >
    {#each options as option, index (option.value)}
      <!-- The button has the focus and takes the keys. -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li
        id="{id}-{index}"
        role="option"
        aria-selected={index === chosen}
        class={[
          "flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-small",
          index === active ? "bg-ash text-white" : "text-silver",
        ]}
        onpointermove={() => (active = index)}
        onclick={() => choose(index)}
      >
        {@render shown(option)}
        {#if index === chosen}
          <Check weight="bold" size={16} class="text-accent" aria-hidden="true" />
        {/if}
      </li>
    {/each}
  </ul>
</div>
