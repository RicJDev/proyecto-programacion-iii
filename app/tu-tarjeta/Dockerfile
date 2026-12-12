FROM node:26-alpine AS base
RUN npm install -g pnpm@10.33.0
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY app/tu-tarjeta/package.json ./app/tu-tarjeta/
RUN pnpm install --frozen-lockfile --filter tu-tarjeta...

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/app/tu-tarjeta/node_modules ./app/tu-tarjeta/node_modules
COPY app/tu-tarjeta/ ./app/tu-tarjeta/
RUN pnpm --filter tu-tarjeta run build

FROM nginx:alpine
COPY --from=builder /app/app/tu-tarjeta/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
