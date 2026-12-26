<script lang="ts" generics="Value extends string">
  import Check from "@tabler/icons-svelte-runes/icons/check";
  import ChevronDown from "@tabler/icons-svelte-runes/icons/chevron-down";

  type Props = {
    label: string;
    name: string;
    options: { value: Value; name: string }[];
    value: Value;
  };
  let { label, name, options, value = $bindable() }: Props = $props();

  const id = $props.id();
  let button: HTMLButtonElement;
  let popup: HTMLElement;
  let open = $state(false);
  let active = $state(0);

  const chosen = $derived(options.findIndex((option) => option.value === value));

  function choose(index: number) {
    const option = options[index];
    if (option) value = option.value;
    popup.hidePopover();
  }

  // The focus stays on the button; `active` is the option the keyboard is on.
  function onkeydown(event: KeyboardEvent) {
    const last = options.length - 1;
    const letter =
      event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey
        ? options.findIndex((option) =>
            option.name.toLowerCase().startsWith(event.key.toLowerCase()),
          )
        : -1;
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        // A click, unlike showPopover, also ties the list to the button's place.
        button.click();
      } else if (letter >= 0) choose(letter);
      return;
    }
    if (event.key === "ArrowDown") active = Math.min(last, active + 1);
    else if (event.key === "ArrowUp") active = Math.max(0, active - 1);
    else if (event.key === "Home") active = 0;
    else if (event.key === "End") active = last;
    else if (letter >= 0) active = letter;
    else if (event.key === "Enter" || event.key === " ") choose(active);
    else {
      if (event.key === "Tab") choose(active);
      return;
    }
    event.preventDefault();
  }
</script>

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
    {options[chosen]?.name}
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
    class="popup w-[anchor-size(width)] [position-area:bottom]"
    ontoggle={(event) => {
      open = event.newState === "open";
      active = Math.max(0, chosen);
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
        {option.name}
        {#if index === chosen}<Check size={16} class="text-accent" aria-hidden="true" />{/if}
      </li>
    {/each}
  </ul>
</div>
