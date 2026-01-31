import mongoose from 'mongoose';
import { User } from '../models/User';
import { Salesperson } from '../models/Salesperson';
import dotenv from 'dotenv';

dotenv.config();

const initData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system');
    
    await User.deleteMany({});
    await Salesperson.deleteMany({});

    // 创建总监账号
    const director = new User({
      username: 'admin',
      password: 'admin123',
      role: 'director',
      name: '销售总监'
    });
    await director.save();

    // 创建销售账号 sales1 和 sales2
    const sales1 = new User({
      username: 'sales1',
      password: 'sales123',
      role: 'sales',
      name: '张三'
    });
    await sales1.save();

    const sales2 = new User({
      username: 'sales2',
      password: 'sales123',
      role: 'sales',
      name: '李四'
    });
    await sales2.save();

    // 创建销售人员档案
    await Salesperson.create([
      {
        userId: sales1._id,
        name: '张三',
        region: '国内',
        workLocation: '北京',
        salesLeader: '销售总监'
      },
      {
        userId: sales2._id,
        name: '李四',
        region: '东南亚',
        workLocation: '上海',
        salesLeader: '销售总监'
      }
    ]);

    console.log('初始化数据完成');
    console.log('总监账号: admin / admin123');
    console.log('销售账号1: sales1 / sales123');
    console.log('销售账号2: sales2 / sales123');
    
    process.exit(0);
  } catch (error) {
    console.error('初始化失败:', error);
    process.exit(1);
  }
};

initData();