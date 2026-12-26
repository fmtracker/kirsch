/** What an app may do, in words. Every app can see who approved it. */
export function permissions(scope: string): string[] {
  const asked = new Set(scope.split(" "));
  return [
    "See your username and public profile",
    ...(asked.has("scrobble") ? ["Add plays, love music and set your covers"] : []),
    ...(asked.has("read:private")
      ? ["Read your plays and stats, even if your profile is private"]
      : []),
  ];
}
