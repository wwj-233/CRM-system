import React, { useState, useEffect } from 'react';
import { 
  Card, Button, Modal, Form, Input, Select, DatePicker, Tag, message, 
  Space, Popconfirm, Badge, Statistic, Row, Col, Tooltip, Table
} from 'antd';
import { 
  PlusOutlined, 
  CheckOutlined, 
  EditOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  WarningOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import api from '../services/api';
import { Todo, TodoStatus, TodoPriority, Customer } from '../types';
import { useAuth } from '../context/AuthContext';
import dayjs from 'dayjs';

const { TextArea } = Input;

const TodoBoard: React.FC = () => {
  const [data, setData] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [filterStatus, setFilterStatus] = useState<any>('all');
  const [filterPriority, setFilterPriority] = useState<any>('all');
  const [stats, setStats] = useState({
    total: 0,
    overdue: 0,
    today: 0,
    completed: 0
  });
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [salespersons, setSalespersons] = useState<any[]>([]);
  const { user, isDirector } = useAuth();
  const [form] = Form.useForm();

  // 优先级颜色映射
  const priorityColors: Record<TodoPriority, string> = {
    [TodoPriority.HIGH]: 'red',
    [TodoPriority.MEDIUM]: 'orange',
    [TodoPriority.LOW]: 'blue'
  };

  const statusColors: Record<TodoStatus, string> = {
    [TodoStatus.PENDING]: 'processing',
    [TodoStatus.COMPLETED]: 'success'
  };

  const fetchData = async (status?: TodoStatus, priority?: TodoPriority) => {
    try {
      setLoading(true);
      const params: any = { limit: 200 }; // 显示全部
      if (status && status !== 'all') params.status = status;
      if (priority && priority !== 'all') params.priority = priority;
      
      const response = await api.get('/todos', { params });
      setData(response.data?.data || []);
      setStats(response.data?.stats || { total: 0, overdue: 0, today: 0, completed: 0 });
    } catch (error) {
      message.error('获取待办列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers', { params: { limit: 200, status: 'all' } });
      setCustomers(response.data.data || []);
    } catch (error) {
      console.error('获取客户失败');
    }
  };

  const fetchSalespersons = async () => {
    if (!isDirector) return;
    try {
      const response = await api.get('/salespersons');
      setSalespersons(response.data || []);
    } catch (error) {
      console.error('获取销售人员失败');
      setSalespersons([]); // 确保失败时是空数组而不是null
    }
  };

  useEffect(() => {
    fetchData(filterStatus === 'all' ? undefined : filterStatus, filterPriority === 'all' ? undefined : filterPriority);
    fetchCustomers();
    fetchSalespersons();
  }, [filterStatus, filterPriority]);

  const handleSubmit = async (values: any) => {
    try {
      const payload = {
        ...values,
        dueDate: values.dueDate.format('YYYY-MM-DD HH:mm:ss'),
        reminderAt: values.reminderAt ? values.reminderAt.format('YYYY-MM-DD HH:mm:ss') : undefined,
        assigneeName: isDirector && values.assignee && salespersons ? 
          salespersons.find(s => {
            const uid = typeof s.userId === 'object' ? s.userId._id : s.userId;
            return uid === values.assignee;
          })?.name || user?.name : 
          user?.name
      };
      
      if (editingTodo) {
        await api.put(`/todos/${editingTodo._id}`, payload);
        message.success('更新成功');
      } else {
        payload.assignee = isDirector && values.assignee ? values.assignee : user?.id;
        await api.post('/todos', payload);
        message.success('创建成功');
      }
      setModalVisible(false);
      form.resetFields();
      setEditingTodo(null);
      fetchData(filterStatus === 'all' ? undefined : filterStatus, filterPriority === 'all' ? undefined : filterPriority);
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleStatusChange = async (id: string, status: TodoStatus) => {
    try {
      await api.put(`/todos/${id}/status`, { status });
      message.success(status === TodoStatus.COMPLETED ? '已完成' : '已恢复待办');
      fetchData(filterStatus === 'all' ? undefined : filterStatus, filterPriority === 'all' ? undefined : filterPriority);
    } catch (error) {
      message.error('状态更新失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/todos/${id}`);
      message.success('删除成功');
      fetchData(filterStatus === 'all' ? undefined : filterStatus, filterPriority === 'all' ? undefined : filterPriority);
    } catch (error) {
      message.error('删除失败');
    }
  };

  const isOverdue = (date: string) => {
    return dayjs(date).isBefore(dayjs()) && dayjs(date).diff(dayjs(), 'day') < 0;
  };

  const isToday = (date: string) => {
    return dayjs(date).isSame(dayjs(), 'day');
  };

  const columns = [
    {
      title: '客户名称',
      dataIndex: 'customerId',
      key: 'customerId',
      render: (customerId: any) => customerId?.customerName || '未知客户',
      width: 150
    },
    {
      title: '待办内容',
      dataIndex: 'content',
      key: 'content',
      render: (text: string, record: Todo) => (
        <div>
          <div style={{ fontWeight: 'bold', marginBottom: 4 }}>{text}</div>
          {record.opportunityId && typeof record.opportunityId === 'object' && (
            <Tag color="blue">关联商机：{record.opportunityId.name}</Tag>
          )}
        </div>
      ),
      width: 300
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: TodoPriority) => (
        <Tag color={priorityColors[priority]}>{priority}</Tag>
      ),
      filters: Object.values(TodoPriority).map(p => ({ text: p, value: p })),
      onFilter: (value: any, record: Todo) => record.priority === value,
      width: 100
    },
    {
      title: '责任人',
      dataIndex: 'assigneeName',
      key: 'assigneeName',
      width: 100
    },
    {
      title: '截止时间',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (date: string, record: Todo) => {
        const overdue = isOverdue(date) && record.status === TodoStatus.PENDING;
        const today = isToday(date) && record.status === TodoStatus.PENDING;
        return (
          <Space>
            <span style={{ color: overdue ? '#ff4d4f' : today ? '#fa8c16' : '#666' }}>
              {dayjs(date).format('MM-DD HH:mm')}
            </span>
            {overdue && <Tag color="error" icon={<WarningOutlined />}>逾期</Tag>}
            {today && <Tag color="warning" icon={<ClockCircleOutlined />}>今日</Tag>}
          </Space>
        );
      },
      sorter: (a: Todo, b: Todo) => dayjs(a.dueDate).unix() - dayjs(b.dueDate).unix(),
      width: 150
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: TodoStatus, record: Todo) => (
        <Space direction="vertical" size="small" style={{ textAlign: 'center' }}>
          <Tag color={statusColors[status]}>{status}</Tag>
          {record.completedAt && (
            <span style={{ fontSize: 11, color: '#999' }}>
              完成于{dayjs(record.completedAt).format('MM-DD')}
            </span>
          )}
        </Space>
      ),
      filters: Object.values(TodoStatus).map(s => ({ text: s, value: s })),
      onFilter: (value: any, record: Todo) => record.status === value,
      width: 120
    },
    {
      title: '创建人',
      dataIndex: 'creatorName',
      key: 'creatorName',
      width: 100
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right' as const,
      width: 200,
      render: (_: any, record: Todo) => (
        <Space size="small">
          {record.status === TodoStatus.PENDING ? (
            <Tooltip title="标记完成">
              <Button 
                type="primary" 
                icon={<CheckOutlined />} 
                size="small" 
                onClick={() => handleStatusChange(record._id, TodoStatus.COMPLETED)}
              />
            </Tooltip>
          ) : (
            <Tooltip title="恢复待办">
              <Button 
                icon={<ClockCircleOutlined />} 
                size="small"
                onClick={() => handleStatusChange(record._id, TodoStatus.PENDING)}
              />
            </Tooltip>
          )}
          <Button 
            type="text" 
            icon={<EditOutlined />} 
            size="small"
            onClick={() => {
              setEditingTodo(record);
              if (isDirector && (!salespersons || salespersons.length === 0)) {
                fetchSalespersons();
              }
              form.setFieldsValue({
                ...record,
                customerId: typeof record.customerId === 'object' ? record.customerId._id : record.customerId,
                assignee: record.assignee,
                dueDate: dayjs(record.dueDate),
                reminderAt: record.reminderAt ? dayjs(record.reminderAt) : undefined
              });
              setModalVisible(true);
            }}
          >
            编辑
          </Button>
          <Popconfirm
            title="删除待办"
            description="确认删除该待办吗？"
            onConfirm={() => handleDelete(record._id)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} size="small">删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card>
            <Statistic 
              title="待完成" 
              value={stats.total} 
              valueStyle={{ color: '#1890ff' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="已逾期" 
              value={stats.overdue} 
              valueStyle={{ color: '#ff4d4f' }}
              prefix={<WarningOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="今日到期" 
              value={stats.today} 
              valueStyle={{ color: '#fa8c16' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="已完成" 
              value={stats.completed} 
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* 操作栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <Button 
              type="primary" 
              icon={<PlusOutlined />} 
              onClick={() => {
                setEditingTodo(null);
                form.resetFields();
                if (isDirector && salespersons.length === 0) {
                  fetchSalespersons();
                }
                form.setFieldsValue({
                  priority: TodoPriority.MEDIUM,
                  dueDate: dayjs().add(1, 'day'),
                  assignee: user?.id
                });
                setModalVisible(true);
              }}
            >
              新建待办
            </Button>
          </Col>
          <Col>
            <span style={{ marginRight: 8 }}>状态筛选：</span>
            <Select
              style={{ width: 120 }}
              value={filterStatus}
              onChange={(value) => setFilterStatus(value)}
              allowClear
              placeholder="全部状态"
            >
              <Select.Option value="all">全部</Select.Option>
              <Select.Option value={TodoStatus.PENDING}>待完成</Select.Option>
              <Select.Option value={TodoStatus.COMPLETED}>已完成</Select.Option>
            </Select>
          </Col>
          <Col>
            <span style={{ marginRight: 8 }}>优先级：</span>
            <Select
              style={{ width: 100 }}
              value={filterPriority}
              onChange={(value) => setFilterPriority(value)}
              allowClear
              placeholder="全部"
            >
              <Select.Option value="all">全部</Select.Option>
              {Object.values(TodoPriority).map(p => (
                <Select.Option key={p} value={p}>
                  <Tag color={priorityColors[p]}>{p}</Tag>
                </Select.Option>
              ))}
            </Select>
          </Col>
          {isDirector && (
            <Col flex="auto" style={{ textAlign: 'right', color: '#999' }}>
              <Badge status="processing" text="总监模式：可查看所有销售待办" />
            </Col>
          )}
        </Row>
      </Card>

      {/* 待办表格 */}
      <Card>
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="_id" 
          loading={loading}
          scroll={{ x: 1200 }}
          pagination={{ 
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total: any) => `共 ${total} 条待办`
          }}
        />
      </Card>

      {/* 新建/编辑待办弹窗 */}
      <Modal
        title={editingTodo ? '编辑待办' : '新建待办'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditingTodo(null);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="customerId" label="关联客户" rules={[{ required: true, message: '请选择客户' }]}>
            <Select 
              placeholder="选择客户" 
              showSearch 
              optionFilterProp="children"
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              options={customers.map(c => ({ label: c.customerName, value: c._id }))}
            />
          </Form.Item>

          <Form.Item name="content" label="待办内容" rules={[{ required: true, message: '请输入待办内容' }]}>
            <TextArea rows={3} placeholder="例如：给客户发送合同、跟进测试进度、安排产品演示等" />
          </Form.Item>

          {isDirector && (
            <Form.Item name="assignee" label="责任人" rules={[{ required: true }]}>
              <Select placeholder="选择销售人员">
                {salespersons?.filter((s: any) => s && s.userId && s.name).map((s: any) => {
                  const userId = typeof s.userId === 'object' ? s.userId._id : s.userId;
                  return (
                    <Select.Option key={userId} value={userId}>
                      {s.name}{s.region ? `（${s.region}）` : ''}
                    </Select.Option>
                  );
                })}
              </Select>
            </Form.Item>
          )}

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="dueDate" label="截止时间" rules={[{ required: true, message: '请选择截止时间' }]}>
                <DatePicker showTime style={{ width: '100%' }} placeholder="选择日期和时间" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="priority" label="优先级" rules={[{ required: true }]}>
                <Select placeholder="选择优先级">
                  {Object.values(TodoPriority).map(p => (
                    <Select.Option key={p} value={p}>
                      <Tag color={priorityColors[p]}>{p}</Tag>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="reminderAt" label="提醒时间（可选）">
            <DatePicker showTime style={{ width: '100%' }} placeholder="设置提醒时间" />
          </Form.Item>

          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                {editingTodo ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TodoBoard;