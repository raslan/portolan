FROM node:24-alpine AS base
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM base AS libraries
RUN pnpm install --frozen-lockfile --prod

FROM alpine/git AS icons
WORKDIR /app
COPY scripts/fetch-icons.sh ./
RUN sh fetch-icons.sh

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production DATA_FOLDER=/data
COPY --from=icons /app/icons icons
COPY --from=libraries /app/node_modules node_modules
COPY --from=build /app/dist dist
COPY package.json ./
COPY shared shared
COPY server server
RUN mkdir /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 8420
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO /dev/null http://localhost:8420/api/page
CMD ["node", "--disable-warning=ExperimentalWarning", "server/main.ts"]
