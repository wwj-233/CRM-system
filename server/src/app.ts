import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { connectDB } from './config/db';
import authRoutes from './routes/auth';
import salespersonRoutes from './routes/salesperson';
import customerRoutes from './routes/customer';
import opportunityRoutes from './routes/opportunity';
import followUpRoutes from './routes/followUp';
import contractRoutes from './routes/contract';
import dashboardRoutes from './routes/dashboard';
import todoRoutes from './routes/todo';
import { initCronJobs } from './jobs/cronJobs';

dotenv.config();

const app = express();

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/salespersons', salespersonRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/follow-ups', followUpRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/todos', todoRoutes);

// 静态文件服务（上传的语音、图片、合同）
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 错误处理
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: '服务器内部错误', error: err.message });
});

// 连接数据库并启动定时任务
connectDB().then(() => {
  initCronJobs();
});

export default app;