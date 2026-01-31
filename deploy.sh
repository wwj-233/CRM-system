#!/bin/bash

set -e

echo "🚀 CRM 系统一键部署脚本"
echo "─────────────────────────────────"

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "❌ 错误：未检测到 Docker，请先安装 Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ 错误：未检测到 docker-compose，请先安装"
    exit 1
fi

# 创建必要目录
echo "📁 创建必要目录..."
mkdir -p uploads/audio uploads/images uploads/contracts backups scripts logs

# 复制备份脚本到容器可访问位置
cp scripts/backup.sh backups/backup.sh 2>/dev/null || echo "⚠️  备份脚本将在数据初始化后生成"

# 检查环境变量文件
if [ ! -f .env ]; then
    echo "⚙️  创建默认环境变量文件 .env..."
    cat > .env << 'EOF'
JWT_SECRET=crm-system-secret-key-$(date +%s)
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=password123
PORT=5000
EOF
    echo "⚠️  已创建默认 .env 文件，建议修改 JWT_SECRET 和数据库密码！"
fi

# 构建并启动服务
echo "🔨 构建并启动容器..."
docker-compose up -d --build

echo "⏳ 等待数据库启动（5秒）..."
sleep 5

# 初始化基础数据（首次运行）
echo "📊 初始化基础数据..."
docker-compose exec -T backend npm run init || echo "⚠️  基础数据初始化失败，可能已存在数据"

# 初始化演示数据（可选）
read -p "是否生成演示数据（15名销售+随机客户/商机/合约）？(y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "📊 生成演示数据（约需30秒）..."
    docker-compose exec -T backend npm run init:demo
fi

echo ""
echo "✅ 部署完成！"
echo "─────────────────────────────────"
echo "🌐 前端访问地址：http://localhost"
echo "🔌 后端API地址：http://localhost:5000"
echo "💾 数据库端口：localhost:27017"
echo ""
echo "📋 登录信息："
echo "   • 总监账号：admin / admin123"
echo "   • 销售账号：sales1 ~ sales15 / sales123"
echo ""
echo "📁 数据备份目录：./backups/"
echo "⬆️  文件上传目录：./uploads/"
echo "─────────────────────────────────"
echo ""
echo "常用命令："
echo "• 查看日志：docker-compose logs -f"
echo "• 停止服务：docker-compose down"
echo "• 数据备份：docker-compose run --rm backup"
echo "• 进入容器：docker-compose exec backend sh"