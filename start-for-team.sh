#!/bin/bash

# 启动团队共享服务器
echo "🚀 启动 CRM 团队服务器..."

# 获取本机局域网 IP
IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -1)

echo "📡 本机 IP: $IP"
echo "🔗 同事访问地址: http://$IP:3000"

# 启动后端和数据库
docker-compose up -d backend mongodb

# 等待数据库
sleep 10

# 启动前端
cd client
npm start
