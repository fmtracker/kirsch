FROM docker.io/library/node:26-alpine AS build
COPY --from=docker.io/oven/bun:1.4-alpine /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
RUN bun run prepare && bun run build

# adapter-node bundles every dependency, so the server needs no node_modules.
FROM docker.io/library/node:26-alpine
WORKDIR /app
COPY --from=build /app/build build
COPY --from=build /app/package.json .
USER node
# The body limit must be above femme's 32 MB for imports; the default is 512 KB.
ENV PORT=3000 BODY_SIZE_LIMIT=33M ADDRESS_HEADER=x-forwarded-for
EXPOSE 3000
CMD ["node", "build"]
