# Build the static site
FROM node:22-alpine AS build
WORKDIR /app

RUN npm install -g pnpm@latest-10

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Serve the static site
FROM nginx:1.29.4-alpine-slim

COPY --from=build /app/out /usr/share/nginx/html
COPY scripts/prod/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
