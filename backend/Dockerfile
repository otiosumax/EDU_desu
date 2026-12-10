# syntax=docker/dockerfile:1.7

# --- build -------------------------------------------------------------------
FROM golang:1.27-alpine AS build

WORKDIR /src

# go.sum appears once the module has dependencies; "go.*" tolerates its absence.
COPY go.* ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download

COPY . .

# The documented layout is cmd/server; until that exists, build the module root.
RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    set -eu; \
    if [ -d ./cmd/server ]; then pkg=./cmd/server; else pkg=.; fi; \
    CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/server "$pkg"

# --- runtime -----------------------------------------------------------------
FROM alpine:3.22

RUN apk add --no-cache ca-certificates tzdata \
 && addgroup -S -g 10001 app \
 && adduser -S -D -H -u 10001 -G app app

WORKDIR /app

COPY --from=build /out/server /server

USER 10001:10001

EXPOSE 8080

# Subcommands stay available: docker compose run --rm app create-admin
ENTRYPOINT ["/server"]
