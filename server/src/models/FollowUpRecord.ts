import mongoose, { Schema } from 'mongoose';
import { IFollowUpRecord, FollowUpMethod, TodoStatus } from '../types';

const followUpSchema = new Schema<IFollowUpRecord>({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true } as any,
  opportunityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity' } as any,
  content: { type: String, required: true },
  method: { 
    type: String, 
    enum: Object.values(FollowUpMethod), 
    default: FollowUpMethod.PHONE 
  },
  createdBy: { type: String, required: true },
  creatorName: { type: String, required: true },
  audioLink: { type: String },
  attachments: [{ type: String }],
  todo: {
    content: { type: String },
    status: { type: String, enum: Object.values(TodoStatus), default: TodoStatus.PENDING },
    dueDate: { type: Date }
  }
}, { timestamps: true });

// 更新客户最后跟进时间中间件
followUpSchema.post('save', async function(doc) {
  const Customer = mongoose.model('Customer');
  await Customer.findByIdAndUpdate(doc.customerId, {
    lastFollowUpAt: new Date()
  });
});

export const FollowUpRecord = mongoose.model<IFollowUpRecord>('FollowUpRecord', followUpSchema);