<script lang="ts">
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
  import { accentStyle } from "#lib/accent.ts";
  import Button from "#lib/components/Button.svelte";
  import Copy from "#lib/components/Copy.svelte";
  import Head from "#lib/components/Head.svelte";
  import SaveBar from "#lib/components/SaveBar.svelte";
  import Select from "#lib/components/Select.svelte";
  import { Draft } from "#lib/draft.svelte.ts";
  import { choices, themeData } from "#lib/theme.ts";

  let { data } = $props();

  const draft = new Draft(() => {
    const { font, corners, texture, cards } = data.theme;
    return { font, corners, texture, cards };
  });
  const now = $derived(draft.now);
  const parts = ["font", "corners", "texture", "cards"] as const;

  const profile = $derived(new URL(`/user/${data.username}`, page.url.origin).href);
  const card = $derived(`${profile}/card.svg`);
  // Another address for each song and theme, as Discord keeps the picture of one it has seen.
  const version = $derived(
    [data.play, ...Object.values(data.theme), data.accent?.slice(1)].filter(Boolean).join("-"),
  );
</script>

<Head title="Theme" description="How your profile looks, and a card of what you play." />

<h1>Theme</h1>
<p>
  How <a class="link" href="/user/{data.username}">your profile</a> looks for everyone. Its color is
  under <a class="link" href="/settings/profile">Profile</a>. Whoever likes the theme can take it
  over from your profile, and theirs then names you.
</p>

<form method="POST" action="?/save" class="flex flex-col gap-5" {@attach enhance(draft.submit)}>
  <section class="card grid gap-4 sm:grid-cols-2">
    {#each parts as part (part)}
      <Select
        label={choices[part].name}
        name={part}
        options={choices[part].options as { value: string; name: string }[]}
        bind:value={() => now[part], (value) => Object.assign(draft.changes, { [part]: value })}
      />
    {/each}
    {#if data.theme.by}
      <p class="text-small text-cloud sm:col-span-2">
        Made by <a class="link" href="/user/{data.theme.by}">{data.theme.by}</a>. When you change
        it, it is yours.
      </p>
    {/if}
  </section>

  <section
    class="themed preview flex flex-col gap-4 rounded-xl p-6"
    aria-label="Preview"
    style={accentStyle(data.accent)}
    {...themeData(now)}
  >
    <h2>Top albums</h2>
    <div class="card flex items-center gap-4">
      <span class="size-14 shrink-0 rounded-lg bg-accent" aria-hidden="true"></span>
      <span class="min-w-0">
        <span class="block text-white">Homogenic</span>
        <span class="block text-small text-cloud">Björk · 60 plays</span>
        <span class="text-small text-accent">All albums</span>
      </span>
      <span class="ml-auto" inert><Button small>A button</Button></span>
    </div>
  </section>
  <SaveBar {draft} />
</form>

<section class="card flex flex-col items-start gap-4">
  <h2>Live card</h2>
  <p>
    A picture of what you play, in your theme, for a README on GitHub or a page of your own. It is
    drawn anew each time it is asked for, but GitHub and others may show an older one for some
    minutes.
  </p>
  {#if data.isPrivate}
    <p class="text-small text-cloud">Your profile is private, so nobody can see the card.</p>
  {:else}
    <img
      src="/user/{data.username}/card.svg?{version}"
      alt="What {data.username} plays"
      width="480"
      height="120"
      class="h-auto max-w-full"
    />
    <div class="flex max-w-full flex-col gap-3">
      <Copy label="Markdown" value="[![What I play]({card})]({profile})" />
      <Copy
        label="HTML"
        value={`<a href="${profile}"><img src="${card}" alt="What I play" width="480" height="120"></a>`}
      />
    </div>
    <p>
      For Discord, send this link. The picture stays as it is when you send it, so copy a new link
      here for another song. It is always in the standard font, and leaves out titles in scripts
      that font does not have, such as Japanese.
    </p>
    <Copy label="Discord" value="{profile}/card.png?{version}" />
  {/if}
</section>
