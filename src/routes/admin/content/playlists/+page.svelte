<script lang="ts">
  import { enhance } from "$app/forms";
  import { page } from "$app/state";
  import Button from "#lib/components/Button.svelte";
  import Empty from "#lib/components/Empty.svelte";
  import Field from "#lib/components/Field.svelte";
  import Head from "#lib/components/Head.svelte";
  import Time from "#lib/components/Time.svelte";
  import { plural } from "#lib/format.ts";
  import { actionHere } from "#lib/page.ts";
  import { nameOf } from "#lib/people.ts";
  import Ask from "../../Ask.svelte";
  import Older from "../../Older.svelte";
  import Result from "../../Result.svelte";

  let { data } = $props();
</script>

<Head title="Playlists" description="Playlists that everyone can see." />

<Result of="remove" />
{#if data.playlists.items.length === 0}
  <Empty>No public playlists found.</Empty>
{:else}
  <ul class="card flex flex-col gap-5" aria-label="Playlists">
    {#each data.playlists.items as playlist (playlist.id)}
      <li class="flex flex-col gap-2">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <a class="quiet-link text-white" href="/playlist/{playlist.id}">{playlist.title}</a>
            <p class="text-small text-smoke">
              By
              <a class="quiet-link text-silver" href="/admin/users/{playlist.owner.username}">
                {nameOf(playlist.owner)}
              </a>, {plural(playlist.tracks, "track")},
              <Time at={playlist.created_at} now={data.now} timeZone={data.timeZone} />
            </p>
            {#if playlist.description}
              <p class="text-small whitespace-pre-line" dir="auto">{playlist.description}</p>
            {/if}
          </div>
          <Ask
            action="remove"
            fields={{ id: playlist.id }}
            button="Remove"
            label="Remove {playlist.title}"
            title="Remove {playlist.title}?"
            confirm="Remove playlist"
          >
            The playlist of {nameOf(playlist.owner)} is removed for good, with its list of tracks.
          </Ask>
        </div>
        <details>
          <summary class="link w-fit text-small" aria-label="Edit {playlist.title}">Edit</summary>
          <form
            method="POST"
            action={actionHere(page.url, "edit")}
            class="mt-3 flex max-w-xl flex-col items-start gap-3"
            {@attach enhance(
              () =>
                ({ update }) =>
                  update({ reset: false }),
            )}
          >
            <input type="hidden" name="id" value={playlist.id} />
            <input type="hidden" name="was:title" value={playlist.title} />
            <input type="hidden" name="was:description" value={playlist.description ?? ""} />
            <Field
              label="Title"
              name="title"
              value={playlist.title}
              maxlength={100}
              autocomplete="off"
              required
            />
            <label class="flex w-full flex-col gap-1 text-small font-medium text-white">
              Description
              <textarea
                name="description"
                class="input font-normal"
                rows="3"
                maxlength={1000}
                value={playlist.description ?? ""}
              ></textarea>
            </label>
            <Button type="submit" small>Save</Button>
          </form>
        </details>
        <Result of={String(playlist.id)} />
      </li>
    {/each}
  </ul>
{/if}
<Older next={data.playlists.next} />
