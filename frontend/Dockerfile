FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY packages/shared ./packages/shared
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci

COPY frontend ./frontend
ARG NEXT_PUBLIC_API_URL=http://localhost:8088
ARG NEXT_PUBLIC_APP_URL=http://localhost:8088
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_VAPID_PUBLIC_KEY=$NEXT_PUBLIC_VAPID_PUBLIC_KEY

RUN ./frontend/node_modules/.bin/tsc -p packages/shared/tsconfig.json \
  && mkdir -p frontend/node_modules/@myplane \
  && ln -sfn ../../../packages/shared frontend/node_modules/@myplane/shared \
  && cd frontend && npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app/frontend
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/frontend/.next ./.next
COPY --from=builder /app/frontend/public ./public
COPY --from=builder /app/frontend/node_modules ./node_modules
COPY --from=builder /app/frontend/package.json ./package.json

EXPOSE 3000
CMD ["npm", "run", "start"]
