<script lang="ts">
  import "../app.css";
  import { invalidate, onNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import { onMount } from "svelte";
  import Footer from "#lib/components/Footer.svelte";
  import Header from "#lib/components/Header.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import PersonCard from "#lib/components/PersonCard.svelte";
  import IconContext from "phosphor-svelte/lib/IconContext";
  import Toast from "#lib/components/Toast.svelte";
  import { animatePopups } from "#lib/popups.ts";

  let { data, children } = $props();

  /** What the action of a form has to say: `message` when it failed, `done` when it did not. */
  const answer = $derived(page.form as { message?: string; done?: string } | null);

  onMount(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone || document.cookie.split("; ").includes(`tz=${zone}`)) return;
    document.cookie = `tz=${zone}; path=/; max-age=31536000; samesite=lax`;
    void invalidate("app:tz");
  });

  onMount(animatePopups);

  onNavigate((navigation) => {
    if (!document.startViewTransition) return;
    // Tabs change a part of the page, and the fade would show their sliding mark twice.
    // A link that was redirected has no event, whatever its type says.
    const from = navigation.type === "link" ? navigation.event?.target : null;
    if (from instanceof Element && from.closest("[data-sveltekit-reset=false]")) return;
    return new Promise((resolve) => {
      document.startViewTransition(async () => {
        resolve();
        await navigation.complete;
      });
    });
  });
</script>

<IconContext values={{ weight: "duotone" }}>
  {#if data.site.banner}
    {const { text, link, tone } = $derived(data.site.banner)}
    <section aria-label={tone === "warning" ? "Warning" : "Announcement"}>
      <Notice tone={tone === "warning" ? "warning" : "bar"}>
        {#if link}
          <a class="wrap-anywhere underline" href={link} rel="noreferrer">{text}</a>
        {:else}
          <span class="wrap-anywhere">{text}</span>
        {/if}
      </Notice>
    </section>
  {/if}
  {#if data.hasNoPlays}
    <Notice tone="bar">
      <a class="underline" href="/settings/players">Connect a player to start counting</a>
    </Notice>
  {/if}
  <Header user={data.me} />
  <main class="page min-h-[60vh] py-6">
    {#key page.form}
      {#if answer?.message}
        <Toast text={answer.message} />
      {:else if answer?.done}
        <Toast tone="info" text={answer.done} />
      {/if}
    {/key}
    {@render children()}
  </main>
  <Footer username={data.username} />
  <PersonCard timeZone={data.timeZone} />
</IconContext>
