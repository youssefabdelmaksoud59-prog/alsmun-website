#!/bin/sh
# Runs on every Vercel deploy: updates the database tables, creates the committees
# the first time, then builds the site. Migrations need a direct (unpooled) connection,
# which the Neon integration provides as DATABASE_URL_UNPOOLED.
set -e
DB_DIRECT="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}"
if [ -n "$LOADTEST_DB_NAME" ] && [ "$VERCEL_ENV" != "production" ]; then
  # Test copy (a preview): its own database on the same server, seeded with the demo data.
  case "$LOADTEST_DB_NAME" in *[!a-z0-9_]*) echo "LOADTEST_DB_NAME must be a plain database name"; exit 1 ;; esac
  echo "CREATE DATABASE $LOADTEST_DB_NAME;" | npx prisma db execute --stdin --url "$DB_DIRECT" || echo "(database already exists)"
  DB_DIRECT=$(node -e 'const u=new URL(process.argv[1]);u.pathname="/"+process.argv[2];console.log(u.toString())' "$DB_DIRECT" "$LOADTEST_DB_NAME")
  DATABASE_URL="$DB_DIRECT" npx prisma migrate deploy
  DATABASE_URL="$DB_DIRECT" npx tsx prisma/seed.ts --demo
  npm run build
  exit 0
fi
DATABASE_URL="$DB_DIRECT" npx prisma migrate deploy
DATABASE_URL="$DB_DIRECT" npx tsx prisma/seed.ts --if-empty
npm run build
