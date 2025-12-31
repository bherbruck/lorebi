# syntax=docker/dockerfile:1

FROM oven/bun:1 AS base
WORKDIR /usr/src/app

# Install dependencies
FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Build frontend
FROM base AS build
COPY --from=deps /usr/src/app/node_modules node_modules
COPY . .
ENV NODE_ENV=production
RUN bun run build

# Production image
FROM base AS release
COPY --from=deps /usr/src/app/node_modules node_modules
COPY --from=build /usr/src/app/dist dist
COPY --from=build /usr/src/app/src src
COPY package.json .

USER bun
EXPOSE 3000/tcp

ENV NODE_ENV=production
ENTRYPOINT ["bun", "src/index.ts"]
