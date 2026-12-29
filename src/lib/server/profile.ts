import type { Profile } from "./femme/schemas.ts";

const asked = new WeakMap<App.Locals, Map<string, Promise<Profile>>>();

/** A profile, asked once per request: the frame of its pages needs it, and what is in it too. */
export function profileOf(locals: App.Locals, username: string): Promise<Profile> {
  let profiles = asked.get(locals);
  if (!profiles) asked.set(locals, (profiles = new Map()));
  let profile = profiles.get(username);
  if (!profile) profiles.set(username, (profile = locals.femme.getProfile(username)));
  return profile;
}
