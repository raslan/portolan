# Everything runs on the machine that builds, so an image for ARM needs no emulation.
FROM --platform=$BUILDPLATFORM node:24-alpine AS base
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM base AS libraries
ARG TARGETARCH
# sharp has a part for each kind of processor, so ask for the one that runs the image.
RUN pnpm install --frozen-lockfile --prod --os=linux --libc=musl \
  --cpu="$([ "$TARGETARCH" = amd64 ] && echo x64 || echo "$TARGETARCH")"

FROM --platform=$BUILDPLATFORM alpine/git AS icons
WORKDIR /app
COPY scripts/fetch-icons.sh ./
RUN sh fetch-icons.sh && mkdir /data

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production DATA_FOLDER=/data
COPY --from=icons /app/icons icons
COPY --from=libraries /app/node_modules node_modules
COPY --from=build /app/dist dist
COPY package.json LICENSE ./
COPY shared shared
COPY server server
COPY --from=icons --chown=node:node /data /data
VOLUME /data
USER node
EXPOSE 8420
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO /dev/null http://localhost:8420/api/page
CMD ["node", "--disable-warning=ExperimentalWarning", "server/main.ts"]
