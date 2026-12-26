<script lang="ts" module>
  export const variants = {
    primary: "bg-accent text-void shadow-cta hover:opacity-90",
    secondary: "bg-graphite text-white shadow-hairline hover:bg-ash",
    white: "bg-white text-void hover:opacity-90",
    ghost: "text-white hover:bg-graphite",
    danger: "bg-graphite text-fault shadow-hairline hover:bg-ash",
  };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";

  type Props = {
    variant?: keyof typeof variants;
    busy?: boolean;
    small?: boolean;
    href?: string | undefined;
    children: Snippet;
  } & Omit<HTMLButtonAttributes & HTMLAnchorAttributes, "href">;

  let {
    variant = "secondary",
    busy = false,
    small = false,
    href,
    class: extra,
    children,
    disabled,
    type = "button",
    ...rest
  }: Props = $props();

  const classes = $derived([
    "inline-flex items-center justify-center gap-2 rounded-full text-small font-medium whitespace-nowrap",
    "disabled:cursor-default disabled:opacity-50",
    small ? "min-h-8 px-3 py-1" : "min-h-11 px-6 py-2",
    variants[variant],
    extra,
  ]);
</script>

{#if href}
  <a {href} class={classes} {...rest}>{@render children()}</a>
{:else}
  <button
    {type}
    class={classes}
    disabled={disabled || busy}
    aria-busy={busy || undefined}
    {...rest}
  >
    {@render children()}
  </button>
{/if}
