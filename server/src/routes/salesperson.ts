import { Router } from 'express';
import { Salesperson } from '../models/Salesperson';
import { User } from '../models/User';
import { authMiddleware, roleMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// 获取销售人员列表
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    let query = {};
    if (req.user!.role === "sales") {
      query = { userId: req.user!._id };
    }
    const salespeople = await Salesperson.find(query).populate('userId', 'username role');
    res.json(salespeople);
  } catch (error) {
    res.status(500).json({ message: '获取销售人员列表失败', error });
  }
});

// 创建销售人员
router.post('/', authMiddleware, roleMiddleware(["director"]), async (req: AuthRequest, res) => {
  try {
    const { username, password, name, region, workLocation, salesLeader } = req.body;
    const user = new User({
      username,
      password,
      role: "sales",
      name
    });
    await user.save();
    const salesperson = new Salesperson({
      userId: user._id,
      name,
      region,
      workLocation,
      salesLeader
    });
    await salesperson.save();
    res.status(201).json({ message: '创建成功', data: salesperson });
  } catch (error) {
    res.status(500).json({ message: '创建失败', error });
  }
});

// 更新销售人员
router.put('/:id', authMiddleware, roleMiddleware(["director"]), async (req: AuthRequest, res) => {
  try {
    const salesperson = await Salesperson.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json({ message: '更新成功', data: salesperson });
  } catch (error) {
    res.status(500).json({ message: '更新失败', error });
  }
});

// 删除销售人员
router.delete('/:id', authMiddleware, roleMiddleware(["director"]), async (req: AuthRequest, res) => {
  try {
    const salesperson = await Salesperson.findById(req.params.id);
    if (salesperson) {
      await User.findByIdAndDelete(salesperson.userId);
      await Salesperson.findByIdAndDelete(req.params.id);
    }
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除失败', error });
  }
});

export default router;
