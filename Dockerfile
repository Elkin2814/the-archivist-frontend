# ---------- Etapa 1: compilar el front (Node + pnpm) ----------
FROM node:22-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@10.15.1

# Primero solo los archivos de dependencias: si no cambian, Docker reutiliza esta capa y no reinstala.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# Vite "hornea" estas variables dentro del JavaScript al compilar (no se pueden cambiar después).
# Se pasan con --build-arg (o con "build-args" en GitHub Actions). Ninguna es secreta: acaban en el navegador.
ARG VITE_API_URL=/api
ARG VITE_SITE_URL=""
ARG VITE_ADSENSE_CLIENT=""
ARG VITE_ADSENSE_SLOTS=""
ARG VITE_PAYMENTS_ENABLED=""
ARG VITE_ACCOUNTS_ENABLED=""
ARG VITE_CONTACT_EMAIL=""
ARG VITE_OPERATOR_NAME=""
ENV VITE_API_URL=$VITE_API_URL \
    VITE_SITE_URL=$VITE_SITE_URL \
    VITE_ADSENSE_CLIENT=$VITE_ADSENSE_CLIENT \
    VITE_ADSENSE_SLOTS=$VITE_ADSENSE_SLOTS \
    VITE_PAYMENTS_ENABLED=$VITE_PAYMENTS_ENABLED \
    VITE_ACCOUNTS_ENABLED=$VITE_ACCOUNTS_ENABLED \
    VITE_CONTACT_EMAIL=$VITE_CONTACT_EMAIL \
    VITE_OPERATOR_NAME=$VITE_OPERATOR_NAME
RUN pnpm build

# ---------- Etapa 2: Caddy sirve los archivos y reenvía /api al backend ----------
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 80 443
