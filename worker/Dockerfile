FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY packages/shared ./packages/shared
COPY backend/package*.json ./backend/
RUN cd backend && npm ci

COPY backend/prisma ./backend/prisma
COPY backend/prisma.config.ts ./backend/prisma.config.ts
COPY worker ./worker

RUN npx --prefix backend tsc -p packages/shared/tsconfig.json \
  && mkdir -p backend/node_modules/@myplane \
  && ln -sfn ../../../packages/shared backend/node_modules/@myplane/shared \
  && cd backend && npx prisma generate \
  && cd /app && ln -sfn ../backend/node_modules worker/node_modules \
  && ./backend/node_modules/.bin/tsc -p worker/tsconfig.json

FROM node:22-bookworm-slim AS runner
WORKDIR /app/worker
ENV NODE_ENV=production
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/packages/shared /app/packages/shared
COPY --from=builder /app/backend/node_modules /app/backend/node_modules
COPY --from=builder /app/worker/dist ./dist
COPY --from=builder /app/worker/package.json ./package.json
RUN ln -sfn ../backend/node_modules ./node_modules

CMD ["node", "dist/main.js"]
