export enum UserRole {
  DIRECTOR = 'director',
  SALES = 'sales'
}

export enum Region {
  DOMESTIC = '国内',
  SE_ASIA = '东南亚',
  EUROPE_US = '欧美',
  OVERSEAS_OTHER = '海外其他'
}

export enum CustomerScene {
  AGENTIC = 'agentic',
  CUSTOMER_SERVICE = '客服',
  CODING = 'Coding',
  OTHER = '其他'
}

export enum OpportunityStage {
  PENDING = '待接触',
  INITIAL_CONTACT = '初步建联',
  INITIAL_CONTACT_1 = '1 初步建联',
  ENTERPRISE_PURCHASE = '1.5倍企业级采购',
  API_TESTING = 'api测试',
  API_TESTING_2 = '2 API待测试',
  API_TEST_COMPLETE = 'api测试完成',
  API_TEST_COMPLETE_2 = '2 初步API测试已完成',
  API_TEST_SUSPENDED = 'api测试中止',
  API_TEST_SUSPENDED_2 = '2 中止（初步测试不及预期）',
  POC_ISSUED = '3 POC测试额度已发放',
  POC_PASSED = '4 POC测试通过',
  POC_SUSPENDED = '5 中止（POC效果不及预期）',
  PRICE_NEGOTIATION = '6 议价争议',
  PRICE_CONFIRMED = '7 价格已确认',
  CONTRACT_NEGOTIATION = '8 合同条款沟通',
  WON = '赢单',
  WON_9 = '9 完成（合同已签署）',
  ENTERPRISE_POC = '企业账号采购POC',
  ENTERPRISE_CONTRACT = '企业账号采购合同条款沟通',
  USAGE_DECREASE = '已经采购用量减少',
  USAGE_INCREASE = '已经采购用量突增',
  NEW_SCENE = '新场景采购',
  ROUTINE_FOLLOWUP = '日常跟进'
}

export enum FollowUpMethod {
  VISIT = '现场拜访',
  PHONE = '电话',
  EMAIL = '邮件',
  WECHAT = '微信'
}

export enum TodoStatus {
  PENDING = '待完成',
  COMPLETED = '已完成'
}

export enum TodoPriority {
  HIGH = '高',
  MEDIUM = '中',
  LOW = '低'
}

export interface IUser {
  _id: string;
  username: string;
  password: string;
  role: UserRole;
  name: string;
  isActive: boolean;
  createdAt: Date;
}

export interface ISalesperson {
  _id: string;
  userId: string;
  name: string;
  region: Region;
  workLocation: string;
  salesLeader: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICustomer {
  _id: string;
  customerName: string;
  contact: string;
  scene: CustomerScene;
  scale: string;
  phone: string;
  position: string;
  owner: string;
  salesLeader: string;
  createdAt: Date;
  lastFollowUpAt: Date | null;
  followUpRecords: string[];
  attachments: string[];
  organization: string;
  isDuplicate?: boolean;
  status: 'private' | 'public';
}

export interface IOpportunity {
  _id: string;
  name: string;
  customerId: string;
  description: string;
  salesperson: string;
  stage: OpportunityStage;
  region: Region;
  salesLeader: string;
  businessValue: number;
  expectedDate: Date;
  createdBy: string;
  hasContract: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITodo {
  _id: string;
  content: string;
  customerId: string | { _id: string; customerName: string };
  opportunityId?: string | { _id: string; name: string };
  followUpId?: string;
  assignee: string; // 责任人ID
  assigneeName: string;
  dueDate: Date; // 截止时间
  status: TodoStatus;
  priority: TodoPriority;
  createdBy: string;
  creatorName: string;
  createdAt: Date;
  completedAt?: Date;
  reminderAt?: Date;
}

export interface IFollowUpRecord {
  _id: string;
  customerId: string;
  opportunityId?: string;
  content: string;
  method: FollowUpMethod;
  createdBy: string;
  creatorName: string;
  createdAt: Date;
  audioLink?: string;
  attachments?: string[];
  todo?: {
    content: string;
    status: TodoStatus;
    dueDate?: Date;
  };
}

export interface IComment {
  userId: string;
  userName: string;
  content: string;
  mentionedUsers: string[];
  createdAt: Date;
}

export interface IContract {
  _id: string;
  contractNo: string;
  customerId: string;
  opportunityId: string;
  signDate: Date;
  salesperson: string;
  amount: number;
  status: 'draft' | 'signed' | 'executing' | 'completed';
  attachments: string[];
  comments: IComment[];
  createdAt: Date;
  updatedAt: Date;
}

export interface INotification {
  _id: string;
  userId: string;
  type: 'opportunity_due' | 'contract_won' | 'contract_comment' | 'system';
  title: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
}

export interface PublicSeaLogDoc {
  customerId: string;
  customerName: string;
  releasedBy: string;
  releasedByName: string;
  reason: string;
  releasedAt: Date;
}
