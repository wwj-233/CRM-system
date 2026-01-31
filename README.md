# CRM 客户关系管理系统

基于 React 18 + Node.js + MongoDB 的现代化客户关系管理系统，支持销售全流程管理（客户-商机-合同）与数据可视化分析。

## 🚀 技术栈

### 前端
- **React 18** + **TypeScript**：现代前端框架，类型安全
- **Ant Design 5.x**：企业级 UI 组件库，支持响应式布局
- **React Router v6**：单页应用路由管理
- **Recharts**：数据可视化图表库（漏斗图、饼图、柱状图）
- **@dnd-kit**：拖拽交互（商机看板）
- **Axios**：HTTP 客户端

### 后端
- **Node.js** + **Express**：高性能 Web 服务框架
- **TypeScript**：全栈类型安全
- **MongoDB** + **Mongoose**：文档型数据库及 ODM
- **JWT**：用户认证与权限管理（jsonwebtoken）
- **Multer**：文件上传处理（语音、图片、合同扫描件）
- **Node-cron**：定时任务（公海释放、商机提醒）

### 部署与运维
- **Docker** + **Docker Compose**：容器化部署，一键启动
- **Nginx**：前端静态资源服务与反向代理
- **MongoDB 备份脚本**：自动化数据备份，保留30天

## 📋 功能模块

### 1. 用户与权限体系
- **角色区分**：销售总监（全权限） vs 销售人员（数据隔离）
- **JWT Token**：基于 Token 的无状态认证
- **数据权限**：销售人员仅可查看/编辑「客户所有人」为自己的记录

### 2. 客户管理（公海机制）
- **公海池**：30天无跟进自动释放，支持手动释放/认领
- **重复检测**：录入时自动检测（客户名称+联系人+电话），支持强制提交标记
- **客户画像**：基础信息、组织架构、场景标签（Agentic/客服/Coding）

### 3. 商机管理（Kanban看板）
- **可视化看板**：6阶段拖拽流转（待接触→初步建联→API测试→...→赢单）
- **自动赢单**：合同签订后自动更新商机状态为「赢单」
- **到期提醒**：预计交易日期前7天和1天自动提醒（站内通知）

### 4. 合同管理
- **台账管理**：支持编号、客户、日期、状态多维度筛选
- **金额汇总**：实时统计月度/季度/年度合同总额
- **业务复盘**：评论区支持 @提及 功能，有提及自动触发通知

### 5. 客户跟进（移动端优化）
- **多媒体记录**：支持语音录音（语音妙记）、拍照打卡上传
- **Todo系统**：跟进时生成待办事项，支持标记完成
- **移动端适配**：独立移动端路由 `/m/*`，支持微信/飞书内嵌访问

### 6. 销售驾驶舱（Dashboard）
- **核心指标**：客户总数、活跃商机、本月合同额、本周新增合同
- **转化漏斗**：各阶段商机数量与转化率可视化
- **排行榜**：按合同金额/客户数的销售排名
- **分布分析**：客户区域分布（柱状图）、场景占比（饼图）

## 🛠️ 本地开发环境搭建

### 前置要求
- Node.js 18+
- MongoDB 6.0+
- npm 或 yarn

### 后端启动
```bash
cd server
npm install

# 配置环境变量（或创建 .env 文件）
export PORT=5000
export MONGODB_URI=mongodb://localhost:27017/crm_system
export JWT_SECRET=your-secret-key

# 开发模式（热重载）
npm run dev

# 初始化基础数据（账号：admin/admin123, sales1/sales123）
npm run init

# 初始化演示数据（15名销售+完整业务数据）
npm run init:demo
```

### 前端启动
```bash
cd client
npm install
npm start
# 访问 http://localhost:3000
```

## 🐳 Docker 部署

### 一键部署（推荐）
```bash
# 1. 确保已安装 Docker 和 Docker Compose
# 2. 运行部署脚本
chmod +x deploy.sh
./deploy.sh

# 或使用 docker-compose 直接启动
docker-compose up -d
```

### 环境变量配置
```bash
cp .env.example .env
# 编辑 .env 文件修改以下关键配置：
JWT_SECRET=your-secret-key-here       # 生产环境务必修改
MONGO_ROOT_PASSWORD=secure-password   # MongoDB root密码
```

### 数据备份与恢复
```bash
# 手动执行备份（导出为 gzip 压缩文件）
./scripts/backup.sh

# 或使用 docker-compose 服务（已配置每日自动备份）
docker-compose --profile backup up -d

# 数据恢复示例
mongorestore --gzip --archive=crm_backup_20240101_020000.gz --db crm_system
```

## 📊 数据字典

### User（用户表）
| 字段 | 类型 | 说明 | 枚举值 |
|------|------|------|---------|
| username | String | 登录账号 | - |
| password | String | 加密密码（bcrypt） | - |
| role | String | 角色 | director（总监）/ sales（销售） |
| name | String | 真实姓名 | - |
| isActive | Boolean | 账号状态 | true/false |

### Salesperson（销售人员档案）
| 字段 | 类型 | 说明 | 备注 |
|------|------|------|------|
| userId | ObjectId | 关联User表 | - |
| region | String | 销售区域 | 国内/东南亚/欧美/海外其他 |
| workLocation | String | 工作地点 | 城市名称 |
| salesLeader | String | 直属Leader | - |

### Customer（客户表）
| 字段 | 类型 | 说明 | 业务规则 |
|------|------|------|---------|
| customerName | String | 客户公司名 | - |
| scene | String | 客户场景 | Agentic/客服/Coding/其他 |
| owner | ObjectId | 客户所有人 | 数据权限控制核心字段 |
| status | String | 状态 | private（私有）/ public（公海） |
| lastFollowUpAt | Date | 最近跟进 | 30天未更新自动转公海 |
| isDuplicate | Boolean | 重复标记 | 由系统自动标记 |

