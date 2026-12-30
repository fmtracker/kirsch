<script lang="ts">
  import { nameOf, ownImage, type Person } from "#lib/people.ts";
  import { still } from "#lib/picture.ts";

  /** Decoration: the name always stands next to it. */
  type Props = { person: Person; size: number; class?: string };
  let { person, size, class: extra }: Props = $props();
</script>

<span
  class={[
    "inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate font-medium text-accent uppercase select-none",
    extra,
  ]}
  style:width="{size}px"
  style:font-size="{Math.round(size * 0.42)}px"
  aria-hidden="true"
  data-person={person.username}
>
  {#if person.avatar}
    <img
      {@attach still()}
      loading={size > 56 ? "eager" : "lazy"}
      src={ownImage(person.avatar)}
      alt=""
      width={size}
      height={size}
      decoding="async"
      class="h-full w-full object-cover"
    />
  {:else}
    {[...nameOf(person)][0]}
  {/if}
</span>
