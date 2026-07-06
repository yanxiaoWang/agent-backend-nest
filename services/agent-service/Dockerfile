FROM node:22-alpine

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY packages/core/package.json packages/core/
COPY services/agent-service/package.json services/agent-service/

RUN npm install -g pnpm
RUN pnpm install --config.enable-pre-post-scripts=true --config.shamefully-hoist=true

COPY packages/core packages/core
COPY services/agent-service services/agent-service

RUN pnpm --filter @agent/core build
RUN pnpm --filter agent-service build

WORKDIR /app/services/agent-service

EXPOSE 3003

CMD ["pnpm", "start"]