### Opportunity（商机表）
| 字段 | 类型 | 说明 | 枚举值 |
|------|------|------|---------|
| stage | String | 跟进阶段 | 待接触/初步建联/API测试/API测试完成/API测试中止/赢单 |
| businessValue | Number | 预计金额 | 单位：元 |
| expectedDate | Date | 预计成交日 | 用于自动提醒 |
| region | String | 区域 | 继承销售人员区域 |

### Contract（合同表）
| 字段 | 类型 | 说明 | 补充 |
|------|------|------|------|
| contractNo | String | 合同编号 | 唯一索引 |
| amount | Number | 合同金额 | - |
| status | String | 状态 | draft/signed/executing/completed |
| comments | Array | 评论列表 | 嵌入式文档 |
| attachments | Array | 附件URL | PDF/Word/图片 |

### FollowUpRecord（跟进记录）
| 字段 | 类型 | 说明 | 备注 |
|------|------|------|------|
| method | String | 跟进方式 | 现场拜访/电话/邮件/微信 |
| audioLink | String | 语音文件URL | 可选 |
| attachments | Array | 图片附件 | 支持多张，移动端拍照上传 |
| todo | Object | 待办事项 | {content, status, dueDate} |

## 🔐 权限矩阵（RBAC）

| 功能模块 | 功能点 | 销售总监 | 销售人员 | 说明 |
|---------|--------|---------|---------|------|
| **系统管理** | 查看全部数据 | ✅ | ❌ | 总监可查看跨销售数据 |
| | 创建/编辑销售账号 | ✅ | ❌ | 仅总监管理团队成员 |
| **客户管理** | 查看客户列表 | ✅（全部） | ✅（仅自己） | 数据行级隔离 |
| | 编辑客户 | ✅ | ✅（仅自己） | 公海客户可被多人编辑 |
| | 转移客户所有权 | ✅ | ❌ | 总监分配客户给销售 |
| | 释放到公海 | ✅ | ✅（仅自己客户） | 手动释放 |
| | 认领公海客户 | ✅ | ✅ | 先到先得 |
| | 查看重复客户报告 | ✅ | ❌ | 全局重复数据视图 |
| **商机管理** | 查看看板（Kanban） | ✅ | ✅（本区域） | 销售只能看自己区域数据 |
| | 拖拽更新阶段 | ✅ | ✅（仅自己商机） | 看板拖拽交互 |
| | 创建商机 | ✅ | ✅（为自己的客户） | 自动继承客户所有人 |
| | 编辑/删除商机 | ✅ | ✅（仅自己） | - |
| **合同管理** | 查看全部合同 | ✅ | ✅（仅自己） | 销售只能看自己的合同 |
| | 创建合同 | ✅ | ✅ | 草签后自动标记商机赢单 |
| | 查看金额汇总 | ✅ | ✅（仅自己数据） | Dashboard统计 |
| | 合同评论@功能 | ✅ | ✅ | 被@人收到站内通知 |
| **数据分析** | 查看销售仪表盘 | ✅ | ✅（个人数据） | 总监看全局，销售看个人 |
| | 查看销售排行榜 | ✅ | ✅ | 匿名化排名或可查看 |
| | 查看公海释放日志 | ✅ | ❌ | 仅总监查看系统日志 |
| **跟进记录** | 查看记录 | ✅ | ✅（关联客户） | 只能看自己客户的跟进 |
| | 新增跟进 | ✅ | ✅ | 支持拍照/录音 |
| | 标记Todo完成 | ✅ | ✅ | - |

## 📚 API 接口文档

启动后端服务后，完整的 RESTful API 文档可通过以下方式访问：

### 本地开发
基础路径：`http://localhost:5000/api`

#### 主要端点
- **认证** `POST /api/auth/login` - JWT 登录
- **客户** `GET /api/customers` - 客户列表（自动权限过滤）
- **商机** `GET /api/opportunities/board` - 看板数据（按阶段分组）
- **合同** `GET /api/contracts/stats/summary` - 统计汇总
- **仪表盘** `GET /api/dashboard/metrics` - 核心指标数据

#### 文件上传
所有文件上传使用 `multipart/form-data` 格式：
- **跟进录音/图片** `POST /api/follow-ups`（fields: images[] 或 audio）
- **合同附件** `POST /api/contracts`（field: attachments）

### Swagger/OpenAPI（可选集成）
如需生成 Swagger 文档，可在项目中安装 swagger-jsdoc 和 swagger-ui-express，配置示例如下：

```bash
# 后端安装（可选）
npm install swagger-jsdoc swagger-ui-express
```

访问地址：`http://localhost:5000/api-docs`

## ⚠️ 注意事项

1. **生产环境安全**：
   - 务必修改 `JWT_SECRET` 和 MongoDB 密码
   - 建议启用 HTTPS，客户端通过反向代理访问 API
   - 文件上传目录建议配置云存储（OSS/S3）而非本地存储

2. **数据备份**：
   - 建议配置 crontab 每日自动执行备份脚本
   - 备份文件建议同步到异地存储

3. **移动端适配**：
   - 在微信/飞书中访问时建议使用独立移动端地址：`http://your-domain/m/customers`
   - 已针对 iPhone Safari 和 Android WebView 做 viewport 优化

4. **性能优化**：
   - 大数据量时建议为 MongoDB 添加复合索引（已在模型中预置常用索引）
   - 客户列表支持分页查询（page/limit 参数）

## 📄 开源协议

MIT License © 2024 CRM System