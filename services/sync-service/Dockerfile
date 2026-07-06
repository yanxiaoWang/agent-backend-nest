FROM node:22-alpine

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY packages/core/package.json packages/core/
COPY services/sync-service/package.json services/sync-service/

RUN npm install -g pnpm
RUN pnpm install --config.enable-pre-post-scripts=true --config.shamefully-hoist=true

COPY packages/core packages/core
COPY services/sync-service services/sync-service

RUN pnpm --filter @agent/core build
RUN pnpm --filter sync-service build

WORKDIR /app/services/sync-service

EXPOSE 3005

CMD ["pnpm", "start"]
