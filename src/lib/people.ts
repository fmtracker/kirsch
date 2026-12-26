/** Someone as they appear next to something. */
export type Person = { username: string; display_name: string | null; avatar: string | null };

export const nameOf = (person: Pick<Person, "username" | "display_name">) =>
  person.display_name ?? person.username;

/** Where this site serves an image that femme names by its own path. */
export const ownImage = (path: string) => path.replace(/^\/v1/, "");
