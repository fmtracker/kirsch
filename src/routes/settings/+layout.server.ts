import { requireUser } from "#lib/server/session.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async (event) => ({ user: await requireUser(event) });
