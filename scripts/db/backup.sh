#!/bin/sh
# Makes a full copy of a database (every table, every row, uploaded reports included).
#   sh scripts/db/backup.sh "<database url>" backup.dump
# Use the direct (unpooled) connection string. Restore it with scripts/db/restore.sh.
set -eu
[ $# -eq 2 ] || { echo "usage: backup.sh <database-url> <output-file>"; exit 2; }
pg_dump "$1" --format=custom --no-owner --no-acl --compress=9 --file="$2"
echo "Backup written to $2 ($(du -h "$2" | cut -f1))"
psql "$1" -X -q -f "$(dirname "$0")/counts.sql"
