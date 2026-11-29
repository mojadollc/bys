#!/usr/bin/env bash
# backup.sh — PostgreSQL backup to S3
# Schedule via cron: 0 2 * * * /opt/bys/scripts/backup.sh >> /var/log/bys-backup.log 2>&1
set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="bys_backup_${TIMESTAMP}.sql.gz"
S3_BUCKET="${S3_BACKUP_BUCKET:-s3://bys-backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

echo "[$(date -u +%FT%TZ)] Starting backup: ${BACKUP_FILE}"

# Dump and compress
docker compose -f /opt/bys/docker-compose.prod.yml exec -T postgres \
  pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" \
  | gzip > "/tmp/${BACKUP_FILE}"

# Upload to S3
aws s3 cp "/tmp/${BACKUP_FILE}" "${S3_BUCKET}/postgres/${BACKUP_FILE}" \
  --storage-class STANDARD_IA \
  --sse AES256

# Clean up local temp
rm -f "/tmp/${BACKUP_FILE}"

# Prune old S3 backups beyond retention window
aws s3 ls "${S3_BUCKET}/postgres/" \
  | awk '{print $4}' \
  | while read -r key; do
      file_date=$(echo "$key" | grep -oP '\d{8}' | head -1)
      if [[ -n "$file_date" ]]; then
        cutoff=$(date -d "-${RETENTION_DAYS} days" +%Y%m%d)
        if [[ "$file_date" < "$cutoff" ]]; then
          aws s3 rm "${S3_BUCKET}/postgres/${key}"
          echo "[$(date -u +%FT%TZ)] Pruned old backup: ${key}"
        fi
      fi
    done

echo "[$(date -u +%FT%TZ)] Backup complete: ${BACKUP_FILE}"
