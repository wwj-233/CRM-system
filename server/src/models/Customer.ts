import mongoose, { Schema } from 'mongoose';
import { ICustomer, CustomerScene } from '../types';

const customerSchema = new Schema<ICustomer>({
  customerName: { type: String, required: true },
  contact: { type: String, required: true },
  scene: { type: String, enum: Object.values(CustomerScene), required: true },
  scale: { type: String, required: true },
  phone: { type: String, required: true },
  position: { type: String, required: true },
  owner: { type: String, ref: 'User', required: false },
  salesLeader: { type: String, required: true },
  lastFollowUpAt: { type: Date, default: null },
  followUpRecords: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FollowUpRecord' }],
  attachments: [{ type: String }],
  organization: { type: String },
  isDuplicate: { type: Boolean, default: false },
  status: { type: String, enum: ['private', 'public'], default: 'private' }
}, { timestamps: true });

// 复合索引检测重复
customerSchema.index({ customerName: 1, contact: 1, phone: 1 }, { unique: false });

export const Customer = mongoose.model<ICustomer>('Customer', customerSchema);