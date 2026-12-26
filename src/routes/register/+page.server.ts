import { redirectSignedIn, signIn } from "#lib/server/account.ts";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = redirectSignedIn;

export const actions: Actions = {
  default: (event) => signIn(event, "register", "/settings/players?welcome=1"),
};
