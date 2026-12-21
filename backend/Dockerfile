FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY packages/shared ./packages/shared
COPY backend/package*.json ./backend/
RUN cd backend && npm ci

COPY backend ./backend
RUN npx --prefix backend tsc -p packages/shared/tsconfig.json \
  && mkdir -p backend/node_modules/@myplane \
  && ln -sfn ../../../packages/shared backend/node_modules/@myplane/shared \
  && cd backend && npx prisma generate && npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app/backend
ENV NODE_ENV=production
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/packages/shared /app/packages/shared
COPY --from=builder /app/backend/node_modules ./node_modules
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/prisma ./prisma
COPY --from=builder /app/backend/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/backend/package.json ./package.json

EXPOSE 3001
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
