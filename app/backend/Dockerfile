FROM node:26-alpine AS base
RUN npm install -g pnpm@10.33.0
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY app/backend/package.json ./app/backend/
RUN pnpm install --frozen-lockfile --filter backend...

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/app/backend/node_modules ./app/backend/node_modules
COPY app/backend/ ./app/backend/
WORKDIR /app/app/backend
ENV DB_URL="mysql://build:build@localhost:3306/build"
ENV NODE_ENV=production
RUN pnpm exec prisma generate
RUN pnpm run build

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/app/backend ./app/backend
WORKDIR /app/app/backend
RUN chmod +x ./docker-entrypoint.sh
EXPOSE 5000
ENTRYPOINT ["./docker-entrypoint.sh"]
