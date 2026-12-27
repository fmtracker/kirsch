<script lang="ts">
  import CalendarDays from "@tabler/icons-svelte-runes/icons/calendar";
  import { dateIn } from "#lib/calendar.ts";
  import Calendar from "./Calendar.svelte";
  import Field from "./Field.svelte";

  type Props = {
    label: string;
    name: string;
    /** "2026-12-26", with `time` "2026-12-26 14:05", or empty. */
    value?: string;
    /** Today. */
    max: string;
    time?: boolean;
    hint?: string;
  };
  let { label, name, value = $bindable(""), max, time = false, hint }: Props = $props();

  const id = $props.id();
  let popup: HTMLElement;
  /** How often it was. Each time gets a new calendar, and the last one stays while it goes away. */
  let opened = $state(0);

  function pick(date: string) {
    const clock = /\d{2}:\d{2}$/.exec(value)?.[0] ?? "12:00";
    value = time ? `${date} ${clock}` : date;
    popup.hidePopover();
  }
</script>

<Field
  {label}
  {name}
  {hint}
  bind:value
  placeholder={time ? "YYYY-MM-DD HH:MM" : "YYYY-MM-DD"}
  pattern={time ? "\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}" : "\\d{4}-\\d{2}-\\d{2}"}
  unfit="Write it as {time ? '2026-12-26 14:05' : '2026-12-26'}"
  autocomplete="off"
  class="tabular-nums"
>
  {#snippet end()}
    <button
      type="button"
      popovertarget="{id}-calendar"
      aria-label="Choose a date: {label}"
      class="absolute inset-y-1 right-1 inline-flex w-10 items-center justify-center rounded-md text-cloud hover:bg-graphite hover:text-white"
    >
      <CalendarDays size={18} aria-hidden="true" />
    </button>
    <div
      bind:this={popup}
      id="{id}-calendar"
      popover="auto"
      role="dialog"
      aria-label="Choose a date"
      class="popup w-69 [position-area:bottom_span-right]"
      ontoggle={(event) => {
        if (event.newState === "open") opened += 1;
      }}
    >
      {#if opened}
        {#key opened}
          <Calendar value={dateIn(value)} {max} onpick={pick} />
        {/key}
      {/if}
    </div>
  {/snippet}
</Field>
