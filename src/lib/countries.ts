/** What someone can choose as their country, as femme knows them. Each has its flag in `static/flags`. */
export const countryCodes = (
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP " +
  "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ " +
  "NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW " +
  "SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ " +
  "UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW"
).split(" ");

/** Made when a name is first asked for: it is slow to make, and every page loads this file. */
let regions: Intl.DisplayNames | undefined;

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
  if (offMap[code] || !/^[A-Z]{2}$/.test(code)) return offMap[code] ?? code;
  regions ??= new Intl.DisplayNames("en", { type: "region" });
  return regions.of(code) ?? code;
}

/** For a list to choose from, by name. Made on the server, as a browser may know a country by another name. */
export const countryOptions = () =>
  countryCodes
    .map((value) => ({ value, name: countryName(value) }))
    .toSorted((a, b) => a.name.localeCompare(b.name, "en"));
