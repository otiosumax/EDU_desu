# syntax=docker/dockerfile:1.7

# --- build -------------------------------------------------------------------
FROM node:24-alpine AS build

WORKDIR /app

# Dependencies first: they change less often than the sources.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . .

# "prebuild" regenerates Ant seeds from src/styles/tokens.css, so scripts
# must stay enabled.
RUN npm run build

# --- runtime -----------------------------------------------------------------
FROM nginx:1.29-alpine AS runtime

COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html

# The image ships an unprivileged "nginx" user (uid 101); nginx.conf keeps
# every writable path under /tmp.
USER nginx

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
