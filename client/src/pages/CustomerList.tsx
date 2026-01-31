import React, { useState, useEffect } from 'react';
import { 
  Table, Button, Modal, Form, Input, Select, Tag, message, 
  Popconfirm, Space, Tabs
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  SwapOutlined,
  WarningOutlined
} from '@ant-design/icons';
import api from '../services/api';
import { Customer, CustomerScene, User } from '../types';
import { useAuth } from '../context/AuthContext';
import dayjs from 'dayjs';

const { TabPane } = Tabs;

const CustomerList: React.FC = () => {
  const [data, setData] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [transferModal, setTransferModal] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState<Customer | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<Customer | null>(null);
  const [submitValues, setSubmitValues] = useState<any>(null);
  const [salespersons, setSalespersons] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState('private');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [form] = Form.useForm();
  const [transferForm] = Form.useForm();
  const { isDirector } = useAuth();

  const fetchData = async (status: 'private' | 'public' = 'private', keyword?: string) => {
    try {
      setLoading(true);
      let url = `/customers?status=${status}&limit=200`;
      if (keyword) {
        url += `&keyword=${encodeURIComponent(keyword)}`;
      }
      const response = await api.get(url);  // 获取200条，确保显示全部导入数据
      setData(response.data.data);
    } catch (error) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchSalespersons = async () => {
    if (!isDirector) return;
    try {
      const response = await api.get('/salespersons');
      setSalespersons(response.data || []);
    } catch (error) {
      console.error('获取销售人员失败');
      setSalespersons([]);
    }
  };

  useEffect(() => {
    fetchData(activeTab as 'private' | 'public', searchKeyword);
    fetchSalespersons();
  }, [activeTab, searchKeyword]);

  const handleSubmit = async (values: any, force: boolean = false) => {
    try {
      if (currentCustomer) {
        // 编辑模式：更新客户
        const response = await api.put(`/customers/${currentCustomer._id}`, values);
        message.success('更新成功');
        setModalVisible(false);
        setCurrentCustomer(null);
        form.resetFields();
        fetchData(activeTab as 'private' | 'public', searchKeyword);
      } else {
        // 新建模式：创建客户
        const payload = { ...values, forceSubmit: force };
        const response = await api.post('/customers', payload);
        
        if (response.data.message === '创建成功') {
          message.success('创建成功');
          setModalVisible(false);
          setDuplicateWarning(null);
          form.resetFields();
          fetchData(activeTab as 'private' | 'public', searchKeyword);
        }
      }
    } catch (error: any) {
      if (error.response?.status === 409 && error.response.data.duplicate) {
        setDuplicateWarning(error.response.data.data);
        setSubmitValues(values);
      } else {
        message.error(error.response?.data?.message || (currentCustomer ? '更新失败' : '创建失败'));
      }
    }
  };

  const handleForceSubmit = () => {
    if (submitValues) {
      handleSubmit(submitValues, true);
    }
  };

  const handleTransfer = async (values: any) => {
    if (!currentCustomer) return;
    try {
      await api.post(`/customers/${currentCustomer._id}/transfer`, {
        newOwnerId: values.newOwnerId
      });
      message.success('客户转移成功');
      setTransferModal(false);
      transferForm.resetFields();
      fetchData(activeTab as 'private' | 'public', searchKeyword);
    } catch (error) {
      message.error('转移失败');
    }
  };

  const handleRelease = async (id: string) => {
    try {
      await api.post(`/customers/${id}/release`);
      message.success('已释放到公海');
      fetchData('private', searchKeyword);
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleClaim = async (id: string) => {
    try {
      await api.post(`/customers/${id}/claim`);
      message.success('认领成功');
      fetchData('public', searchKeyword);
    } catch (error) {
      message.error('认领失败');
    }
  };

  const columns = [
    { 
      title: '客户名称', 
      dataIndex: 'customerName', 
      key: 'customerName',
      render: (text: string, record: Customer) => (
        <Space>
          {text}
          {record.isDuplicate && <Tag color="orange" icon={<WarningOutlined />}>重复</Tag>}
        </Space>
      )
    },
    { title: '联系人', dataIndex: 'contact', key: 'contact' },
    { title: '电话', dataIndex: 'phone', key: 'phone' },
    { 
      title: '客户场景', 
      dataIndex: 'scene', 
      key: 'scene',
      render: (scene: CustomerScene) => scene
    },
    { title: '客户规模', dataIndex: 'scale', key: 'scale' },
    { 
      title: '客户所有人', 
      dataIndex: 'owner',
      key: 'owner',
      render: (owner: any) => owner?.name || '公海'
    },
    { 
      title: '最近跟进', 
      dataIndex: 'lastFollowUpAt', 
      key: 'lastFollowUpAt',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Customer) => (
        <Space>
          {activeTab === 'private' ? (
            <>
              <Button 
                type="link" 
                icon={<EditOutlined />} 
                onClick={() => {
                  setCurrentCustomer(record);
                  form.setFieldsValue({
                    ...record,
                  });
                  setModalVisible(true);
                }}
              >
                编辑
              </Button>
              
              {isDirector && (
                <Button
                  type="link"
                  icon={<SwapOutlined />}
                  onClick={() => {
                    setCurrentCustomer(record);
                    if (salespersons.length === 0) {
                      fetchSalespersons();
                    }
                    setTransferModal(true);
                  }}
                >
                  转移
                </Button>
              )}
              
              <Popconfirm
                title="释放到公海"
                description="确认将该客户释放到公海池吗？"
                onConfirm={() => handleRelease(record._id)}
              >
                <Button type="link" danger>释放公海</Button>
              </Popconfirm>
            </>
          ) : (
            <Button type="primary" onClick={() => handleClaim(record._id)}>
              认领客户
            </Button>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Tabs activeKey={activeTab} onChange={setActiveTab}>
        <TabPane tab="我的客户" key="private" />
        <TabPane tab="公海池" key="public" />
      </Tabs>

      <div style={{ marginBottom: 16, display: 'flex', gap: 16 }}>
        {activeTab === 'private' && (
          <Button 
            type="primary" 
            icon={<PlusOutlined />} 
            onClick={() => {
              setCurrentCustomer(null);
              form.resetFields();
              setModalVisible(true);
            }}
          >
            新建客户
          </Button>
        )}
        <Input.Search
          placeholder="搜索客户名称、联系人或电话"
          allowClear
          style={{ width: 300 }}
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          onSearch={(value) => {
            setSearchKeyword(value);
            fetchData(activeTab as 'private' | 'public', value);
          }}
        />
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="_id" 
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title={currentCustomer ? '编辑客户' : '新建客户'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setDuplicateWarning(null);
        }}
        footer={null}
        width={600}
      >
        {duplicateWarning && (
          <div style={{ 
            background: '#fff7e6', 
            border: '1px solid #ffd591',
            padding: 16,
            marginBottom: 16,
            borderRadius: 4
          }}>
            <p><WarningOutlined style={{ color: '#fa8c16', marginRight: 8 }}/>
            <strong>检测到重复客户</strong></p>
            <p>客户名称：{duplicateWarning.customerName}</p>
            <p>联系人：{duplicateWarning.contact}</p>
            <p>电话：{duplicateWarning.phone}</p>
            <Space>
              <Button onClick={() => setDuplicateWarning(null)}>取消</Button>
              <Button type="primary" danger onClick={handleForceSubmit}>
                仍要继续提交
              </Button>
            </Space>
          </div>
        )}

        {!duplicateWarning && (
          <Form form={form} onFinish={handleSubmit} layout="vertical">
            <Form.Item name="customerName" label="客户名称" rules={[{ required: true }]}>
              <Input placeholder="请输入客户名称" />
            </Form.Item>
            
            <Form.Item name="contact" label="联系人" rules={[{ required: true }]}>
              <Input placeholder="请输入联系人姓名" />
            </Form.Item>
            
            <Form.Item name="phone" label="联系电话" rules={[{ required: true }]}>
              <Input placeholder="请输入联系电话" />
            </Form.Item>
            
            <Form.Item name="scene" label="客户场景" rules={[{ required: true }]}>
              <Select placeholder="请选择客户场景">
                {Object.values(CustomerScene).map(scene => (
                  <Select.Option key={scene} value={scene}>{scene}</Select.Option>
                ))}
              </Select>
            </Form.Item>
            
            <Form.Item name="scale" label="客户规模" rules={[{ required: true }]}>
              <Input placeholder="请输入客户规模" />
            </Form.Item>
            
            <Form.Item name="position" label="对接人职位" rules={[{ required: true }]}>
              <Input placeholder="请输入职位" />
            </Form.Item>
            
            <Form.Item name="organization" label="组织架构">
              <Input.TextArea placeholder="请输入客户组织架构" rows={3} />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" block>
                {currentCustomer ? '更新' : '创建'}
              </Button>
            </Form.Item>
          </Form>
        )}
      </Modal>

      <Modal
        title="转移客户所有权"
        open={transferModal}
        onCancel={() => setTransferModal(false)}
        footer={null}
      >
        {currentCustomer && (
          <>
            <p>当前客户：{currentCustomer.customerName}</p>
            <Form form={transferForm} onFinish={handleTransfer} layout="vertical">
              <Form.Item name="newOwnerId" label="新所有人" rules={[{ required: true }]}>
                <Select placeholder="请选择新所有人">
                  {salespersons?.map((s: any) => (
                    <Select.Option key={s._id || s.userId?._id || s.userId} value={s.userId?._id || s.userId}>
                      {s.name}（{s.region}）
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" block danger>
                  确认转移（原所有人将立即失去权限）
                </Button>
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
};

export default CustomerList;