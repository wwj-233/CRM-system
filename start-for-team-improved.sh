#!/bin/bash

# CRM团队服务器启动脚本（优化版）
echo "🚀 启动 CRM 团队共享服务器..."

# 获取本机局域网 IP（优先使用 en0 网卡）
IP=$(ifconfig en0 | grep "inet " | awk '{print $2}')

if [ -z "$IP" ]; then
    IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}' | head -1)
fi

echo "📡 本机 IP: $IP"
echo "🔗 同事访问地址: http://$IP:80"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  默认登录账号："
echo "  总监: admin / admin123"
echo "  销售: sales1 / sales123"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# 停止已存在的前端服务（避免端口冲突）
pkill -f "vite.*3000" 2>/dev/null
pkill -f "vite.*5173" 2>/dev/null
sleep 2

# 启动后端和数据库（Docker）
echo "📦 启动后端 API + MongoDB..."
docker-compose up -d backend mongodb

# 等待数据库就绪
echo "⏳ 等待数据库连接..."
sleep 10

# 检查后端状态
if curl -s http://localhost:5000/api/dashboard/metrics >/dev/null 2>&1; then
    echo "✅ 后端 API 启动成功（端口 5000）"
else
    echo "⚠️  后端 API 启动中，请稍候..."
fi

# 使用Docker启动前端（端口80）
echo "🎨 启动前端服务（端口 80）..."
docker-compose up -d frontend

sleep 3

# 检查前端状态
if curl -s -I http://localhost:80 | grep -q "200 OK"; then
    echo "✅ 前端服务启动成功（端口 80）"
else
    echo "⚠️  前端服务启动中，请稍候..."
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ CRM 系统已启动完成！"
echo "  📍 访问地址: http://$IP:80"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "按 Ctrl+C 停止此脚本（不会停止服务）"
echo ""

# 保持脚本运行以便查看日志
tail -f logs/backend-loop.log 2>/dev/null || wait
