import mongoose from 'mongoose';
import { User } from '../models/User';
import { Salesperson } from '../models/Salesperson';
import { Customer } from '../models/Customer';
import { Opportunity } from '../models/Opportunity';
import { Contract } from '../models/Contract';
import { FollowUpRecord } from '../models/FollowUpRecord';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Region, CustomerScene, OpportunityStage, FollowUpMethod } from '../types';

dotenv.config();

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomItem = <T>(arr: T[]): T => arr[randomInt(0, arr.length - 1)];
const randomDate = (start: Date, end: Date) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

const initData = async () => {
  try {
    console.log('🚀 开始初始化数据...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system');
    
    await User.deleteMany({});
    await Salesperson.deleteMany({});
    await Customer.deleteMany({});
    await Opportunity.deleteMany({});
    await Contract.deleteMany({});
    await FollowUpRecord.deleteMany({});

    console.log('👔 创建总监账号...');
    const director = await User.create({
      username: 'admin',
      password: await bcrypt.hash('admin123', 10),
      role: 'director',
      name: '销售总监'
    });

    console.log('👥 创建销售人员账号...');
    const salespeople = [];
    const regions = Object.values(Region);
    const locations = ['北京总部', '上海分部', '深圳办公室', '杭州办事处', '广州中心'];
    
    for (let i = 1; i <= 15; i++) {
      const hashedPassword = await bcrypt.hash('sales123', 10);
      const user = await User.create({
        username: `sales${i}`,
        password: hashedPassword,
        role: 'sales',
        name: `销售${i}号`
      });

      const salesperson = await Salesperson.create({
        userId: user._id,
        name: `销售${i}号`,
        region: randomItem(regions),
        workLocation: randomItem(locations),
        salesLeader: '销售总监'
      });

      salespeople.push({ user, salesperson });
      console.log(`   ✓ 创建销售${i}号 (${salesperson.region})`);
    }

    console.log('🏢 创建客户数据...');
    const scenes = Object.values(CustomerScene);
    const companySuffixes = ['科技有限公司', '信息技术有限公司', '软件股份有限公司', '网络科技有限公司', '智能科技有限公司'];
    const customers = [];
    
    for (const { user, salesperson } of salespeople) {
      const customerCount = randomInt(5, 10);
      
      for (let j = 0; j < customerCount; j++) {
        const companyName = `${randomItem(['阿里云', '腾讯', '字节', '美团', '滴滴', '快手', '京东', '百度', '华为', '小米'])}${randomItem(companySuffixes)}`;
        
        const customer = await Customer.create({
          customerName: companyName,
          contact: `张${String.fromCharCode(65 + j)}经理`,
          scene: randomItem(scenes),
          scale: randomItem(['50人以下', '50-200人', '200-1000人', '1000人以上']),
          phone: `1${randomInt(3, 9)}${randomInt(100000000, 999999999)}`,
          position: randomItem(['CTO', 'CEO', 'VP', '技术总监', '采购经理']),
          owner: user._id,
          salesLeader: '销售总监',
          lastFollowUpAt: randomDate(new Date(2024, 0, 1), new Date()),
          organization: `${companyName}技术研发部-采购部-决策层`,
          isDuplicate: Math.random() > 0.95,
          status: 'private',
          createdAt: randomDate(new Date(2024, 0, 1), new Date())
        });

        customers.push({ customer, userId: user._id, salesperson });

        const methods = Object.values(FollowUpMethod);
        const followUpCount = randomInt(2, 3);
        
        for (let k = 0; k < followUpCount; k++) {
          const content = randomItem([
            '初次拜访，介绍了产品核心功能，客户表现出兴趣',
            '电话沟通需求细节，客户正在对比友商方案',
            '现场演示系统，技术负责人认可我们的技术架构',
            '商务谈判，讨论价格和服务条款',
            '跟进测试进度，目前API测试进展顺利',
            '客户提出定制需求，正在评估工作量'
          ]);

          await FollowUpRecord.create({
            customerId: customer._id,
            content: `${content}。客户反馈：${randomItem(['积极', '谨慎考虑', '需要汇报', '预算待审批', '需技术评估'])}`,
            method: randomItem(methods),
            createdBy: user._id,
            creatorName: salesperson.name,
            createdAt: randomDate(new Date(2024, 1, 1), new Date()),
            attachments: k === 0 ? ['/uploads/images/sample1.jpg'] : [],
            todo: k === followUpCount - 1 && Math.random() > 0.5 ? {
              content: randomItem(['发送正式报价单', '提供POC环境', '安排高层拜访', '准备合同草案']),
              status: randomItem(['待完成', '已完成']),
              dueDate: new Date(Date.now() + randomInt(1, 14) * 24 * 60 * 60 * 1000)
            } : undefined
          });
        }
      }
    }
    console.log(`   ✓ 创建 ${customers.length} 个客户，${await FollowUpRecord.countDocuments()} 条跟进记录`);

    console.log('💼 创建商机数据...');
    const stages = Object.values(OpportunityStage);
    const opportunities = [];
    const oppCount = randomInt(20, 30);
    
    for (let i = 0; i < oppCount; i++) {
      const { user, salesperson } = randomItem(salespeople);
      const customerData = customers.find(c => c.userId.toString() === user._id.toString());
      if (!customerData) continue;

      const stage = randomItem(stages);
      const expectedValue = randomInt(5, 200) * 1000;
      
      const opportunity = await Opportunity.create({
        name: `${customerData.customer.customerName}-Agentic应用项目`,
        customerId: customerData.customer._id,
        description: randomItem([
          '客户需要构建基于大模型的智能客服系统',
          '企业知识库管理与应用项目',
          'AI Coding助手集成方案',
          '智能数据分析平台建设项目',
          '大模型微调与私有化部署'
        ]),
        salesperson: user._id,
        stage: stage,
        region: salesperson.region,
        salesLeader: '销售总监',
        businessValue: expectedValue,
        expectedDate: randomDate(new Date(2024, 6, 1), new Date(2024, 11, 31)),
        createdBy: user._id,
        hasContract: stage === OpportunityStage.WON,
        createdAt: randomDate(new Date(2024, 2, 1), new Date())
      });

      await FollowUpRecord.create({
        customerId: customerData.customer._id,
        opportunityId: opportunity._id,
        content: `针对${stage}阶段的专项跟进：${randomItem(['方案已发送', '等待客户反馈', '技术评估中', '商务谈判中'])}`,
        method: randomItem(Object.values(FollowUpMethod)),
        createdBy: user._id,
        creatorName: salesperson.name,
        createdAt: randomDate(new Date(2024, 3, 1), new Date())
      });

      opportunities.push({ opportunity, user, customer: customerData.customer });
    }
    console.log(`   ✓ 创建 ${opportunities.length} 个商机`);

    console.log('📝 创建合同样本...');
    const wonOpportunities = opportunities.filter(o => o.opportunity.stage === OpportunityStage.WON);
    const contractCount = Math.min(randomInt(5, 10), wonOpportunities.length);
    const contractStatuses = ['draft', 'signed', 'executing', 'completed'];
    
    for (let i = 0; i < contractCount; i++) {
      const { opportunity, user, customer } = wonOpportunities[i];
      const amount = opportunity.businessValue * (0.8 + Math.random() * 0.4);
      
      await Contract.create({
        contractNo: `HT-${new Date().getFullYear()}-${String(i + 1).padStart(4, '0')}`,
        customerId: customer._id,
        opportunityId: opportunity._id,
        signDate: randomDate(new Date(2024, 4, 1), new Date()),
        salesperson: user._id,
        amount: Math.floor(amount),
        status: randomItem(contractStatuses) as any,
        attachments: i === 0 ? ['/uploads/contracts/sample.pdf'] : [],
        comments: [
          {
            userId: director._id,
            userName: '销售总监',
            content: `@${user.name} 请注意该合同的交付时间节点，确保按时交付`,
            mentionedUsers: [user._id.toString()],
            createdAt: new Date(Date.now() - randomInt(1, 7) * 24 * 60 * 60 * 1000)
          },
          {
            userId: user._id,
            userName: user.name,
            content: '收到，已协调技术部门排期',
            mentionedUsers: [],
            createdAt: new Date(Date.now() - randomInt(1, 3) * 24 * 60 * 60 * 1000)
          }
        ]
      });
    }
    console.log(`   ✓ 创建 ${contractCount} 份合同`);

    console.log('\n✅ 初始化完成！');
    console.log('登录账号：');
    console.log('─────────────────────────────────');
    console.log('👑 销售总监: admin / admin123');
    console.log('👤 销售人员: sales1 ~ sales15 / sales123');
    console.log('─────────────────────────────────');
    console.log('\n数据概览：');
    console.log(`• 销售人员：15 人`);
    console.log(`• 客户总数：${customers.length} 个`);
    console.log(`• 商机总数：${opportunities.length} 个`);
    console.log(`• 合同样本：${contractCount} 份`);
    console.log(`• 跟进记录：${await FollowUpRecord.countDocuments()} 条`);
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ 初始化失败:', error);
    process.exit(1);
  }
};

initData();