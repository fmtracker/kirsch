<script lang="ts">
  import Head from "#lib/components/Head.svelte";
  import Notice from "#lib/components/Notice.svelte";
  import Stat from "#lib/components/Stat.svelte";

  let { data } = $props();

  const overview = $derived(data.overview);
  const listeners = $derived([
    { label: "Users", value: overview.users },
    { label: "New users", value: overview.new_users, note: "In 7 days" },
    { label: "Active users", value: overview.active_users, note: "With a play in 7 days" },
    { label: "Suspended", value: overview.suspended },
    { label: "Listening now", value: overview.listening_now },
    { label: "Plays today", value: overview.plays_day, note: "In 24 hours" },
    { label: "Plays this week", value: overview.plays_week, note: "In 7 days" },
  ]);
  const work = $derived([
    { label: "Tracks to look up", value: overview.lookups_waiting, note: "At MusicBrainz" },
    { label: "Imports to finish", value: overview.imports_waiting },
    { label: "Failed imports", value: overview.imports_failed },
    { label: "Connections", value: overview.connections, note: "To accounts elsewhere" },
    { label: "Failing connections", value: overview.connections_failing },
    {
      label: "Database",
      value: Math.round(overview.database_bytes / (1024 * 1024)),
      unit: "\u00a0MB",
    },
  ]);
  const environment = $derived([
    {
      name: "Key for connections",
      set: overview.environment.connections_key,
      text: "Without it nobody can connect an account elsewhere",
    },
    {
      name: "Bucket",
      set: overview.environment.bucket,
      text: "Keeps pictures outside of the database",
    },
    {
      name: "MusicBrainz mirror",
      set: overview.environment.musicbrainz_mirror,
      text: "Without it lookups go to the public server, which is slow",
    },
    {
      name: "Address of the API",
      set: overview.environment.public_url,
      text: "Without it the answers to Last.fm players have no pictures or links",
    },
    {
      name: "Address of the website",
      set: overview.environment.web_url,
      text: "Needed to sign in from apps and to connect accounts elsewhere",
    },
    {
      name: "Trust in the proxy",
      set: overview.environment.trust_proxy,
      text: "Without it all visitors behind a proxy share one limit",
    },
  ]);
</script>

<Head title="Admin" description="Numbers about this server, and what needs attention." />

<h1>Admin</h1>

{#if !overview.worker_running}
  <Notice tone="error">
    The worker is not running. Imports, lookups and connections wait until it is started on the
    server.
  </Notice>
{/if}

<section class="card flex flex-col gap-6" aria-labelledby="listeners-title">
  <h2 id="listeners-title">Listeners</h2>
  <dl class="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
    {#each listeners as stat (stat.label)}<Stat {...stat} />{/each}
  </dl>
</section>

<section class="card flex flex-col gap-6" aria-labelledby="work-title">
  <h2 id="work-title">Work in the background</h2>
  <dl class="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
    <Stat label="Worker" value={overview.worker_running ? "Running" : "Stopped"} />
    {#each work as stat (stat.label)}<Stat {...stat} />{/each}
  </dl>
</section>

<section class="card flex flex-col gap-4" aria-labelledby="environment-title">
  <div>
    <h2 id="environment-title">Server</h2>
    <p class="text-small text-cloud">
      These are changed on the server, in its environment. Their values never show here.
    </p>
  </div>
  <dl class="flex flex-col gap-3">
    {#each environment as { name, set, text } (name)}
      <div class="flex items-start justify-between gap-4">
        <dt class="min-w-0">
          <span class="block text-white">{name}</span>
          <span class="block text-small text-cloud">{text}</span>
        </dt>
        <dd class={["shrink-0 text-small", set ? "text-white" : "text-smoke"]}>
          {set ? "Set" : "Not set"}
        </dd>
      </div>
    {/each}
  </dl>
</section>
