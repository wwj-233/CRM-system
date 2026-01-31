import { Router } from 'express';
import { Opportunity } from '../models/Opportunity';
import { Customer } from '../models/Customer';
import { Notification } from '../models/Notification';
import { Salesperson } from '../models/Salesperson';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';
import { OpportunityStage } from "../types";

const router = Router();

// 获取商机看板数据（按阶段分组）
router.get('/board', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { region } = req.query;
    let query: any = {};
    
    if (req.user!.role === "sales") {
      const salesperson = await Salesperson.findOne({ userId: req.user!._id });
      if (salesperson) {
        query.region = salesperson.region;
      }
    } else if (region) {
      query.region = region;
    }

    const opportunities = await Opportunity.find(query)
      .populate('customerId', 'customerName')
      .populate('salesperson', 'name')
      .sort({ updatedAt: -1 });

    const boardData = Object.values(OpportunityStage).map(stage => ({
      stage,
      items: opportunities.filter(opp => opp.stage === stage)
    }));

    res.json(boardData);
  } catch (error) {
    res.status(500).json({ message: '获取看板失败', error });
  }
});

// 获取商机列表（表格视图）
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { page = 1, limit = 10, stage, region, salespersonId, search } = req.query;
    let query: any = {};
    
    if (stage) query.stage = stage;
    if (region) query.region = region;
    if (salespersonId) query.salesperson = salespersonId;
    
    if (req.user!.role === "sales") {
      query.salesperson = req.user!._id;
    }

    // 搜索功能：搜索商机名称或关联客户名称
    if (search && typeof search === 'string') {
      const searchRegex = new RegExp(search, 'i');
      // 先搜索匹配的客户
      const customers = await Customer.find({ customerName: searchRegex }).select('_id');
      const customerIds = customers.map(c => c._id);
      
      query.$or = [
        { name: searchRegex },
        { customerId: { $in: customerIds } }
      ];
    }

    const list = await Opportunity.find(query)
      .populate('customerId', 'customerName contact')
      .populate('createdBy', 'name')
      .skip((+page - 1) * +limit)
      .limit(+limit)
      .sort({ updatedAt: -1 });

    const total = await Opportunity.countDocuments(query);
    res.json({ data: list, total, page: +page });
  } catch (error) {
    res.status(500).json({ message: '获取列表失败', error });
  }
});

// 创建商机（自动继承客户所属销售信息）
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { customerId, name, description, businessValue, expectedDate, stage, region } = req.body;
    
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    // 公海客户（owner为null）允许创建，归属当前登录人
    if (req.user!.role === "sales" && customer.owner && 
        customer.owner.toString() !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权为该客户创建商机' });
    }

    // 如果客户没有owner（公海），则商机归属当前创建人
    const salespersonId = customer.owner || req.user!._id;
    const sp = customer.owner ? await Salesperson.findOne({ userId: customer.owner }) : null;

    const opportunity = new Opportunity({
      name,
      customerId,
      description,
      stage: stage || '待接触',
      salesperson: salespersonId,
      region: region || sp?.region || '国内',
      salesLeader: customer.salesLeader,
      businessValue,
      expectedDate,
      createdBy: req.user!._id
    });

    await opportunity.save();
    res.status(201).json({ message: '创建成功', data: opportunity });
  } catch (error) {
    res.status(500).json({ message: '创建失败', error });
  }
});

// 拖拽更新阶段（看板使用）
router.put('/:id/stage', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { stage } = req.body;
    const opportunity = await Opportunity.findById(req.params.id);
    
    if (!opportunity) {
      return res.status(404).json({ message: '商机不存在' });
    }

    if (req.user!.role === "sales" && 
        opportunity.salesperson.toString() !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权修改此商机' });
    }

    opportunity.stage = stage;
    await opportunity.save();
    res.json({ message: '阶段更新成功', data: opportunity });
  } catch (error) {
    res.status(500).json({ message: '更新失败', error });
  }
});

// 更新商机信息
router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) {
      return res.status(404).json({ message: '商机不存在' });
    }

    if (req.user!.role === "sales" && 
        opportunity.salesperson.toString() !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权修改此商机' });
    }

    const updated = await Opportunity.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    res.json({ message: '更新成功', data: updated });
  } catch (error) {
    res.status(500).json({ message: '更新失败', error });
  }
});

// 删除商机
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) {
      return res.status(404).json({ message: '商机不存在' });
    }

    if (req.user!.role === "sales" && 
        opportunity.salesperson.toString() !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权删除此商机' });
    }

    await Opportunity.findByIdAndDelete(req.params.id);
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除失败', error });
  }
});

// 获取未读提醒（用于前端轮询）
router.get('/notifications/unread', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const notifications = await Notification.find({
      userId: req.user!._id,
      isRead: false
    }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: '获取提醒失败' });
  }
});

// 标记提醒已读
router.put('/notifications/:id/read', authMiddleware, async (req: AuthRequest, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ message: '已标记为已读' });
  } catch (error) {
    res.status(500).json({ message: '更新失败' });
  }
});

export default router;
