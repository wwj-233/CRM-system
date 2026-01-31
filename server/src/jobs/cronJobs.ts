import cron from 'node-cron';
import { Opportunity } from '../models/Opportunity';
import { Contract } from '../models/Contract';
import { Notification } from '../models/Notification';
import { Customer } from '../models/Customer';
import { PublicSeaLog } from '../models/PublicSeaLog';
import { OpportunityStage } from '../types';

// 每日凌晨2点检查到期商机提醒（提前7天和1天）
export const startOpportunityReminderJob = () => {
  cron.schedule('0 2 * * *', async () => {
    console.log('【定时任务】检查商机到期提醒...');
    const now = new Date();
    const sevenDaysLater = new Date(now);
    sevenDaysLater.setDate(now.getDate() + 7);
    const oneDayLater = new Date(now);
    oneDayLater.setDate(now.getDate() + 1);

    try {
      // 查找7天后到期的商机
      const sevenDaysOpps = await Opportunity.find({
        expectedDate: {
          $gte: new Date(sevenDaysLater.setHours(0,0,0,0)),
          $lt: new Date(sevenDaysLater.setHours(23,59,59,999))
        },
        stage: { $ne: OpportunityStage.WON }
      });

      // 查找1天后到期的商机
      const oneDayOpps = await Opportunity.find({
        expectedDate: {
          $gte: new Date(oneDayLater.setHours(0,0,0,0)),
          $lt: new Date(oneDayLater.setHours(23,59,59,999))
        },
        stage: { $ne: OpportunityStage.WON }
      });

      // 创建提醒通知
      const notifications = [
        ...sevenDaysOpps.map(opp => ({
          userId: opp.salesperson,
          type: 'opportunity_due' as const,
          title: '商机即将到期提醒',
          content: `商机"${opp.name}"预计将在7天后（${opp.expectedDate.toLocaleDateString()}）到期，请及时跟进`
        })),
        ...sevenDaysOpps.map(opp => ({
          userId: opp.salesLeader,
          type: 'opportunity_due' as const,
          title: '团队商机到期提醒',
          content: `您团队的商机"${opp.name}"将在7天后到期`
        })),
        ...oneDayOpps.map(opp => ({
          userId: opp.salesperson,
          type: 'opportunity_due' as const,
          title: '商机即将到期（ urgent！）',
          content: `商机"${opp.name}"预计明天到期！`
        })),
        ...oneDayOpps.map(opp => ({
          userId: opp.salesLeader,
          type: 'opportunity_due' as const,
          title: '团队商机紧急到期提醒',
          content: `您团队的商机"${opp.name}"明天到期！`
        }))
      ];

      if (notifications.length > 0) {
        await Notification.insertMany(notifications);
        console.log(`【定时任务】已创建${notifications.length}条到期提醒`);
      }
    } catch (error) {
      console.error('【定时任务】商机提醒失败:', error);
    }
  });
};

// 每小时检查新签合同，自动更新商机状态为赢单
export const startContractSyncJob = () => {
  cron.schedule('0 * * * *', async () => {
    console.log('【定时任务】同步合同状态...');
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const newContracts = await Contract.find({
        status: 'signed',
        createdAt: { $gte: oneHourAgo }
      });

      for (const contract of newContracts) {
        const opportunity = await Opportunity.findById(contract.opportunityId);
        if (opportunity && opportunity.stage !== OpportunityStage.WON) {
          opportunity.stage = OpportunityStage.WON;
          opportunity.hasContract = true;
          await opportunity.save();
          
          await Notification.create({
            userId: opportunity.salesperson,
            type: 'contract_won',
            title: '商机自动赢单',
            content: `商机"${opportunity.name}"已生成合同，自动标记为赢单`
          });
        }
      }
      
      if (newContracts.length > 0) {
        console.log(`【定时任务】已更新${newContracts.length}个商机为赢单状态`);
      }
    } catch (error) {
      console.error('【定时任务】合同同步失败:', error);
    }
  });
};

// 每日凌晨3点检查30天未跟进客户释放公海
export const startPublicSeaReleaseJob = () => {
  cron.schedule('0 3 * * *', async () => {
    console.log('【定时任务】检查公海释放...');
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    try {
      const result = await Customer.find({
        lastFollowUpAt: { $lt: thirtyDaysAgo },
        status: 'private'
      });

      for (const customer of result) {
        await PublicSeaLog.create({
          customerId: customer._id,
          customerName: customer.customerName,
          releasedBy: customer.owner,
          releasedByName: '系统',
          reason: '30天未跟进自动释放'
        });
        
        customer.status = 'public';
        customer.owner = '';
        await customer.save();
      }
      console.log(`【定时任务】自动释放${result.length}个客户到公海`);
    } catch (error) {
      console.error('【定时任务】公海释放失败:', error);
    }
  });
};

// 启动所有定时任务
export const initCronJobs = () => {
  startPublicSeaReleaseJob();
  startOpportunityReminderJob();
  startContractSyncJob();
  console.log('【系统】定时任务已启动');
};