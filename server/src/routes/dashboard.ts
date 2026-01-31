import { Router } from 'express';
import { Contract } from '../models/Contract';
import { Opportunity } from '../models/Opportunity';
import { Customer } from '../models/Customer';
import { PublicSeaLog } from '../models/PublicSeaLog';
import { OpportunityStage } from "../types";
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';

const router = Router();

// 核心指标卡片数据
router.get('/metrics', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const firstDayOfQuarter = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3, 1);
    
    let matchQuery: any = {};
    if (req.user!.role === "sales") {
      matchQuery.salesperson = req.user!._id;
    }

    const customerQuery = req.user!.role === "sales" ? { owner: req.user!._id } : {};
    const customerCount = await Customer.countDocuments(customerQuery);

    const activeOpportunities = await Opportunity.countDocuments({
      ...matchQuery,
      stage: { $nin: [OpportunityStage.WON, OpportunityStage.API_TEST_SUSPENDED] }
    });

    const monthContracts = await Contract.aggregate([
      { 
        $match: { 
          ...matchQuery, 
          signDate: { $gte: firstDayOfMonth },
          status: { $in: ['signed', 'executing', 'completed'] }
        } 
      },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const quarterContracts = await Contract.aggregate([
      { 
        $match: { 
          ...matchQuery, 
          signDate: { $gte: firstDayOfQuarter } 
        } 
      },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekNewContracts = await Contract.countDocuments({
      ...matchQuery,
      createdAt: { $gte: weekAgo }
    });

    res.json({
      customerCount,
      activeOpportunities,
      monthAmount: monthContracts[0]?.total || 0,
      quarterAmount: quarterContracts[0]?.total || 0,
      weekNewContracts
    });
  } catch (error) {
    res.status(500).json({ message: '获取指标失败', error });
  }
});

// 转化率漏斗数据
router.get('/funnel', authMiddleware, async (req: AuthRequest, res) => {
  try {
    let matchQuery: any = {};
    if (req.user!.role === "sales") {
      matchQuery.salesperson = req.user!._id;
    }

    const stages = Object.values(OpportunityStage);
    const counts = await Promise.all(
      stages.map(stage => 
        Opportunity.countDocuments({ ...matchQuery, stage })
      )
    );

    const funnelData = stages.map((stage, index) => ({
      stage,
      count: counts[index],
      conversionRate: index === 0 ? 100 : counts[index-1] > 0 ? 
        ((counts[index] / counts[index-1]) * 100).toFixed(2) : 0
    }));

    res.json(funnelData);
  } catch (error) {
    res.status(500).json({ message: '获取漏斗数据失败', error });
  }
});

// 销售排行榜
router.get('/ranking', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate = new Date();
    if (period === 'month') startDate.setDate(1);
    else if (period === 'quarter') startDate.setMonth(Math.floor(startDate.getMonth() / 3) * 3, 1);
    else if (period === 'year') startDate.setMonth(0, 1);

    const pipeline = [
      { 
        $match: { 
          signDate: { $gte: startDate },
          status: { $in: ['signed', 'executing', 'completed'] }
        } 
      },
      {
        $group: {
          _id: '$salesperson',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 as 1 | -1 } },
      { $limit: 10 }
    ];

    const result = await Contract.aggregate(pipeline);
    
    const User = mongoose.model('User');
    const populated = await User.populate(result, { 
      path: '_id', 
      select: 'name' 
    });

    res.json(populated.map((item: any) => ({
      salesperson: item._id?.name || '未知',
      totalAmount: item.totalAmount,
      count: item.count
    })));
  } catch (error) {
    res.status(500).json({ message: '获取排行榜失败', error });
  }
});

// 客户区域分布统计（用于地图）
router.get('/region-distribution', authMiddleware, async (req: AuthRequest, res) => {
  try {
    let matchQuery: any = {};
    if (req.user!.role === "sales") {
      matchQuery.owner = req.user!._id;
    }

    const distribution = await Customer.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$region',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json(distribution.map((item: any) => ({
      region: item._id,
      count: item.count
    })));
  } catch (error) {
    res.status(500).json({ message: '获取分布失败', error });
  }
});

// 客户场景占比
router.get('/scene-stats', authMiddleware, async (req: AuthRequest, res) => {
  try {
    let matchQuery: any = {};
    if (req.user!.role === "sales") {
      matchQuery.owner = req.user!._id;
    }

    const stats = await Customer.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$scene',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json(stats.map((item: any) => ({
      scene: item._id,
      count: item.count
    })));
  } catch (error) {
    res.status(500).json({ message: '获取场景统计失败', error });
  }
});

// 公海释放日志（仅总监）
router.get('/public-sea-logs', 
  authMiddleware, 
  roleMiddleware(["director"]), 
  async (req: AuthRequest, res) => {
    try {
      const { page = 1, limit = 10 } = req.query;
      const logs = await PublicSeaLog.find()
        .populate('customerId', 'customerName')
        .sort({ releasedAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit);

      const total = await PublicSeaLog.countDocuments();
      res.json({ data: logs, total });
    } catch (error) {
      res.status(500).json({ message: '获取日志失败', error });
    }
  }
);

// 重复客户全局视图（仅总监）
router.get('/duplicate-customers', 
  authMiddleware, 
  roleMiddleware(["director"]), 
  async (req: AuthRequest, res) => {
    try {
      const duplicates = await Customer.aggregate([
        {
          $match: { isDuplicate: true }
        },
        {
          $group: {
            _id: { name: '$customerName', contact: '$contact', phone: '$phone' },
            records: { $push: '$$ROOT' },
            count: { $sum: 1 }
          }
        },
        {
          $match: { count: { $gt: 1 } }
        }
      ]);

      res.json(duplicates);
    } catch (error) {
      res.status(500).json({ message: '获取重复客户失败', error });
    }
  }
);

export default router;
