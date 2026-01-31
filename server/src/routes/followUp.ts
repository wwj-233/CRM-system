import { Router } from 'express';
import { FollowUpRecord } from '../models/FollowUpRecord';
import { Customer } from '../models/Customer';
import { Opportunity } from '../models/Opportunity';
import { Todo } from '../models/Todo';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { FollowUpMethod, TodoStatus } from '../types';
import multer from 'multer';
import path from 'path';

const router = Router();

// 配置文件上传（语音和图片）
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = file.mimetype.startsWith('audio/') ? 'audio' : 'images';
    cb(null, path.join(__dirname, `../../uploads/${type}`));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'audio/mpeg', 'audio/wav', 'audio/mp3'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件类型'));
    }
  }
});

// 获取跟进记录列表（支持按客户或商机筛选）
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { customerId, opportunityId, page = 1, limit = 10 } = req.query;
    let query: any = {};
    
    if (customerId) query.customerId = customerId;
    if (opportunityId) query.opportunityId = opportunityId;
    
    if (req.user!.role === "sales") {
      const customers = await Customer.find({ owner: req.user!._id });
      const customerIds = customers.map((c: any) => c._id);
      query.customerId = { $in: customerIds };
    }

    const records = await FollowUpRecord.find(query)
      .populate('customerId', 'customerName')
      .populate('opportunityId', 'name stage')
      .sort({ createdAt: -1 })
      .skip((+page - 1) * +limit)
      .limit(+limit);

    const total = await FollowUpRecord.countDocuments(query);
    res.json({ data: records, total });
  } catch (error) {
    res.status(500).json({ message: '获取失败', error });
  }
});

// 创建跟进记录（支持语音和图片上传）
router.post('/', 
  authMiddleware, 
  upload.fields([{ name: 'audio', maxCount: 1 }, { name: 'images', maxCount: 9 }]), 
  async (req: AuthRequest, res) => {
    try {
      const { customerId, opportunityId, content, method, todoContent, todoDueDate } = req.body;
      
      const customer = await Customer.findById(customerId);
      if (!customer) return res.status(404).json({ message: '客户不存在' });
      
      if (req.user!.role === "sales" && customer.owner && 
          customer.owner.toString() !== req.user!._id.toString()) {
        return res.status(403).json({ message: '无权操作' });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const audioLink = files?.['audio']?.[0] ? `/uploads/audio/${files['audio'][0].filename}` : undefined;
      const attachments = files?.['images']?.map(f => `/uploads/images/${f.filename}`) || [];

      const record = new FollowUpRecord({
        customerId,
        opportunityId: opportunityId || undefined,
        content,
        method: method || FollowUpMethod.PHONE,
        createdBy: req.user!._id,
        creatorName: req.user!.name,
        audioLink,
        attachments,
        todo: todoContent ? {
          content: todoContent,
          dueDate: todoDueDate ? new Date(todoDueDate) : undefined,
          status: '待完成'
        } : undefined
      });

      await record.save();
      
      // 如果设置了待办，同步创建Todo记录（用于待办看板）
      if (todoContent) {
        // 默认截止时间为明天
        const defaultDueDate = new Date();
        defaultDueDate.setDate(defaultDueDate.getDate() + 1);
        
        const todo = new Todo({
          content: todoContent,
          customerId,
          opportunityId: opportunityId || undefined,
          followUpId: record._id,
          // 跟进记录的待办分配给跟进人自己
          assignee: req.user!._id.toString(),
          assigneeName: req.user!.name,
          dueDate: todoDueDate && todoDueDate !== '' ? new Date(todoDueDate) : defaultDueDate,
          status: TodoStatus.PENDING,
          priority: '中',
          createdBy: req.user!._id,
          creatorName: req.user!.name
        });
        await todo.save();
      }
      
      if (opportunityId) {
        await Opportunity.findByIdAndUpdate(opportunityId, {
          $push: { followUpRecords: record._id }
        });
      }

      res.status(201).json({ message: '添加成功', data: record });
    } catch (error) {
      res.status(500).json({ message: '添加失败', error });
    }
  }
);

// 语音转文字（预留接口，需接入百度/讯飞API）
router.post('/:id/transcribe', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const record = await FollowUpRecord.findById(req.params.id);
    if (!record || !record.audioLink) {
      return res.status(404).json({ message: '记录或音频不存在' });
    }

    res.json({ message: '语音识别功能待接入第三方API' });
  } catch (error) {
    res.status(500).json({ message: '识别失败', error });
  }
});

// 完成待办
router.put('/:id/todo/complete', authMiddleware, async (req: AuthRequest, res) => {
  try {
    // 更新跟进记录中的待办状态
    await FollowUpRecord.findByIdAndUpdate(req.params.id, {
      'todo.status': '已完成'
    });
    
    // 同步更新独立的Todo记录状态
    await Todo.findOneAndUpdate(
      { followUpId: req.params.id },
      { 
        status: TodoStatus.COMPLETED,
        completedAt: new Date()
      }
    );
    
    res.json({ message: '已标记完成' });
  } catch (error) {
    res.status(500).json({ message: '更新失败' });
  }
});

// 更新跟进记录
router.put('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const record = await FollowUpRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: '跟进记录不存在' });
    }

    // 检查权限：只有创建者或总监可以编辑
    if (req.user!.role !== "director" && record.createdBy !== req.user!._id) {
      return res.status(403).json({ message: '无权编辑此记录' });
    }

    const { content, method, todoContent, todoDueDate, todoStatus } = req.body;
    const updateData: any = {};
    
    if (content) updateData.content = content;
    if (method) updateData.method = method;
    
    // 更新待办信息
    if (todoContent !== undefined || todoDueDate !== undefined || todoStatus !== undefined) {
      updateData.todo = record.todo || {};
      if (todoContent !== undefined) updateData.todo.content = todoContent;
      if (todoDueDate !== undefined) updateData.todo.dueDate = todoDueDate ? new Date(todoDueDate) : undefined;
      if (todoStatus !== undefined) updateData.todo.status = todoStatus;
    }

    const updated = await FollowUpRecord.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    // 同步更新关联的Todo记录
    if (record.todo && (todoContent !== undefined || todoStatus !== undefined)) {
      const todoUpdate: any = {};
      if (todoContent !== undefined) todoUpdate.content = todoContent;
      if (todoStatus !== undefined) todoUpdate.status = todoStatus;
      
      await Todo.findOneAndUpdate(
        { followUpId: req.params.id },
        todoUpdate
      );
    }

    res.json({ message: '更新成功', data: updated });
  } catch (error) {
    res.status(500).json({ message: '更新失败', error });
  }
});

// 删除跟进记录
router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const record = await FollowUpRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: '跟进记录不存在' });
    }

    // 检查权限：只有创建者或总监可以删除
    if (req.user!.role !== "director" && record.createdBy !== req.user!._id) {
      return res.status(403).json({ message: '无权删除此记录' });
    }

    // 删除关联的Todo记录
    if (record.todo) {
      await Todo.deleteOne({ followUpId: req.params.id });
    }

    // 删除跟进记录
    await FollowUpRecord.findByIdAndDelete(req.params.id);

    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除失败', error });
  }
});

export default router;
