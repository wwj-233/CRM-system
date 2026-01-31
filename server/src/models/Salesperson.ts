import mongoose, { Schema } from 'mongoose';
import { ISalesperson, Region } from '../types';

const salespersonSchema = new Schema<ISalesperson>({
  userId: { type: String, ref: 'User', required: true, unique: true },
  name: { type: String, required: true },
  region: { type: String, enum: Object.values(Region), required: true },
  workLocation: { type: String, required: true },
  salesLeader: { type: String, required: true }
}, { timestamps: true });

export const Salesperson = mongoose.model<ISalesperson>('Salesperson', salespersonSchema);