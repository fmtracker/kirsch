<script lang="ts">
  import { accentStyle } from "#lib/accent.ts";
  import { daysOf, picturesOf } from "#lib/eras.ts";
  import { plural } from "#lib/format.ts";
  import { still } from "#lib/picture.ts";
  import type { Era } from "#lib/server/femme/schemas.ts";

  /** The eras of a history as cards, each leading to its page under `base`. */
  let { eras, base }: { eras: Era[]; base: string } = $props();
</script>

<div class="@container">
  <ol class="grid gap-4 @2xl:grid-cols-2">
    {#each eras as era (era.id)}
      <li style={accentStyle(era.color)}>
        <a
          class="group relative isolate flex min-h-36 flex-col justify-end overflow-hidden rounded-xl bg-carbon p-5"
          href="{base}/era/{era.id}"
        >
          <span class="absolute inset-0 -z-20 flex" aria-hidden="true">
            {#each picturesOf(era) as src (src)}
              <img
                {@attach still()}
                {src}
                alt=""
                loading="lazy"
                class="h-full min-w-0 flex-1 object-cover transition-transform duration-500 group-hover:scale-105"
              />
            {/each}
          </span>
          <!-- Dark enough for the text on any picture. -->
          <span
            class="absolute inset-0 -z-10 bg-linear-to-t from-void/90 via-void/65 to-void/30"
            aria-hidden="true"
          ></span>
          <span class="truncate text-sub font-medium text-white">{era.title}</span>
          <span class="text-small text-silver">{daysOf(era)} · {plural(era.plays, "play")}</span>
          {#if era.color}
            <span class="absolute inset-y-0 left-0 w-1 bg-accent" aria-hidden="true"></span>
          {/if}
        </a>
      </li>
    {/each}
  </ol>
</div>
