#!/bin/bash
# 启动脚本 - 等待MongoDB连接模式
cd /Users/moonshot/crm-system/server
while true; do
    echo "正在启动后端服务..."
    npx ts-node --transpile-only src/server.ts
    echo "后端已退出（等待MongoDB中），5秒后重试..."
    sleep 5
done