import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Upload, message, Card, Tag, Space, Popconfirm } from 'antd';
import { PlusOutlined, AudioOutlined, PictureOutlined, CheckCircleOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import api from '../services/api';
import { FollowUpRecord, FollowUpMethod, Customer, Opportunity } from '../types';
import dayjs from 'dayjs';

const FollowUpList: React.FC = () => {
  const [data, setData] = useState<FollowUpRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [audioFile, setAudioFile] = useState<UploadFile | null>(null);
  const [currentRecord, setCurrentRecord] = useState<FollowUpRecord | null>(null);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  const fetchData = async (customerId?: string, opportunityId?: string) => {
    try {
      setLoading(true);
      const params: any = {};
      if (customerId) params.customerId = customerId;
      if (opportunityId) params.opportunityId = opportunityId;
      
      const response = await api.get('/follow-ups', { params });
      setData(response.data.data);
    } catch (error) {
      message.error('获取跟进记录失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers?limit=500&status=all');
      setCustomers(response.data.data);
    } catch (error) {
      console.error('获取客户失败');
    }
  };

  const fetchOpportunities = async (customerId: string) => {
    if (!customerId) return;
    try {
      const response = await api.get('/opportunities', { params: { customerId } });
      setOpportunities(response.data.data);
    } catch (error) {
      console.error('获取商机失败');
    }
  };

  useEffect(() => {
    fetchData();
    fetchCustomers();
    
    const urlParams = new URLSearchParams(window.location.search);
    const oppId = urlParams.get('opportunityId');
    if (oppId) {
      form.setFieldsValue({ opportunityId: oppId });
      fetchData(undefined, oppId);
    }
  }, []);

  const handleSubmit = async (values: any) => {
    try {
      const formData = new FormData();
      formData.append('customerId', values.customerId);
      if (values.opportunityId) formData.append('opportunityId', values.opportunityId);
      formData.append('content', values.content);
      formData.append('method', values.method);
      if (values.todoContent) {
        formData.append('todoContent', values.todoContent);
        if (values.todoDueDate) formData.append('todoDueDate', values.todoDueDate);
      }

      fileList.forEach((file: any) => {
        if (file.originFileObj) {
          formData.append('images', file.originFileObj);
        }
      });

      if (audioFile?.originFileObj) {
        formData.append('audio', audioFile.originFileObj);
      }

      await api.post('/follow-ups', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      message.success('添加成功');
      setModalVisible(false);
      form.resetFields();
      setFileList([]);
      setAudioFile(null);
      fetchData();
    } catch (error) {
      message.error('添加失败');
    }
  };

  const handleEditSubmit = async (values: any) => {
    if (!currentRecord) return;
    
    try {
      const updateData: any = {};
      if (values.content !== currentRecord.content) {
        updateData.content = values.content;
      }
      if (values.method !== currentRecord.method) {
        updateData.method = values.method;
      }
      
      // 待办信息
      const currentTodo = currentRecord.todo;
      if (values.todoContent !== undefined || values.todoStatus !== undefined) {
        if (values.todoContent !== currentTodo?.content) {
          updateData.todoContent = values.todoContent;
        }
        if (values.todoStatus !== currentTodo?.status) {
          updateData.todoStatus = values.todoStatus;
        }
      }

      if (Object.keys(updateData).length > 0) {
        await api.put(`/follow-ups/${currentRecord._id}`, updateData);
        message.success('更新成功');
      }
      
      setEditModalVisible(false);
      setCurrentRecord(null);
      editForm.resetFields();
      fetchData();
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/follow-ups/${id}`);
      message.success('删除成功');
      fetchData();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const openEditModal = (record: FollowUpRecord) => {
    setCurrentRecord(record);
    editForm.setFieldsValue({
      content: record.content,
      method: record.method,
      todoContent: record.todo?.content,
      todoStatus: record.todo?.status
    });
    setEditModalVisible(true);
  };

  const handleCompleteTodo = async (id: string) => {
    try {
      await api.put(`/follow-ups/${id}/todo/complete`);
      message.success('已标记完成');
      fetchData();
    } catch (error) {
      message.error('操作失败');
    }
  };

  const columns = [
    { 
      title: '客户', 
      dataIndex: 'customerId',
      render: (customer: any) => customer?.customerName || '-'
    },
    { 
      title: '关联商机', 
      dataIndex: 'opportunityId',
      render: (opp: any) => opp?.name || '-'
    },
    { title: '跟进内容', dataIndex: 'content', key: 'content', ellipsis: true },
    { 
      title: '形式', 
      dataIndex: 'method', 
      key: 'method',
      render: (method: FollowUpMethod) => {
        const colors: any = {
          [FollowUpMethod.VISIT]: 'green',
          [FollowUpMethod.PHONE]: 'blue',
          [FollowUpMethod.EMAIL]: 'purple',
          [FollowUpMethod.WECHAT]: 'cyan'
        };
        return <Tag color={colors[method]}>{method}</Tag>;
      }
    },
    { title: '跟进人', dataIndex: 'creatorName', key: 'creatorName' },
    { 
      title: '时间', 
      dataIndex: 'createdAt', 
      render: (date: string) => dayjs(date).format('MM-DD HH:mm')
    },
    { 
      title: '附件', 
      key: 'attachments',
      render: (_: any, record: FollowUpRecord) => (
        <span>
          {record.audioLink && <Tag icon={<AudioOutlined />}>语音</Tag>}
          {record.attachments && record.attachments.length > 0 && (
            <Tag icon={<PictureOutlined />}>{record.attachments.length}张图</Tag>
          )}
        </span>
      )
    },
    {
      title: '待办',
      key: 'todo',
      render: (_: any, record: FollowUpRecord) => 
        record.todo ? (
          <div>
            <div style={{ fontSize: 12, marginBottom: 4 }}>{record.todo.content}</div>
            {record.todo.status === '待完成' ? (
              <Button 
                size="small" 
                icon={<CheckCircleOutlined />} 
                onClick={() => handleCompleteTodo(record._id)}
              >
                完成
              </Button>
            ) : (
              <Tag color="success">已完成</Tag>
            )}
          </div>
        ) : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right' as const,
      render: (_: any, record: FollowUpRecord) => (
        <Space>
          <Button 
            type="link" 
            size="small" 
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="删除跟进记录"
            description="确认删除该跟进记录吗？此操作不可恢复。"
            onConfirm={() => handleDelete(record._id)}
            okText="确认"
            cancelText="取消"
          >
            <Button 
              type="link" 
              size="small" 
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <Select 
            placeholder="筛选客户" 
            allowClear 
            style={{ width: 200 }}
            onChange={(val) => {
              fetchData(val || undefined);
            }}
          >
            {customers.map(c => (
              <Select.Option key={c._id} value={c._id}>{c.customerName}</Select.Option>
            ))}
          </Select>
          
          <Button 
            type="primary" 
            icon={<PlusOutlined />} 
            onClick={() => {
              form.resetFields();
              setModalVisible(true);
            }}
          >
            新增跟进
          </Button>
        </div>
        <div style={{ fontSize: 12, color: '#999' }}>
          💡 提示：创建商机不会自动产生跟进记录，需要手动添加
        </div>
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="_id" 
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="新增跟进记录"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="customerId" label="客户" rules={[{ required: true }]}>
            <Select 
              placeholder="选择客户" 
              showSearch
              optionFilterProp="children"
              filterOption={(input, option) =>
                (option?.children as string)?.toLowerCase().includes(input.toLowerCase())
              }
              onChange={(val) => {
                fetchOpportunities(val as string);
                form.setFieldsValue({ opportunityId: undefined });
              }}
            >
              {customers.map(c => (
                <Select.Option key={c._id} value={c._id}>{c.customerName}</Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="opportunityId" label="关联商机（可选）">
            <Select placeholder="选择关联商机" allowClear disabled={!form.getFieldValue('customerId')}>
              {opportunities.map(o => (
                <Select.Option key={o._id} value={o._id}>{o.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="method" label="跟进形式" rules={[{ required: true }]} initialValue={FollowUpMethod.PHONE}>
            <Select>
              {Object.values(FollowUpMethod).map(method => (
                <Select.Option key={method} value={method}>{method}</Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="content" label="跟进内容" rules={[{ required: true }]}>
            <Input.TextArea rows={4} placeholder="记录沟通要点、客户反馈等" />
          </Form.Item>

          <Form.Item label="拍照打卡（支持多图）">
            <Upload
              listType="picture-card"
              fileList={fileList}
              onChange={({ fileList }) => setFileList(fileList)}
              beforeUpload={() => false}
              accept="image/*"
              multiple
              capture="environment"
            >
              {fileList.length >= 9 ? null : (
                <div>
                  <PictureOutlined />
                  <div style={{ marginTop: 8 }}>拍照/相册</div>
                </div>
              )}
            </Upload>
          </Form.Item>

          <Form.Item label="语音妙记（录音文件）">
            <Upload
              fileList={audioFile ? [audioFile] : []}
              onChange={({ fileList }) => setAudioFile(fileList[0] || null)}
              beforeUpload={() => false}
              accept="audio/*"
              maxCount={1}
            >
              <Button icon={<AudioOutlined />}>上传录音</Button>
            </Upload>
            <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
              支持MP3/WAV格式，语音可后续转文字存档
            </div>
          </Form.Item>

          <Card size="small" title="跟进后待办事项（可选）" style={{ marginBottom: 16 }}>
            <Form.Item name="todoContent" label="待办内容">
              <Input placeholder="例如：下周发送方案文档" />
            </Form.Item>
            <Form.Item name="todoDueDate" label="截止日期">
              <Input type="date" />
            </Form.Item>
          </Card>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>提交</Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 编辑跟进记录对话框 */}
      <Modal
        title="编辑跟进记录"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          setCurrentRecord(null);
          editForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form form={editForm} onFinish={handleEditSubmit} layout="vertical">
          <Form.Item name="content" label="跟进内容" rules={[{ required: true, message: '请输入跟进内容' }]}>
            <Input.TextArea rows={4} placeholder="修改跟进内容" />
          </Form.Item>

          <Form.Item name="method" label="跟进形式" rules={[{ required: true }]}>
            <Select>
              {Object.values(FollowUpMethod).map(method => (
                <Select.Option key={method} value={method}>{method}</Select.Option>
              ))}
            </Select>
          </Form.Item>

          {currentRecord?.todo && (
            <Card size="small" title="待办事项" style={{ marginBottom: 16 }}>
              <Form.Item name="todoContent" label="待办内容">
                <Input placeholder="修改待办内容" />
              </Form.Item>
              <Form.Item name="todoStatus" label="待办状态">
                <Select>
                  <Select.Option value="待完成">待完成</Select.Option>
                  <Select.Option value="已完成">已完成</Select.Option>
                </Select>
              </Form.Item>
            </Card>
          )}

          <Form.Item>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => {
                setEditModalVisible(false);
                setCurrentRecord(null);
                editForm.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default FollowUpList;