FROM node:26-alpine AS base
RUN npm install -g pnpm@10.33.0
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY app/panel/package.json ./app/panel/
RUN pnpm install --frozen-lockfile --filter panel...

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/app/panel/node_modules ./app/panel/node_modules
COPY app/panel/ ./app/panel/
RUN pnpm --filter panel run build

FROM nginx:alpine
COPY --from=builder /app/app/panel/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
