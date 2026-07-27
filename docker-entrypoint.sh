#!/bin/sh
# ENTRYPOINT - Se ejecuta al iniciar el contenedor
# Flujo: esperar BD → migrar → seed → arrancar app
set -e

# 1. Esperar a que PostgreSQL acepte conexiones
echo "Waiting for database to be ready..."
while ! nc -z db 5432; do
  sleep 1
done
echo "Database is ready!"

# 2. Aplicar migraciones pendientes
echo "Running Prisma migrations..."
npx prisma migrate deploy

# 3. Crear datos iniciales (usuario admin). Si ya existen, continúa sin error
echo "Running database seed..."
npx prisma db seed || echo "Seed already executed or failed (this is ok if data already exists)"

# 4. Arrancar la app (ejecuta CMD del Dockerfile: "npm start")
echo "Starting application..."
exec "$@"
