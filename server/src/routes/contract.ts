import { Router } from 'express';
import { Contract } from '../models/Contract';
import { Opportunity } from '../models/Opportunity';
import { Notification } from '../models/Notification';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';
import multer from 'multer';
import path from 'path';

const router = Router();

// 文件上传配置
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/contracts'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'contract-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持PDF、Word和图片格式'));
    }
  }
});

// 获取合同列表（支持筛选）
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { page = 1, limit = 10, contractNo, customerName, startDate, endDate, status } = req.query;
    let query: any = {};
    
    if (req.user!.role === "sales") {
      query.salesperson = req.user!._id;
    }
    
    if (contractNo) query.contractNo = new RegExp(contractNo as string, 'i');
    if (status) query.status = status;
    if (startDate && endDate) {
      query.signDate = {
        $gte: new Date(startDate as string),
        $lte: new Date(endDate as string)
      };
    }

    let aggregateQuery: any[] = [{ $match: query }];
    
    if (customerName) {
      aggregateQuery = [
        ...aggregateQuery,
        {
          $lookup: {
            from: 'customers',
            localField: 'customerId',
            foreignField: '_id',
            as: 'customer'
          }
        },
        {
          $match: {
            'customer.customerName': new RegExp(customerName as string, 'i')
          }
        }
      ];
    } else {
      aggregateQuery.push({
        $lookup: {
          from: 'customers',
          localField: 'customerId',
          foreignField: '_id',
          as: 'customer'
        }
      });
    }

    aggregateQuery = [
      ...aggregateQuery,
      {
        $lookup: {
          from: 'opportunities',
          localField: 'opportunityId',
          foreignField: '_id',
          as: 'opportunity'
        }
      },
      { $addFields: {
        customerId: { $arrayElemAt: ['$customer', 0] },
        opportunityId: { $arrayElemAt: ['$opportunity', 0] }
      }},
      { $sort: { signDate: -1 } },
      { $skip: (+page - 1) * +limit },
      { $limit: +limit }
    ];

    const list = await Contract.aggregate(aggregateQuery);
    const total = await Contract.countDocuments(query);
    
    res.json({ data: list, total, page: +page });
  } catch (error) {
    res.status(500).json({ message: '获取失败', error });
  }
});

// 创建合同
router.post('/', 
  authMiddleware, 
  upload.array('attachments', 5), 
  async (req: AuthRequest, res) => {
    try {
      const { contractNo, customerId, opportunityId, signDate, amount, status } = req.body;
      
      const opportunity = await Opportunity.findById(opportunityId);
      if (!opportunity) {
        return res.status(404).json({ message: '商机不存在' });
      }
      
      if (req.user!.role === "sales" && 
          opportunity.salesperson.toString() !== req.user!._id.toString()) {
        return res.status(403).json({ message: '无权操作此商机' });
      }

      const files = req.files as Express.Multer.File[];
      const attachments = files ? files.map(f => `/uploads/contracts/${f.filename}`) : [];

      const contract = new Contract({
        contractNo,
        customerId,
        opportunityId,
        signDate: new Date(signDate),
        salesperson: req.user!._id,
        amount: Number(amount),
        status: status || 'signed',
        attachments
      });

      await contract.save();
      
      if (status === 'signed') {
        await Opportunity.findByIdAndUpdate(opportunityId, {
          stage: '赢单',
          hasContract: true
        });
      }

      res.status(201).json({ message: '创建成功', data: contract });
    } catch (error: any) {
      res.status(500).json({ message: '创建失败', error: error.message });
    }
  }
);

// 添加评论（支持@功能）
router.post('/:id/comments', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { content } = req.body;
    const contract = await Contract.findById(req.params.id);
    
    if (!contract) {
      return res.status(404).json({ message: '合同不存在' });
    }

    const mentionRegex = /@([^@\\s]+)/g;
    const mentions = content.match(mentionRegex) || [];
    const mentionedUserNames = mentions.map((m: string) => m.substring(1));
    
    let mentionedUsers: string[] = [];
    if (mentionedUserNames.length > 0) {
      const User = mongoose.model('User');
      const users = await User.find({ name: { $in: mentionedUserNames } });
      mentionedUsers = users.map((u: any) => u._id.toString());
    }

    const comment = {
      userId: req.user!._id,
      userName: req.user!.name,
      content,
      mentionedUsers,
      createdAt: new Date()
    };

    contract.comments.push(comment as any);
    await contract.save();

    if (mentionedUsers.length > 0) {
      await Notification.insertMany(
        mentionedUsers.map((uid: string) => ({
          userId: uid,
          type: 'contract_comment',
          title: '合同评论提及',
          content: `${req.user!.name}在合同${contract.contractNo}中@了您：${content.substring(0, 50)}...`,
          isRead: false,
          createdAt: new Date()
        }))
      );
    }

    res.json({ message: '评论成功', data: comment });
  } catch (error) {
    res.status(500).json({ message: '评论失败', error });
  }
});

// 获取合同统计（用于仪表盘）
router.get('/stats/summary', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate = new Date();
    if (period === 'month') {
      startDate.setDate(1);
    } else if (period === 'quarter') {
      startDate.setMonth(Math.floor(startDate.getMonth() / 3) * 3, 1);
    } else if (period === 'year') {
      startDate.setMonth(0, 1);
    }
    startDate.setHours(0, 0, 0, 0);

    let matchQuery: any = {
      signDate: { $gte: startDate },
      status: { $in: ['signed', 'executing', 'completed'] }
    };
    
    if (req.user!.role === "sales") {
      matchQuery.salesperson = req.user!._id;
    }

    const stats = await Contract.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalAmount: stats[0]?.totalAmount || 0,
      count: stats[0]?.count || 0,
      period
    });
  } catch (error) {
    res.status(500).json({ message: '统计失败', error });
  }
});

export default router;
