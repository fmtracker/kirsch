import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";
import { imageHosts } from "./src/lib/image-hosts.ts";

/** Each icon comes in six weights, and the site has three: leaving out the others keeps its scripts smaller. */
const iconWeights = {
  name: "icon-weights",
  enforce: "pre" as const,
  transform: {
    filter: { id: /phosphor-svelte\/lib\/\w+Icon\.svelte$/ },
    handler: (code: string) =>
      code.replace(/\{:else if weight === "(?:light|regular|thin)"\}[^{]*/g, ""),
  },
};

export default defineConfig({
  plugins: [
    iconWeights,
    tailwindcss(),
    sveltekit({
      adapter: adapter(),
      compilerOptions: {
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },
      // No form-action: approving an app redirects a form post to that app's address.
      csp: {
        mode: "auto",
        directives: {
          "default-src": ["self"],
          "img-src": ["self", "data:", "blob:", ...imageHosts],
          // Vite puts the smallest font files into the stylesheet.
          "font-src": ["self", "data:"],
          "style-src": ["self", "unsafe-inline"],
          "object-src": ["none"],
          "base-uri": ["none"],
          "frame-ancestors": ["none"],
        },
      },
    }),
  ],
  test: { include: ["src/**/*.test.ts"] },
  fmt: { ignorePatterns: ["DESIGN.md", "design-tokens.json"] },
  lint: {
    options: { typeAware: true },
    rules: { "no-console": ["error", { allow: ["error"] }] },
    overrides: [{ files: ["**/*.svelte", "**/*.svelte.ts"], env: { svelte: true } }],
  },
});
