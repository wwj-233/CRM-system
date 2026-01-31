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
  API_TESTING = 'api测试',
  API_TEST_COMPLETE = 'api测试完成',
  API_TEST_SUSPENDED = 'api测试中止',
  WON = '赢单'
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

export interface User {
  id: string;
  username: string;
  role: UserRole;
  name: string;
}

export interface Salesperson {
  _id: string;
  name: string;
  region: Region;
  workLocation: string;
  salesLeader: string;
  createdAt: string;
  userId?: string;
}

export interface Customer {
  _id: string;
  customerName: string;
  contact: string;
  scene: CustomerScene;
  scale: string;
  phone: string;
  position: string;
  owner: string | { _id: string; name: string };
  salesLeader: string;
  createdAt: string;
  lastFollowUpAt?: string;
  isDuplicate?: boolean;
  status: 'private' | 'public';
  organization?: string;
}

export interface Opportunity {
  _id: string;
  name: string;
  customerId: string | { _id: string; customerName: string };
  description: string;
  salesperson: string | { _id: string; name: string };
  stage: OpportunityStage;
  region: Region;
  salesLeader: string;
  businessValue: number;
  expectedDate: string;
  hasContract: boolean;
  createdAt: string;
}

export interface Todo {
  _id: string;
  content: string;
  customerId: string | { _id: string; customerName: string };
  opportunityId?: string | { _id: string; name: string };
  followUpId?: string;
  assignee: string;
  assigneeName: string;
  dueDate: string;
  status: TodoStatus;
  priority: TodoPriority;
  createdBy: string;
  creatorName: string;
  createdAt: string;
  completedAt?: string;
  reminderAt?: string;
}

export interface FollowUpRecord {
  _id: string;
  customerId: string | { _id: string; customerName: string };
  opportunityId?: string | { _id: string; name: string };
  content: string;
  method: FollowUpMethod;
  creatorName: string;
  createdAt: string;
  audioLink?: string;
  attachments?: string[];
  todo?: {
    content: string;
    status: TodoStatus;
    dueDate?: string;
  };
}

export interface Contract {
  _id: string;
  contractNo: string;
  customerId: any;
  opportunityId: any;
  signDate: string;
  salesperson: string;
  amount: number;
  status: 'draft' | 'signed' | 'executing' | 'completed';
  attachments?: string[];
  comments?: Comment[];
  createdAt: string;
}

export interface Comment {
  userId: string;
  userName: string;
  content: string;
  mentionedUsers: string[];
  createdAt: string;
}

export interface Notification {
  _id: string;
  title: string;
  content: string;
  type: 'opportunity_due' | 'contract_won' | 'contract_comment';
  isRead: boolean;
  createdAt: string;
}