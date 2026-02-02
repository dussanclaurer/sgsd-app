#!/bin/sh
set -e

# Wait for the database to be ready
echo "Waiting for database to be ready..."
while ! nc -z db 5432; do
  sleep 1
done
echo "Database is ready!"

# Run migrations
echo "Running Prisma migrations..."
npx prisma migrate deploy

# Run seed to ensure admin user exists
echo "Running database seed..."
npx prisma db seed || echo "Seed already executed or failed (this is ok if data already exists)"

# Start the application
echo "Starting application..."
exec "$@"
