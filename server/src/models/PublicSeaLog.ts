import mongoose, { Schema } from 'mongoose';
import { PublicSeaLogDoc } from '../types';

const publicSeaLogSchema = new Schema<PublicSeaLogDoc>({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true } as any,
  customerName: { type: String, required: true },
  releasedBy: { type: String, ref: 'User', required: true },
  releasedByName: { type: String, required: true },
  reason: { type: String, default: '30天未跟进自动释放' },
  releasedAt: { type: Date, default: Date.now }
});

export const PublicSeaLog = mongoose.model<PublicSeaLogDoc>('PublicSeaLog', publicSeaLogSchema);