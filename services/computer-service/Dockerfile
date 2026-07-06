FROM node:22-alpine

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY packages/core/package.json packages/core/
COPY services/computer-service/package.json services/computer-service/

RUN npm install -g pnpm
RUN pnpm install --config.enable-pre-post-scripts=true --config.shamefully-hoist=true

COPY packages/core packages/core
COPY services/computer-service services/computer-service

RUN pnpm --filter @agent/core build
RUN pnpm --filter computer-service build

WORKDIR /app/services/computer-service

EXPOSE 3004
EXPOSE 8080

CMD ["pnpm", "start"]
