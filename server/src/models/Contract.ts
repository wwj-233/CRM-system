import mongoose, { Schema } from 'mongoose';
import { IContract } from '../types';

const commentSchema = new Schema({
  userId: { type: String, ref: 'User', required: true },
  userName: { type: String, required: true },
  content: { type: String, required: true },
  mentionedUsers: [{ type: String, ref: 'User' }],
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const contractSchema = new Schema<IContract>({
  contractNo: { type: String, required: true, unique: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true } as any,
  opportunityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', required: true } as any,
  signDate: { type: Date, required: true },
  salesperson: { type: String, ref: 'User', required: true },
  amount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['draft', 'signed', 'executing', 'completed'], 
    default: 'draft' 
  },
  attachments: [{ type: String }],
  comments: [commentSchema]
}, { timestamps: true });

// 索引优化查询
contractSchema.index({ signDate: 1 });
contractSchema.index({ salesperson: 1 });
contractSchema.index({ contractNo: 'text' });

export const Contract = mongoose.model<IContract>('Contract', contractSchema);