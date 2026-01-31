import { Router } from 'express';
import { Todo } from '../models/Todo';
import { Customer } from '../models/Customer';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';
import { TodoStatus } from '../types';

const router = Router();

// 获取待办列表（销售只看自己的，总监看全部）
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { status, priority, customerId, page = 1, limit = 20 } = req.query;
    let query: any = {};
    
    // 权限控制：销售只能看自己的，总监可以看全部
    if (req.user!.role === 'sales') {
      query.assignee = req.user!._id.toString();
    }
    
    // 筛选条件
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (customerId) query.customerId = customerId;
    
    // 查询待办并关联客户信息
    const todos = await Todo.find(query)
      .populate('customerId', 'customerName')
      .populate('opportunityId', 'name')
      .sort({ dueDate: 1, priority: -1 }) // 按截止时间和优先级排序
      .skip((+page - 1) * +limit)
      .limit(+limit);
    
    const total = await Todo.countDocuments(query);
    
    // 统计信息（用于看板顶部显示）
    const stats = {
      total: await Todo.countDocuments({ ...query, status: TodoStatus.PENDING }),
      overdue: await Todo.countDocuments({ 
        ...query, 
        status: TodoStatus.PENDING, 
        dueDate: { $lt: new Date() } 
      }),
      today: await Todo.countDocuments({
        ...query,
        status: TodoStatus.PENDING,
        dueDate: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
          $lt: new Date(new Date().setHours(23, 59, 59, 999))
        }
      }),
      completed: await Todo.countDocuments({ ...query, status: TodoStatus.COMPLETED })
    };
    
    res.json({
      data: todos,
      total,
      page: +page,
      totalPages: Math.ceil(total / +limit),
      stats // 统计信息
    });
  } catch (error) {
    res.status(500).json({ message: '获取待办列表失败', error });
  }
});

// 创建待办（可以在跟进记录中添加，也可以独立创建）
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { content, customerId, opportunityId, followUpId, assignee, assigneeName, dueDate, priority = '中', reminderAt } = req.body;
    
    // 验证客户存在
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }
    
    // 检查权限：销售只能给自己创建，总监可以指定给任何人
    if (req.user!.role === 'sales' && assignee !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权为他人创建待办' });
    }
    
    const todo = new Todo({
      content,
      customerId,
      opportunityId,
      followUpId,
      assignee,
      assigneeName,
      dueDate,
      priority,
      reminderAt,
      createdBy: req.user!._id,
      creatorName: req.user!.name,
      status: TodoStatus.PENDING
    });
    
    await todo.save();
    res.status(201).json({ message: '创建成功', data: todo });
  } catch (error) {
    res.status(500).json({ message: '创建失败', error });
  }
});

// 更新待办状态（完成/未完成）
router.put('/:id/status', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { status } = req.body;
    const todo = await Todo.findById(req.params.id);
    
    if (!todo) {
      return res.status(404).json({ message: '待办不存在' });
    }
    
    // 权限检查
    if (req.user!.role === 'sales' && 
        todo.assignee !== req.user!._id.toString() && 
        todo.createdBy !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权操作此待办' });
    }
    
    todo.status = status;
    if (status === TodoStatus.COMPLETED) {
      todo.completedAt = new Date();
    } else {
      todo.completedAt = undefined;
    }
    
    await todo.save();
    res.json({ message: '更新成功', data: todo });
  } catch (error) {
    res.status(500).json({ message: '更新失败', error });
  }
});

// 编辑待办
router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) {
      return res.status(404).json({ message: '待办不存在' });
    }
    
    // 权限检查（销售只能编辑分配给自己或自己创建的）
    if (req.user!.role === 'sales' && 
        todo.assignee !== req.user!._id.toString() && 
        todo.createdBy !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权编辑此待办' });
    }
    
    // 总监可以转让责任人
    if (req.body.assignee && req.user!.role === 'director') {
      todo.assignee = req.body.assignee;
      todo.assigneeName = req.body.assigneeName;
    }
    
    // 更新其他字段
    if (req.body.content) todo.content = req.body.content;
    if (req.body.dueDate) todo.dueDate = req.body.dueDate;
    if (req.body.priority) todo.priority = req.body.priority;
    if (req.body.reminderAt) todo.reminderAt = req.body.reminderAt;
    
    await todo.save();
    res.json({ message: '更新成功', data: todo });
  } catch (error) {
    res.status(500).json({ message: '更新失败', error });
  }
});

// 删除待办
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) {
      return res.status(404).json({ message: '待办不存在' });
    }
    
    // 权限检查：只能删除自己创建或分配给自己的，总监可以删除任何
    if (req.user!.role === 'sales' && 
        todo.assignee !== req.user!._id.toString() && 
        todo.createdBy !== req.user!._id.toString()) {
      return res.status(403).json({ message: '无权删除此待办' });
    }
    
    await Todo.findByIdAndDelete(req.params.id);
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除失败', error });
  }
});

// 获取即将到期的待办（用于首页提醒）
router.get('/upcoming', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const days = +(req.query.days || 3); // 默认未来3天
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);
    
    let query: any = {
      status: TodoStatus.PENDING,
      dueDate: { $gte: startDate, $lte: endDate }
    };
    
    if (req.user!.role === 'sales') {
      query.assignee = req.user!._id.toString();
    }
    
    const todos = await Todo.find(query)
      .populate('customerId', 'customerName')
      .sort({ dueDate: 1 });
      
    res.json({ data: todos });
  } catch (error) {
    res.status(500).json({ message: '获取失败', error });
  }
});

export default router;