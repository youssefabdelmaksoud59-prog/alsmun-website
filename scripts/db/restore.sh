#!/bin/sh
# Puts a backup made by backup.sh into a database, replacing whatever tables it has.
# All in one transaction: if anything fails, the database is left as it was.
#   sh scripts/db/restore.sh backup.dump "<target database url>"
set -eu
[ $# -eq 2 ] || { echo "usage: restore.sh <backup-file> <target-database-url>"; exit 2; }
pg_restore --dbname="$2" --clean --if-exists --no-owner --no-acl --single-transaction --exit-on-error "$1"
echo "Restored $1. Rows now in the target:"
psql "$2" -X -q -f "$(dirname "$0")/counts.sql"
