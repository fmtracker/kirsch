import { requireAdmin } from "#lib/server/admin.ts";
import type { LayoutServerLoad } from "./$types";

export const load: LayoutServerLoad = async (event) => ({
  role: (await requireAdmin(event, "moderator")).role,
});
