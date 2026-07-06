FROM node:22-alpine

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY packages/core/package.json packages/core/
COPY services/auth-service/package.json services/auth-service/

RUN npm install -g pnpm
RUN pnpm install --config.enable-pre-post-scripts=true --config.shamefully-hoist=true

COPY packages/core packages/core
COPY services/auth-service services/auth-service

RUN pnpm --filter @agent/core build
RUN pnpm --filter auth-service build

WORKDIR /app/services/auth-service

EXPOSE 3001

CMD ["pnpm", "start"]
