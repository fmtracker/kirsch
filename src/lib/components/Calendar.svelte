<script lang="ts">
  import ChevronLeft from "@tabler/icons-svelte-runes/icons/chevron-left";
  import ChevronRight from "@tabler/icons-svelte-runes/icons/chevron-right";
  import ChevronsLeft from "@tabler/icons-svelte-runes/icons/chevrons-left";
  import ChevronsRight from "@tabler/icons-svelte-runes/icons/chevrons-right";
  import { tick, untrack } from "svelte";
  import { addDays, addMonths, weekday, weeksOf } from "#lib/calendar.ts";
  import { dateFormat } from "#lib/format.ts";

  type Props = {
    value: string | null;
    /** Today, the last date that can be picked. */
    max: string;
    onpick: (date: string) => void;
  };
  let { value, max, onpick }: Props = $props();

  // The one day Tab reaches. The month shown is always the one it is in.
  let day = $state(untrack(() => (value && value <= max ? value : max)));
  let grid: HTMLElement;

  const weeks = $derived(weeksOf(day));
  const write = (date: string, options: Intl.DateTimeFormatOptions) =>
    dateFormat("UTC", options).format(new Date(`${date}T00:00:00Z`));

  const go = (to: string) => {
    day = to > max ? max : to;
  };

  async function onkeydown(event: KeyboardEvent) {
    const months = event.shiftKey ? 12 : 1;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekday(day)),
      End: () => addDays(day, 6 - weekday(day)),
      PageUp: () => addMonths(day, -months),
      PageDown: () => addMonths(day, months),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    go(move());
    await tick();
    focusDay();
  }

  const focusDay = () => grid.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
</script>

{#snippet step(name: string, months: number, Icon: typeof ChevronLeft)}
  <button
    type="button"
    aria-label={name}
    disabled={months > 0 && day.slice(0, 7) >= max.slice(0, 7)}
    class="inline-flex size-9 items-center justify-center rounded-full text-cloud hover:bg-ash hover:text-white disabled:pointer-events-none disabled:opacity-30"
    onclick={() => go(addMonths(day, months))}
  >
    <Icon size={18} aria-hidden="true" />
  </button>
{/snippet}

<div class="p-2">
  <div class="flex items-center">
    {@render step("Previous year", -12, ChevronsLeft)}
    {@render step("Previous month", -1, ChevronLeft)}
    <p class="flex-1 text-center text-small font-medium text-white" aria-live="polite">
      {write(day, { month: "long", year: "numeric" })}
    </p>
    {@render step("Next month", 1, ChevronRight)}
    {@render step("Next year", 12, ChevronsRight)}
  </div>
  <table
    bind:this={grid}
    class="mt-1"
    role="grid"
    aria-label={write(day, { month: "long", year: "numeric" })}
    {onkeydown}
    {@attach () => focusDay()}
  >
    <thead>
      <tr>
        {#each weeks[0] ?? [] as date (weekday(date))}
          <th scope="col" class="h-8 text-caption font-normal text-smoke">
            <span aria-hidden="true">{write(date, { weekday: "short" }).slice(0, 2)}</span>
            <span class="sr-only">{write(date, { weekday: "long" })}</span>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each weeks as week (week[0])}
        <tr>
          {#each week as date (date)}
            <td class="p-0" role="gridcell" aria-selected={date === value}>
              <button
                type="button"
                tabindex={date === day ? 0 : -1}
                disabled={date > max}
                aria-label={write(date, { dateStyle: "full" })}
                aria-current={date === max ? "date" : undefined}
                class={[
                  "size-9 rounded-full text-small tabular-nums disabled:pointer-events-none disabled:opacity-30",
                  date === value
                    ? "bg-accent font-medium text-void"
                    : date.slice(0, 7) !== day.slice(0, 7)
                      ? "text-fog hover:bg-ash"
                      : date === max
                        ? "text-accent hover:bg-ash"
                        : "text-white hover:bg-ash",
                ]}
                onclick={() => onpick(date)}
              >
                {Number(date.slice(8))}
              </button>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
