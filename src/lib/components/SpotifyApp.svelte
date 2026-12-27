<script lang="ts">
  import Copy from "./Copy.svelte";

  /** How someone makes the app at Spotify that their plays are read through. */
  let { redirectUri }: { redirectUri: string } = $props();
</script>

<p class="text-small text-cloud">
  What you play on Spotify is counted here by itself, from now on. If you already scrobble Spotify
  another way, turn that off.
</p>
<p class="text-small text-cloud">
  Spotify only lets small sites in through an app of your own. Making one takes a few minutes and
  needs Spotify Premium. Without Premium, use <a class="link" href="/settings/players">a player</a>.
</p>
<ol class="flex w-full list-decimal flex-col gap-3 pl-5 text-small text-cloud">
  <li>
    Open
    <a class="link" href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">
      Spotify's dashboard
    </a>, sign in and choose <strong class="font-medium text-white">Create app</strong>.
  </li>
  <li>
    Give it any name and description, and add this as its
    <strong class="font-medium text-white">Redirect URI</strong>:
    <span class="mt-2 block"><Copy value={redirectUri} label="the redirect URI" /></span>
  </li>
  <li>
    Save it, and copy its <strong class="font-medium text-white">Client ID</strong> into the field
    below. Never give anyone the client secret. We do not need it.
  </li>
</ol>
<p class="text-small text-smoke">
  We only ask to see what you played recently. We cannot play music, change your playlists or see
  your password. As we read Spotify's rules, they do not allow this: people have to keep their app
  to themselves, and nobody may make statistics of what is played. Spotify could close your app
  because of it, so decide for yourself.
</p>
