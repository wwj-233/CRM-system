#!/bin/bash

echo "🚀 启动 CRM 系统（本地开发模式）"

# 启动后端和数据库（后台运行）
echo "📦 启动后端 API + MongoDB..."
docker-compose up -d backend mongodb

# 等待数据库就绪
sleep 10

# 进入前端目录启动
echo "🎨 启动前端开发服务器..."
cd client
npm start &
