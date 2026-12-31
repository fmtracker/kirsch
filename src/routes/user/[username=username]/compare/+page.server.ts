import { compare } from "#lib/compare.ts";
import { parsePeriod, rangeOf } from "#lib/period.ts";
import { FemmeError } from "#lib/server/femme/client.ts";
import type { PageServerLoad } from "./$types";

/** femme's longest page of a top list. */
const depth = 200;

export const load: PageServerLoad = async ({ params, url, locals, depends }) => {
  depends("app:tz");
  const { femme, timeZone } = locals;
  const period = parsePeriod(url.searchParams.get("period"), "all");
  const same = (name: string) => name.toLowerCase() === params.username.toLowerCase();
  const typed = url.searchParams.get("with")?.trim() ?? "";
  const user = typed ? null : await locals.getUser();
  const asked = typed || (user && !same(user.username) ? user.username : "");
  const nobody = { period, depth, asked, other: null, result: null };
  if (!asked) return { ...nobody, problem: null };
  if (same(asked)) return { ...nobody, problem: "That is the same person. Choose someone else." };

  const range = { ...rangeOf(period, Math.floor(Date.now() / 1000)), tz: timeZone, limit: depth };
  const [left, right] = await Promise.all([
    femme.top(params.username, "artists", range),
    Promise.all([user ?? femme.getProfile(asked), femme.top(asked, "artists", range)]).catch(
      (error: unknown) => {
        // femme says 400 to a name nobody can have. A private profile looks like a missing one.
        if (error instanceof FemmeError && (error.status === 404 || error.status === 400))
          return null;
        throw error;
      },
    ),
  ]);
  if (!right) return { ...nobody, problem: `There is no public profile called ${asked}.` };
  const [profile, top] = right;
  const { shared, only } = compare(left.items, top.items);
  return {
    period,
    depth,
    asked: profile.username,
    other: profile.username,
    problem: null,
    result: {
      common: shared.length,
      shared: shared.slice(0, 50),
      only: [only[0].slice(0, 10), only[1].slice(0, 10)] as const,
      empty: [left.items.length === 0, top.items.length === 0] as const,
    },
  };
};
