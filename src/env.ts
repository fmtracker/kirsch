import { building } from "$app/env";
import { defineEnvVars } from "@sveltejs/kit/env";

/** A base URL without a trailing slash; only the build may go without it. */
const baseUrl = (name: string) => (value: string | undefined) => {
  if (!value) {
    if (building) return "";
    throw new Error(`${name} is not set`);
  }
  if (!URL.canParse(value) || value.endsWith("/"))
    throw new Error(`${name} must be a URL without a trailing slash`);
  return value;
};

export const variables = defineEnvVars({
  FEMME_API_URL: {
    schema: baseUrl("FEMME_API_URL"),
    description: "Where the server reaches femme",
  },
  PUBLIC_API_URL: {
    public: true,
    schema: baseUrl("PUBLIC_API_URL"),
    description: "Where players reach femme",
  },
});
