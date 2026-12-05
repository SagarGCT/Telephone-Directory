# Monorepo Build Stage
FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/ ./packages/
COPY apps/mfe-telephone-directory/ ./apps/mfe-telephone-directory/

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @iitb/mfe-telephone-directory build

# Stage 2: Serve with unprivileged Alpine Nginx
FROM nginxinc/nginx-unprivileged:alpine
COPY --from=builder /app/apps/mfe-telephone-directory/dist /usr/share/nginx/html
COPY apps/mfe-telephone-directory/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
