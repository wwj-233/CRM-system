#!/bin/bash

# MongoDB 备份脚本
# 建议添加到 crontab: 0 2 * * * /path/to/scripts/backup.sh

BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="crm_system"
RETENTION_DAYS=30

echo "[${DATE}] 开始备份数据库 ${DB_NAME}..."

# 使用 mongodump 备份
mongodump \
  --host mongodb \
  --username ${MONGO_INITDB_ROOT_USERNAME:-admin} \
  --password ${MONGO_INITDB_ROOT_PASSWORD:-password123} \
  --authenticationDatabase admin \
  --db ${DB_NAME} \
  --gzip \
  --archive=${BACKUP_DIR}/crm_backup_${DATE}.gz

if [ $? -eq 0 ]; then
  echo "[${DATE}] 备份成功: crm_backup_${DATE}.gz"
  
  # 删除过期备份
  find ${BACKUP_DIR} -name "crm_backup_*.gz" -mtime +${RETENTION_DAYS} -delete
  
  # 记录日志
  echo "[${DATE}] 备份完成，文件大小: $(du -h ${BACKUP_DIR}/crm_backup_${DATE}.gz | cut -f1)" >> ${BACKUP_DIR}/backup.log
else
  echo "[${DATE}] 备份失败!" >> ${BACKUP_DIR}/backup.log
  exit 1
fi