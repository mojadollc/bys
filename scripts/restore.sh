#!/usr/bin/env bash
# restore.sh — Restore PostgreSQL from S3 backup
# Usage: ./scripts/restore.sh bys_backup_20251201_020000.sql.gz
set -euo pipefail

BACKUP_FILE="${1:?Usage: restore.sh <backup_filename>}"
S3_BUCKET="${S3_BACKUP_BUCKET:-s3://bys-backups}"
LOCAL_TMP="/tmp/${BACKUP_FILE}"

echo "[$(date -u +%FT%TZ)] Downloading ${BACKUP_FILE} from S3..."
aws s3 cp "${S3_BUCKET}/postgres/${BACKUP_FILE}" "${LOCAL_TMP}"

echo "[$(date -u +%FT%TZ)] Stopping API to prevent writes..."
docker compose -f /opt/bys/docker-compose.prod.yml stop api web

echo "[$(date -u +%FT%TZ)] Dropping and recreating database..."
docker compose -f /opt/bys/docker-compose.prod.yml exec -T postgres \
  psql -U "${POSTGRES_USER}" -c "DROP DATABASE IF EXISTS ${POSTGRES_DB};"
docker compose -f /opt/bys/docker-compose.prod.yml exec -T postgres \
  psql -U "${POSTGRES_USER}" -c "CREATE DATABASE ${POSTGRES_DB};"

echo "[$(date -u +%FT%TZ)] Restoring from backup..."
gunzip -c "${LOCAL_TMP}" \
  | docker compose -f /opt/bys/docker-compose.prod.yml exec -T postgres \
    psql -U "${POSTGRES_USER}" "${POSTGRES_DB}"

rm -f "${LOCAL_TMP}"

echo "[$(date -u +%FT%TZ)] Running migrations to ensure schema is current..."
docker compose -f /opt/bys/docker-compose.prod.yml run --rm api \
  npx prisma migrate deploy --schema=./prisma/schema.prisma

echo "[$(date -u +%FT%TZ)] Restarting services..."
docker compose -f /opt/bys/docker-compose.prod.yml start api web

echo "[$(date -u +%FT%TZ)] Restore complete."
