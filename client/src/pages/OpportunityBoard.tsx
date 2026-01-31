import React, { useState, useEffect } from 'react';
import { 
  Table, Button, Modal, Form, Input, Select, DatePicker, InputNumber, 
  Tag, message, Space, Popconfirm, Card, Row, Col
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  ArrowRightOutlined,
  EyeOutlined
} from '@ant-design/icons';
import api from '../services/api';
import { Opportunity, OpportunityStage, Customer, Region, User } from '../types';
import dayjs from 'dayjs';

const OpportunityBoard: React.FC = () => {
  const [data, setData] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailModal, setDetailModal] = useState(false);
  const [currentOpp, setCurrentOpp] = useState<Opportunity | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filterStage, setFilterStage] = useState<OpportunityStage | 'all'>('all');
  const [searchText, setSearchText] = useState('');
  const [form] = Form.useForm();

  const stageColors: Record<OpportunityStage, string> = {
    [OpportunityStage.PENDING]: 'default',
    [OpportunityStage.INITIAL_CONTACT]: 'processing',
    [OpportunityStage.API_TESTING]: 'warning',
    [OpportunityStage.API_TEST_COMPLETE]: 'success',
    [OpportunityStage.API_TEST_SUSPENDED]: 'error',
    [OpportunityStage.WON]: 'green',
  };

  const stageOptions = Object.values(OpportunityStage).map(stage => ({
    label: stage,
    value: stage,
    color: stageColors[stage]
  }));

  const fetchData = async (stage?: OpportunityStage, search?: string) => {
    try {
      setLoading(true);
      const params: any = {};
      if (stage && stage !== 'all') params.stage = stage;
      if (search) params.search = search;
      const response = await api.get('/opportunities', { params });
      setData(response.data.data || []);
    } catch (error) {
      message.error('获取商机列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers?limit=500&status=all'); // 获取全部客户（包括公海和自己的，500上限）
      setCustomers(response.data.data || []);
    } catch (error) {
      console.error('获取客户失败');
    }
  };

  useEffect(() => {
    fetchData(filterStage === 'all' ? undefined : filterStage, searchText);
    fetchCustomers();
    
    // 定期检查商机提醒通知
    const timer = setInterval(checkNotifications, 5 * 60 * 1000);
    checkNotifications(); // 立即检查一次
    return () => clearInterval(timer);
  }, [filterStage, searchText]);

  const checkNotifications = async () => {
    try {
      const response = await api.get('/opportunities/notifications/unread');
      if (response.data.length > 0) {
        response.data.forEach((notif: any) => {
          message.warning({
            content: `${notif.title}: ${notif.content}`,
            duration: 0,
            key: notif._id,
            onClose: () => markNotificationRead(notif._id)
          });
        });
      }
    } catch (error) {
      console.error('获取提醒失败');
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await api.put(`/opportunities/notifications/${id}/read`);
    } catch (error) {
      console.error('标记已读失败');
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      const payload = {
        ...values,
        businessValue: Number(values.businessValue),
        expectedDate: values.expectedDate.format('YYYY-MM-DD')
      };
      
      if (currentOpp) {
        await api.put(`/opportunities/${currentOpp._id}`, payload);
        message.success('更新成功');
      } else {
        await api.post('/opportunities', payload);
        message.success('商机创建成功，不会自动产生跟进记录');
      }
      setModalVisible(false);
      form.resetFields();
      fetchData(filterStage === 'all' ? undefined : filterStage, searchText);
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleStageChange = async (record: Opportunity, newStage: OpportunityStage) => {
    try {
      await api.put(`/opportunities/${record._id}/stage`, { stage: newStage });
      message.success(`已移至${newStage}`);
      fetchData(filterStage === 'all' ? undefined : filterStage, searchText);
    } catch (error) {
      message.error('阶段更新失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/opportunities/${id}`);
      message.success('删除成功');
      fetchData(filterStage === 'all' ? undefined : filterStage, searchText);
    } catch (error) {
      message.error('删除失败');
    }
  };

  const getNextStage = (current: OpportunityStage): OpportunityStage | null => {
    const stages = Object.values(OpportunityStage);
    const currentIndex = stages.indexOf(current);
    if (currentIndex < stages.length - 1 && current !== OpportunityStage.API_TEST_SUSPENDED) {
      return stages[currentIndex + 1];
    }
    return null;
  };

  const columns = [
    { 
      title: '商机名称', 
      dataIndex: 'name', 
      key: 'name',
      render: (text: string) => <strong>{text}</strong>,
      width: 200
    },
    { 
      title: '关联客户', 
      dataIndex: 'customerId', 
      key: 'customerId',
      render: (customerId: any) => customerId?.customerName || '未知客户',
      width: 150
    },
    { 
      title: '当前阶段', 
      dataIndex: 'stage', 
      key: 'stage',
      render: (stage: OpportunityStage) => (
        <Tag color={stageColors[stage]}>{stage}</Tag>
      ),
      filters: Object.values(OpportunityStage).map(s => ({ text: s, value: s })),
      onFilter: (value: any, record: Opportunity) => record.stage === value,
      width: 120
    },
    { 
      title: '预计金额', 
      dataIndex: 'businessValue', 
      key: 'businessValue',
      render: (value: number) => `¥${value?.toLocaleString() || 0}`,
      sorter: (a: Opportunity, b: Opportunity) => (a.businessValue || 0) - (b.businessValue || 0),
      width: 120
    },
    { 
      title: '预计成交日期', 
      dataIndex: 'expectedDate', 
      key: 'expectedDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-',
      sorter: (a: Opportunity, b: Opportunity) => 
        dayjs(a.expectedDate).unix() - dayjs(b.expectedDate).unix(),
      width: 130
    },
    {
      title: '负责人',
      dataIndex: 'salesperson',
      key: 'salesperson',
      render: (salesperson: User | string | any) => {
        if (typeof salesperson === 'object' && salesperson !== null) {
          return salesperson.name || '-';
        }
        return '-';
      },
      width: 100
    },
    {
      title: '区域',
      dataIndex: 'region',
      key: 'region',
      width: 100
    },
    {
      title: '合同状态',
      dataIndex: 'hasContract',
      key: 'hasContract',
      render: (hasContract: boolean) => (
        <Tag color={hasContract ? 'green' : 'default'}>
          {hasContract ? '已签订' : '未签订'}
        </Tag>
      ),
      width: 100
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      render: (date: string) => date ? dayjs(date).format('MM-DD HH:mm') : '-',
      width: 120
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right' as const,
      width: 280,
      render: (_: any, record: Opportunity) => {
        const nextStage = getNextStage(record.stage);
        return (
          <Space size="small">
            <Button 
              type="text" 
              icon={<EyeOutlined />} 
              onClick={() => {
                setCurrentOpp(record);
                setDetailModal(true);
              }}
            >
              详情
            </Button>
            
            <Button 
              type="text" 
              icon={<EditOutlined />} 
              onClick={() => {
                setCurrentOpp(record);
                form.setFieldsValue({
                  ...record,
                  expectedDate: dayjs(record.expectedDate),
                  customerId: typeof record.customerId === 'object' ? record.customerId._id : record.customerId
                });
                setModalVisible(true);
              }}
            >
              编辑
            </Button>
            
            {nextStage && (
              <Popconfirm
                title="推进阶段"
                description={`确认将商机推进至"${nextStage}"阶段吗？`}
                onConfirm={() => handleStageChange(record, nextStage)}
              >
                <Button type="link" icon={<ArrowRightOutlined />} size="small">
                  推进
                </Button>
              </Popconfirm>
            )}
            
            <Select
              size="small"
              style={{ width: 90 }}
              placeholder="转移阶段"
              onChange={(value) => handleStageChange(record, value)}
              value={record.stage}
            >
              {stageOptions.map(opt => (
                <Select.Option key={opt.value} value={opt.value}>
                  <Tag color={opt.color} style={{ margin: 0 }}>{opt.label}</Tag>
                </Select.Option>
              ))}
            </Select>
            
            <Popconfirm
              title="删除商机"
              description="确认删除该商机吗？此操作不可恢复。"
              onConfirm={() => handleDelete(record._id)}
            >
              <Button type="text" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        );
      }
    }
  ];

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <Button 
              type="primary" 
              icon={<PlusOutlined />} 
              onClick={() => {
                setCurrentOpp(null);
                form.resetFields();
                form.setFieldsValue({
                  stage: OpportunityStage.PENDING,
                  businessValue: 0,
                  expectedDate: dayjs().add(1, 'month')
                });
                setModalVisible(true);
              }}
            >
              新建商机
            </Button>
          </Col>
          <Col>
            <span style={{ marginRight: 8 }}>阶段筛选：</span>
            <Select
              style={{ width: 140 }}
              value={filterStage}
              onChange={(value) => setFilterStage(value)}
              allowClear
              placeholder="全部阶段"
            >
              <Select.Option value="all">全部阶段</Select.Option>
              {Object.values(OpportunityStage).map(stage => (
                <Select.Option key={stage} value={stage}>
                  <Tag color={stageColors[stage]} style={{ margin: 0 }}>{stage}</Tag>
                </Select.Option>
              ))}
            </Select>
          </Col>
          <Col>
            <Input.Search
              placeholder="搜索商机名称或客户"
              allowClear
              style={{ width: 250 }}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onSearch={(value) => {
                setSearchText(value);
                fetchData(filterStage === 'all' ? undefined : filterStage, value);
              }}
            />
          </Col>
          <Col flex="auto" style={{ textAlign: 'right', color: '#999' }}>
            共 {data.length} 个商机 {filterStage !== 'all' && `（当前筛选：${filterStage}）`}
          </Col>
        </Row>
      </Card>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="_id" 
        loading={loading}
        scroll={{ x: 1300 }}
        pagination={{ 
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`
        }}
      />

      <Modal
        title={currentOpp ? '编辑商机' : '新建商机'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="name" label="商机名称" rules={[{ required: true, message: '请输入商机名称' }]}>
            <Input placeholder="请输入商机名称" />
          </Form.Item>
          
          <Row gutter={16}>
            <Col span={12}>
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
            </Col>
            <Col span={12}>
              <Form.Item name="stage" label="当前阶段" rules={[{ required: true, message: '请选择阶段' }]}>
                <Select placeholder="选择当前阶段">
                  {stageOptions.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>
                      <Tag color={opt.color}>{opt.label}</Tag>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="businessValue" label="预计金额（元）" rules={[{ required: true, message: '请输入预计金额' }]}>
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  placeholder="预计合同金额" 
                  formatter={value => value ? `¥ ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ''}
                  parser={value => value ? value.replace(/[¥\s,]/g, '') : '0'}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="expectedDate" label="预计成交日期" rules={[{ required: true, message: '请选择日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="region" label="区域" rules={[{ required: true, message: '请选择区域' }]}>
            <Select placeholder="选择区域">
              {Object.values(Region).map(region => (
                <Select.Option key={region} value={region}>{region}</Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="description" label="商机描述">
            <Input.TextArea rows={3} placeholder="描述客户需求、对接情况、当前进展等" />
          </Form.Item>

          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                {currentOpp ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="商机详情"
        open={detailModal}
        onCancel={() => setDetailModal(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModal(false)}>关闭</Button>,
          <Button 
            key="follow" 
            type="primary" 
            icon={<ClockCircleOutlined />}
            onClick={() => {
              window.location.href = `/follow-ups?opportunityId=${currentOpp?._id}`;
            }}
          >
            查看跟进记录
          </Button>
        ]}
        width={600}
      >
        {currentOpp && (
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <Card size="small">
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <div style={{ color: '#999', fontSize: 12 }}>商机名称</div>
                  <div style={{ fontSize: 16, fontWeight: 'bold' }}>{currentOpp.name}</div>
                </Col>
                <Col span={12}>
                  <div style={{ color: '#999', fontSize: 12 }}>当前阶段</div>
                  <div><Tag color={stageColors[currentOpp.stage]}>{currentOpp.stage}</Tag></div>
                </Col>
                <Col span={12}>
                  <div style={{ color: '#999', fontSize: 12 }}>关联客户</div>
                  <div>{typeof currentOpp.customerId === 'object' && currentOpp.customerId !== null ? (currentOpp.customerId as any).customerName : '-'}</div>
                </Col>
                <Col span={12}>
                  <div style={{ color: '#999', fontSize: 12 }}>区域</div>
                  <div>{currentOpp.region}</div>
                </Col>
                <Col span={12}>
                  <div style={{ color: '#999', fontSize: 12 }}>预计金额</div>
                  <div style={{ color: '#1890ff', fontSize: 16, fontWeight: 'bold' }}>
                    <DollarOutlined /> {currentOpp.businessValue?.toLocaleString()} 元
                  </div>
                </Col>
                <Col span={12}>
                  <div style={{ color: '#999', fontSize: 12 }}>预计成交日期</div>
                  <div>{dayjs(currentOpp.expectedDate).format('YYYY年MM月DD日')}</div>
                </Col>
                <Col span={12}>
                  <div style={{ color: '#999', fontSize: 12 }}>合同状态</div>
                  <div>{currentOpp.hasContract ? '已签订合同' : '未签订合同'}</div>
                </Col>
                {currentOpp.salesperson && typeof currentOpp.salesperson === 'object' && currentOpp.salesperson !== null && (
                  <Col span={12}>
                    <div style={{ color: '#999', fontSize: 12 }}>负责人</div>
                    <div>{(currentOpp.salesperson as any).name}</div>
                  </Col>
                )}
              </Row>
            </Card>
            
            <div>
              <div style={{ color: '#999', fontSize: 12, marginBottom: 8 }}>商机描述</div>
              <div style={{ 
                background: '#f5f5f5', 
                padding: 12, 
                borderRadius: 4,
                minHeight: 80,
                whiteSpace: 'pre-wrap'
              }}>
                {currentOpp.description || '暂无描述'}
              </div>
            </div>
          </Space>
        )}
      </Modal>
    </div>
  );
};

export default OpportunityBoard;