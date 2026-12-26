const regions = new Intl.DisplayNames("en", { type: "region" });

/**
 * MusicBrainz codes that are no country of today, so no map shows them. Intl knows them by a
 * successor's name or not at all.
 */
const offMap: Record<string, string> = {
  AN: "Netherlands Antilles",
  CS: "Serbia and Montenegro",
  SU: "Soviet Union",
  XC: "Czechoslovakia",
  XE: "Europe",
  XG: "East Germany",
  XW: "Worldwide",
  YU: "Yugoslavia",
};

export const isOnMap = (code: string) => !Object.hasOwn(offMap, code);

export function countryName(code: string): string {
  return offMap[code] ?? (/^[A-Z]{2}$/.test(code) ? (regions.of(code) ?? code) : code);
}
