# DOCKERFILE - SGSD | Multi-Stage Build
# Etapa 1: compila la app | Etapa 2: imagen liviana de producción

# --- ETAPA 1: BUILDER ---
FROM node:20-slim AS builder

# OpenSSL requerido por Prisma
RUN apt-get update && apt-get install -y openssl

WORKDIR /app

# Variables necesarias durante la compilación
ARG DATABASE_URL
ARG JWT_SECRET
ENV DATABASE_URL=$DATABASE_URL
ENV JWT_SECRET=$JWT_SECRET

# Instala dependencias (se cachea si package.json no cambia)
COPY package*.json ./
RUN npm install

COPY . .

# Genera cliente Prisma y compila Next.js
RUN npx prisma generate
ENV ESLINT_NO_DEV_ERRORS=true
RUN npm run build

# --- ETAPA 2: PRODUCCIÓN ---
FROM node:20-slim

# openssl: Prisma | netcat: verificar conexión a BD en entrypoint
RUN apt-get update && apt-get install -y openssl netcat-openbsd

WORKDIR /app

# Copia solo los artefactos necesarios del builder
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma

# Script de inicio: espera BD, migra, seed, arranca app
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "start"]