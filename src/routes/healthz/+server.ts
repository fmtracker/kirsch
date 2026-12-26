import { text } from "@sveltejs/kit";

/** Says this process runs, not that femme does. */
export const GET = () => text("ok");
