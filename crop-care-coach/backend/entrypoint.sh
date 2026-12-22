#!/bin/sh
set -e

echo "Applying pending Prisma migrations (migrate deploy)..."
npx prisma migrate deploy

echo "Starting Crop Care Coach backend..."
exec node dist/server.js
