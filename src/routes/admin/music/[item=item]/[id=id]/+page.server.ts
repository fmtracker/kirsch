import { fail, redirect } from "@sveltejs/kit";
import { duration as written } from "#lib/format.ts";
import { changedFields, requireAdmin } from "#lib/server/admin.ts";
import { forgetArt } from "#lib/server/art.ts";
import { attempt, field } from "#lib/server/attempt.ts";
import { type Femme, FemmeError, type Item } from "#lib/server/femme/client.ts";
import type { AdminItem } from "#lib/server/femme/schemas.ts";
import type { Actions, PageServerLoad, RequestEvent } from "./$types";

/** What the form shows, by the name of the field. */
function valuesOf(item: AdminItem): Record<string, string> {
  return {
    ...("name" in item ? { name: item.name, country: item.country ?? "" } : { title: item.title }),
    ...("release_year" in item ? { release_year: String(item.release_year ?? "") } : {}),
    ...("duration_ms" in item
      ? { duration: item.duration_ms === null ? "" : written(item.duration_ms) }
      : {}),
    ...("genres" in item ? { genres: item.genres.join(", ") } : {}),
    mbid: item.mbid ?? "",
  };
}

const summaryOf = (item: AdminItem) => ({
  id: item.id,
  name: "name" in item ? item.name : item.title,
  artist: "artist" in item ? item.artist : undefined,
});

/** What an item can go into, found by name or id. Albums and tracks stay with their artist. */
async function targets(femme: Femme, kind: Item, item: AdminItem, q: string) {
  const [found, byId] = await Promise.all([
    femme.search(q, { kind, limit: 50 }),
    /^[1-9]\d{0,14}$/.test(q)
      ? femme.adminItem(kind, Number(q)).catch((error: unknown) => {
          if (error instanceof FemmeError && error.status === 404) return null;
          throw error;
        })
      : null,
  ]);
  const artist = summaryOf(item).artist?.id;
  const others = (found[kind] ?? []).filter(({ id }) => id !== byId?.id);
  return [...(byId ? [summaryOf(byId)] : []), ...others].filter(
    (other) => other.id !== item.id && other.artist?.id === artist,
  );
}

export const load: PageServerLoad = async (event) => {
  await requireAdmin(event, "owner");
  const { femme } = event.locals;
  const { item: kind, id } = event.params;
  const item = await femme.adminItem(kind, id);
  // It was merged into another one.
  if (item.id !== id) redirect(303, `/admin/music/${kind}/${item.id}`);
  const into = event.url.searchParams.get("into")?.trim().slice(0, 200) ?? "";
  const refetch = kind !== "tracks" && event.url.searchParams.has("refetch");
  return {
    kind,
    item,
    ...summaryOf(item),
    values: valuesOf(item),
    into,
    targets: into ? await targets(femme, kind, item, into) : null,
    found: refetch ? (await femme.findItemPictures(kind, id)).items : null,
    now: Date.now(),
  };
};

/** Changes the picture and says so. */
async function changePicture(
  event: RequestEvent,
  done: string,
  work: (kind: "artists" | "albums", id: number) => Promise<void>,
) {
  const { item: kind, id } = event.params;
  if (kind === "tracks") return fail(400, { of: "picture", message: "Tracks have no picture" });
  return attempt(
    async () => {
      await work(kind, id);
      forgetArt(kind, id);
      return { of: "picture", done };
    },
    { of: "picture" },
  );
}

export const actions: Actions = {
  edit: async (event) => {
    await requireAdmin(event, "owner");
    const { item: kind, id } = event.params;
    const { release_year, duration, genres, ...texts } = changedFields(
      await event.request.formData(),
    );
    if (release_year && !/^\d{1,4}$/.test(release_year))
      return fail(400, { message: "Write the year like 2007" });
    if (duration && !/^(\d+:)?\d+:[0-5]\d$/.test(duration))
      return fail(400, { message: "Write the length like 3:45" });
    const result = await attempt(() =>
      event.locals.femme.adminEditItem(kind, id, {
        ...texts,
        ...(release_year === undefined ? {} : { release_year: Number(release_year) }),
        ...(duration === undefined
          ? {}
          : {
              duration_ms:
                1000 * duration.split(":").reduce((sum, part) => sum * 60 + Number(part), 0),
            }),
        ...(genres === undefined
          ? {}
          : {
              genres: genres
                .split(",")
                .map((genre) => genre.trim())
                .filter(Boolean),
            }),
      }),
    );
    // An artist with a new name is another one to femme.
    if ("id" in result && result.id !== id) redirect(303, `/admin/music/${kind}/${result.id}`);
    return result;
  },
  picture: async (event) => {
    await requireAdmin(event, "owner");
    const file = (await event.request.formData()).get("picture");
    if (!(file instanceof File) || file.size === 0)
      return fail(400, { of: "picture", message: "Choose an image" });
    if (file.size > 1024 * 1024)
      return fail(413, { of: "picture", message: "A picture is at most 1 MB" });
    const image = new Uint8Array(await file.arrayBuffer());
    return changePicture(event, "The picture is set", (kind, id) =>
      event.locals.femme.setItemPicture(kind, id, image),
    );
  },
  takePicture: async (event) => {
    await requireAdmin(event, "owner");
    const source = field(await event.request.formData(), "source");
    return changePicture(event, "The picture is set", (kind, id) =>
      event.locals.femme.takeItemPicture(kind, id, source),
    );
  },
  removePicture: async (event) => {
    await requireAdmin(event, "owner");
    return changePicture(event, "The picture is removed", (kind, id) =>
      event.locals.femme.removeItemPicture(kind, id),
    );
  },
  merge: async (event) => {
    await requireAdmin(event, "owner");
    const { item: kind, id } = event.params;
    const into = Number(field(await event.request.formData(), "into"));
    const result = await attempt(() => event.locals.femme.mergeItem(kind, id, into), {
      of: "merge",
    });
    if ("id" in result) redirect(303, `/admin/music/${kind}/${result.id}`);
    return result;
  },
  split: async (event) => {
    await requireAdmin(event, "owner");
    const other = Number(field(await event.request.formData(), "id"));
    return attempt(
      async () => {
        await event.locals.femme.splitArtist(other);
        return { of: "names", done: "The name is an artist of its own again" };
      },
      { of: "names" },
    );
  },
  lookup: async (event) => {
    await requireAdmin(event, "owner");
    const { item: kind, id } = event.params;
    if (kind === "albums") return fail(400, { of: "lookup", message: "Albums are not looked up" });
    return attempt(
      async () => {
        await event.locals.femme.lookUpItem(kind, id);
        return { of: "lookup", done: "It is looked up again soon" };
      },
      { of: "lookup" },
    );
  },
};
