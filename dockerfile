# Dockerfile

#FROM node:20-alpine AS builder
FROM node:20-slim AS builder

# --- NUEVO PASO: Instalar la librería que falta ---
RUN apt-get update && apt-get install -y openssl

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npx prisma generate

RUN npm run build

#FROM node:20-alpine
FROM node:20-slim

# --- NUEVO PASO: Instalar la librería también en la etapa final ---
RUN apt-get update && apt-get install -y openssl

WORKDIR /app

#COPY --from=builder /app/package*.json ./

COPY --from=builder /app/package.json ./package.json

COPY --from=builder /app/public ./public

COPY --from=builder /app/.next ./.next

COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/prisma ./prisma

RUN npm install --omit=dev

#COPY --from=builder /app/.next ./.next
#COPY --from=builder /app/public ./public
#COPY --from=builder /app/prisma ./prisma 

EXPOSE 3000

CMD ["npm", "start"]