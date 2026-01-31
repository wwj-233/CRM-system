import { Router } from 'express';
import { Customer } from '../models/Customer';
import { FollowUpRecord } from '../models/FollowUpRecord';
import { PublicSeaLog } from '../models/PublicSeaLog';
import { User } from '../models/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// 检查重复客户
const checkDuplicate = async (customerName: string, contact: string, phone: string) => {
  const existing = await Customer.findOne({ customerName, contact, phone });
  return existing;
};

// 获取客户列表
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { page = 1, limit = 10, keyword, status } = req.query;
    let query: any = {};
    
    // 公海池数据互通：销售总监和销售都能看到公海池
    // 我的客户：只看自己；公海池：不看owner
    // status=all 表示查看全部（用于下拉选择）
    if (req.user!.role === "sales" && status !== 'all') {
      if (status === 'public') {
        query.status = 'public';
      } else {
        query.owner = req.user!._id;
      }
    }
    
    if (status && status !== 'all') query.status = status;
    if (keyword) {
      query.$or = [
        { customerName: new RegExp(keyword as string, 'i') },
        { contact: new RegExp(keyword as string, 'i') },
        { phone: new RegExp(keyword as string, 'i') }
      ];
    }

    const customers = await Customer.find(query)
      .populate('owner', 'name')
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .sort({ createdAt: -1 });

    const total = await Customer.countDocuments(query);

    res.json({
      data: customers,
      total,
      page: +page,
      totalPages: Math.ceil(total / +limit)
    });
  } catch (error) {
    res.status(500).json({ message: '获取客户列表失败', error });
  }
});

// 创建客户
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { customerName, contact, phone, forceSubmit } = req.body;
    
    if (!forceSubmit) {
      const duplicate = await checkDuplicate(customerName, contact, phone);
      if (duplicate) {
        return res.status(409).json({ 
          message: '检测到重复客户', 
          duplicate: true,
          data: duplicate 
        });
      }
    }

    const customer = new Customer({
      ...req.body,
      owner: req.user!._id,
      isDuplicate: forceSubmit || false,
      lastFollowUpAt: new Date(),
      salesLeader: req.user!.name,
    });

    await customer.save();
    res.status(201).json({ message: '创建成功', data: customer });
  } catch (error) {
    res.status(500).json({ message: '创建失败', error });
  }
});

// 更新客户
router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    if (customer.owner.toString() !== req.user!._id.toString() && 
        req.user!.role !== "director") {
      return res.status(403).json({ message: '无权编辑此客户' });
    }

    if (req.body.followUpRecords) {
      req.body.lastFollowUpAt = new Date();
    }

    const updated = await Customer.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({ message: '更新成功', data: updated });
  } catch (error) {
    res.status(500).json({ message: '更新失败', error });
  }
});

// 转移客户所有权
router.post('/:id/transfer', authMiddleware, roleMiddleware(["director"]), async (req: AuthRequest, res) => {
  try {
    const { newOwnerId } = req.body;
    const customer = await Customer.findById(req.params.id);
    
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    const oldOwner = customer.owner;
    customer.owner = newOwnerId;
    await customer.save();

    console.log(`客户 ${customer.customerName} 从 ${oldOwner} 转移给 ${newOwnerId}`);

    res.json({ message: '转移成功', data: customer });
  } catch (error) {
    res.status(500).json({ message: '转移失败', error });
  }
});

// 添加跟进记录
router.post('/:id/follow-up', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { content } = req.body;
    const customer = await Customer.findById(req.params.id);
    
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    if (customer.owner.toString() !== req.user!._id.toString() && 
        req.user!.role !== "director") {
      return res.status(403).json({ message: '无权操作' });
    }

    const record = new FollowUpRecord({
      customerId: customer._id,
      content,
      createdBy: req.user!.name
    });

    await record.save();
    
    customer.lastFollowUpAt = new Date();
    customer.followUpRecords.push(record._id as any);
    await customer.save();

    res.status(201).json({ message: '添加跟进记录成功', data: record });
  } catch (error) {
    res.status(500).json({ message: '添加失败', error });
  }
});

// 释放到公海
router.post('/:id/release', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    if (customer.owner.toString() !== req.user!._id.toString() && 
        req.user!.role !== "director") {
      return res.status(403).json({ message: '无权操作' });
    }

    await PublicSeaLog.create({
      customerId: customer._id,
      customerName: customer.customerName,
      releasedBy: req.user!._id,
      releasedByName: req.user!.name,
      reason: '手动释放到公海'
    });

    customer.status = 'public';
    customer.owner = null as any;
    await customer.save();

    res.json({ message: '已释放到公海' });
  } catch (error) {
    res.status(500).json({ message: '操作失败', error });
  }
});

// 认领公海客户
router.post('/:id/claim', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    
    if (!customer || customer.status !== 'public') {
      return res.status(404).json({ message: '客户不存在或不在公海' });
    }

    customer.status = 'private';
    customer.owner = req.user!._id;
    customer.lastFollowUpAt = new Date();
    await customer.save();

    res.json({ message: '认领成功', data: customer });
  } catch (error) {
    res.status(500).json({ message: '认领失败', error });
  }
});

export default router;
