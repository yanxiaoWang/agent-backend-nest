FROM node:22-alpine

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY packages/core/package.json packages/core/
COPY services/knowledge-service/package.json services/knowledge-service/

RUN npm install -g pnpm
RUN pnpm install --config.enable-pre-post-scripts=true --config.shamefully-hoist=true

COPY packages/core packages/core
COPY services/knowledge-service services/knowledge-service

RUN pnpm --filter @agent/core build
RUN pnpm --filter knowledge-service build

WORKDIR /app/services/knowledge-service

EXPOSE 3002

CMD ["pnpm", "start"]
