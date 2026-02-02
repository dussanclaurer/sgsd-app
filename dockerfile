# Dockerfile

FROM node:20-slim AS builder

# Install dependencies for build
RUN apt-get update && apt-get install -y openssl

WORKDIR /app

# Accept build arguments for environment variables
ARG DATABASE_URL
ARG JWT_SECRET

# Set environment variables for build
ENV DATABASE_URL=$DATABASE_URL
ENV JWT_SECRET=$JWT_SECRET

COPY package*.json ./
RUN npm install

COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build with ESLint disabled (warnings won't fail the build)
ENV ESLINT_NO_DEV_ERRORS=true
RUN npm run build

FROM node:20-slim

# Install dependencies for production
RUN apt-get update && apt-get install -y openssl netcat-openbsd

WORKDIR /app

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma

# Add entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "start"]