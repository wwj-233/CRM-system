import mongoose, { Schema } from 'mongoose';
import { IOpportunity, OpportunityStage } from '../types';

const opportunitySchema = new Schema<IOpportunity>({
  name: { type: String, required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true } as any,
  description: { type: String },
  salesperson: { type: String, ref: 'User', required: true },
  stage: { 
    type: String, 
    enum: Object.values(OpportunityStage), 
    default: OpportunityStage.PENDING 
  },
  region: { type: String, required: true },
  salesLeader: { type: String, required: true },
  businessValue: { type: Number, default: 0 },
  expectedDate: { type: Date, required: true },
  createdBy: { type: String, ref: 'User', required: true },
  hasContract: { type: Boolean, default: false }
}, { timestamps: true });

// 索引优化看板查询
opportunitySchema.index({ stage: 1, region: 1 });
opportunitySchema.index({ expectedDate: 1 });

export const Opportunity = mongoose.model<IOpportunity>('Opportunity', opportunitySchema);