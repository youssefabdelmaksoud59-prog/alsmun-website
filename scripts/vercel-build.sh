#!/bin/sh
# Runs on every Vercel deploy: updates the database tables, creates the committees
# the first time, then builds the site. Migrations need a direct (unpooled) connection,
# which the Neon integration provides as DATABASE_URL_UNPOOLED.
set -e
DB_DIRECT="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}"
if [ -n "$LOADTEST_DB_NAME" ]; then
  # Load-test preview: use a separate database on the same server, never the live one.
  echo "CREATE DATABASE $LOADTEST_DB_NAME;" | npx prisma db execute --stdin --url "$DB_DIRECT" || echo "(create database skipped)"
  DB_DIRECT=$(node -e 'const u=new URL(process.argv[1]);u.pathname="/"+process.argv[2];console.log(u.toString())' "$DB_DIRECT" "$LOADTEST_DB_NAME")
  DATABASE_URL="$DB_DIRECT" npx prisma migrate deploy
  DATABASE_URL="$DB_DIRECT" npx tsx prisma/seed.ts --demo
  DATABASE_URL="$DB_DIRECT" LOADTEST_SEED=1 npx tsx loadtest/seed.ts
  npm run build
  exit 0
fi
DATABASE_URL="$DB_DIRECT" npx prisma migrate deploy
DATABASE_URL="$DB_DIRECT" npx tsx prisma/seed.ts --if-empty
npm run build
