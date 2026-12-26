import type Heart from "@tabler/icons-svelte-runes/icons/heart";
import type { Component, ComponentProps } from "svelte";

type Props = Omit<ComponentProps<typeof Heart>, "class">;

/** One of Tabler's icons. Their `class` must be a string: a list would be joined with commas. */
export type Icon = Component<Props & { class?: string }>;

/** An icon of something that can be current, which fills it. */
export type Mark = { outline: Icon; filled: Icon };
