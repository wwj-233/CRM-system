import mongoose, { Schema } from 'mongoose';
import { ITodo, TodoStatus, TodoPriority } from '../types';

const todoSchema = new Schema<ITodo>({
  content: { type: String, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true } as any,
  opportunityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity' } as any,
  followUpId: { type: mongoose.Schema.Types.ObjectId, ref: 'FollowUpRecord' } as any,
  assignee: { type: String, ref: 'User', required: true }, // 责任人（销售人员）
  assigneeName: { type: String, required: true },
  dueDate: { type: Date, required: true }, // 截止时间
  status: { 
    type: String, 
    enum: Object.values(TodoStatus), 
    default: TodoStatus.PENDING 
  },
  priority: {
    type: String,
    enum: Object.values(TodoPriority),
    default: TodoPriority.MEDIUM
  },
  createdBy: { type: String, ref: 'User', required: true },
  creatorName: { type: String, required: true },
  completedAt: { type: Date }, // 完成时间
  reminderAt: { type: Date } // 提醒时间（可选）
}, { timestamps: true });

// 索引优化查询
// 1. 查询某个销售的待办
// 2. 查询快到期的待办
// 3. 销售总监查看全部（按创建时间倒序）
todoSchema.index({ assignee: 1, status: 1, dueDate: 1 });
todoSchema.index({ status: 1, dueDate: 1 }); // 用于看板查询

export const Todo = mongoose.model<ITodo>('Todo', todoSchema);