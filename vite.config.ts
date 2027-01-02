import { fileURLToPath } from "node:url";
import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Rolldown } from "vite-plus";
import { imageHosts } from "./src/lib/image-hosts.ts";

/** Each icon comes in six weights, and the site has three: leaving out the others keeps its scripts smaller. */
// Only these are ever bold. A weight that is left out shows nothing, and says so in the console.
const bold = /lib\/(?:Check|DotsSixVertical|DotsThree|List|Plus|X)Icon\.svelte$/;
const iconWeights = {
  name: "icon-weights",
  enforce: "pre" as const,
  transform: {
    filter: { id: /phosphor-svelte\/lib\/\w+Icon\.svelte$/ },
    handler: (code: string, id: string) =>
      code
        .replace(/\{:else if weight === "(?:light|regular|thin)"\}[^{]*/g, "")
        .replace(/\{#if weight === "bold"\}[^{]*\{:else if/, (all) =>
          bold.test(id) ? all : "{#if",
        ),
  },
};

/** One file of all that a module imports, and what those import. The module itself stays as it is. */
function importsOf(module: string, name: string, priority: number) {
  const entry = fileURLToPath(new URL(module, import.meta.url));
  const used = new Set<string>();
  const add = (id: string, context: Rolldown.ChunkingContext) =>
    context.getModuleInfo(id)!.importedIds.forEach((imported) => {
      if (used.has(imported)) return;
      used.add(imported);
      add(imported, context);
    });
  return {
    priority,
    name(id: string, context: Rolldown.ChunkingContext) {
      if (used.size === 0) add(entry, context);
      return used.has(id) ? name : null;
    },
  };
}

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
          // The pages that people embed in their "About me", each in a sandbox.
          "frame-src": ["https:"],
          "object-src": ["none"],
          "base-uri": ["none"],
          "frame-ancestors": ["none"],
        },
      },
    }),
  ],
  // Without these the browser asks for a file for nearly every icon and component, a hundred on a profile.
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            codeSplitting: {
              groups: [
                // What this one imports runs before SvelteKit is set up, so nothing else may be with it.
                importsOf("node_modules/@sveltejs/kit/src/runtime/client/entry.js", "start", -1),
                // Changes less often than the site, so browsers keep it for longer.
                importsOf(
                  "node_modules/@sveltejs/kit/src/runtime/client/client-entry.js",
                  "framework",
                  -2,
                ),
                // Every page has the root layout.
                importsOf("src/routes/+layout.svelte", "everywhere", -3),
                {
                  name: "shared",
                  minShareCount: 2,
                  // Never merges what different pages need, unless it is tiny.
                  entriesAware: true,
                  entriesAwareMergeThreshold: 3000,
                  priority: -4,
                },
              ],
            },
          },
        },
      },
    },
  },
  test: { include: ["src/**/*.test.ts"] },
  fmt: { ignorePatterns: ["DESIGN.md", "design-tokens.json"] },
  lint: {
    options: { typeAware: true },
    rules: { "no-console": ["error", { allow: ["error"] }] },
    overrides: [{ files: ["**/*.svelte", "**/*.svelte.ts"], env: { svelte: true } }],
  },
});
