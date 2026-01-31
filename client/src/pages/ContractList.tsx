import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, DatePicker, Select, Upload, InputNumber, message, Drawer, Avatar, List, Tag, Statistic } from 'antd';
import { PlusOutlined, SearchOutlined, CommentOutlined, FileOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import api from '../services/api';
import { Contract } from '../types';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

const ContractList: React.FC = () => {
  const [data, setData] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [commentDrawer, setCommentDrawer] = useState(false);
  const [currentContract, setCurrentContract] = useState<Contract | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [searchForm] = Form.useForm();
  const [form] = Form.useForm();
  const [commentForm] = Form.useForm();
  const [summary, setSummary] = useState({ totalAmount: 0, count: 0 });

  const fetchData = async (filters?: any) => {
    try {
      setLoading(true);
      const response = await api.get('/contracts', { params: { ...filters, limit: 50 } });
      setData(response.data.data);
    } catch (error) {
      message.error('获取合同失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      const res = await api.get('/contracts/stats/summary', { params: { period: 'month' } });
      setSummary(res.data);
    } catch (error) {
      console.error('获取统计失败');
    }
  };

  const handleSearch = (values: any) => {
    const filters: any = {};
    if (values.contractNo) filters.contractNo = values.contractNo;
    if (values.customerName) filters.customerName = values.customerName;
    if (values.dateRange) {
      filters.startDate = values.dateRange[0].format('YYYY-MM-DD');
      filters.endDate = values.dateRange[1].format('YYYY-MM-DD');
    }
    if (values.status) filters.status = values.status;
    fetchData(filters);
  };

  const handleSubmit = async (values: any) => {
    try {
      const formData = new FormData();
      Object.keys(values).forEach(key => {
        if (key === 'signDate') {
          formData.append(key, values[key].format('YYYY-MM-DD'));
        } else {
          formData.append(key, values[key]);
        }
      });
      
      fileList.forEach((file: any) => {
        if (file.originFileObj) {
          formData.append('attachments', file.originFileObj);
        }
      });

      await api.post('/contracts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      message.success('创建成功');
      setModalVisible(false);
      form.resetFields();
      setFileList([]);
      fetchData();
      fetchSummary();
    } catch (error: any) {
      message.error(error.response?.data?.message || '创建失败');
    }
  };

  const handleAddComment = async (values: any) => {
    if (!currentContract) return;
    try {
      await api.post(`/contracts/${currentContract._id}/comments`, values);
      message.success('评论成功');
      commentForm.resetFields();
    } catch (error) {
      message.error('评论失败');
    }
  };

  const columns = [
    { title: '合同编号', dataIndex: 'contractNo', key: 'contractNo' },
    { 
      title: '客户', 
      dataIndex: 'customerId',
      render: (c: any) => c?.customerName || '-'
    },
    { 
      title: '商机', 
      dataIndex: 'opportunityId',
      render: (o: any) => o?.name || '-'
    },
    { 
      title: '签约日期', 
      dataIndex: 'signDate',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD')
    },
    { 
      title: '金额', 
      dataIndex: 'amount',
      render: (amt: number) => `¥${(amt || 0).toLocaleString()}`,
      sorter: (a: Contract, b: Contract) => a.amount - b.amount
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: any = {
          draft: 'default',
          signed: 'processing',
          executing: 'warning',
          completed: 'success'
        };
        const labels: any = {
          draft: '草稿',
          signed: '已签订',
          executing: '执行中',
          completed: '已完成'
        };
        return <Tag color={colors[status]}>{labels[status]}</Tag>;
      }
    },
    {
      title: '附件',
      render: (_: any, record: Contract) => (
        record.attachments && record.attachments.length > 0 ? 
        <a href={`http://localhost:5000${record.attachments[0]}`} target="_blank" rel="noreferrer">
          <Tag icon={<FileOutlined />}>查看</Tag>
        </a> : '-'
      )
    },
    {
      title: '复盘',
      render: (_: any, record: Contract) => (
        <Button 
          size="small"
          icon={<CommentOutlined />} 
          onClick={() => {
            setCurrentContract(record);
            setCommentDrawer(true);
          }}
        >
          {record.comments?.length || 0}
        </Button>
      )
    }
  ];

  return (
    <div>
      <div style={{ 
        background: '#f0f5ff', 
        padding: 16, 
        marginBottom: 16, 
        borderRadius: 8,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontSize: 12, color: '#666' }}>本月合同统计</div>
          <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1890ff' }}>
            ¥{summary.totalAmount.toLocaleString()}
            <span style={{ fontSize: 14, color: '#666', marginLeft: 8, fontWeight: 'normal' }}>
              共{summary.count}份
            </span>
          </div>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => {
          setModalVisible(true);
          form.resetFields();
        }}>
          新建合同
        </Button>
      </div>

      <Form form={searchForm} layout="inline" onFinish={handleSearch} style={{ marginBottom: 16 }}>
        <Form.Item name="contractNo" label="合同编号">
          <Input placeholder="搜索编号" allowClear />
        </Form.Item>
        <Form.Item name="customerName" label="客户名称">
          <Input placeholder="搜索客户" allowClear />
        </Form.Item>
        <Form.Item name="dateRange" label="签约日期">
          <RangePicker />
        </Form.Item>
        <Form.Item name="status" label="状态">
          <Select placeholder="选择状态" allowClear style={{ width: 120 }}>
            <Select.Option value="draft">草稿</Select.Option>
            <Select.Option value="signed">已签订</Select.Option>
            <Select.Option value="executing">执行中</Select.Option>
            <Select.Option value="completed">已完成</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>搜索</Button>
        </Form.Item>
      </Form>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="_id" 
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="新建合同"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item name="contractNo" label="合同编号" rules={[{ required: true }]}>
            <Input placeholder="例如：HT2024001" />
          </Form.Item>
          
          <Form.Item name="customerId" label="客户ID" rules={[{ required: true }]}>
            <Input placeholder="请输入客户ID" />
          </Form.Item>

          <Form.Item name="opportunityId" label="关联商机ID" rules={[{ required: true }]}>
            <Input placeholder="请输入商机ID" />
          </Form.Item>

          <Form.Item name="signDate" label="签约日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item name="amount" label="合同金额" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} min={0} placeholder="元" />
          </Form.Item>

          <Form.Item name="status" label="合同状态" initialValue="signed">
            <Select>
              <Select.Option value="draft">草稿</Select.Option>
              <Select.Option value="signed">已签订（自动标记商机赢单）</Select.Option>
              <Select.Option value="executing">执行中</Select.Option>
              <Select.Option value="completed">已完成</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item label="合同扫描件">
            <Upload
              fileList={fileList}
              onChange={({ fileList }) => setFileList(fileList)}
              beforeUpload={() => false}
              multiple
              accept=".pdf,.doc,.docx,.jpg,.png"
            >
              <Button>上传文件（PDF/Word/图片）</Button>
            </Upload>
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>提交</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="业务复盘讨论"
        placement="right"
        width={400}
        onClose={() => setCommentDrawer(false)}
        open={commentDrawer}
      >
        {currentContract && (
          <>
            <div style={{ 
              marginBottom: 16, 
              padding: 12, 
              background: '#f5f5f5', 
              borderRadius: 4,
              borderLeft: '4px solid #1890ff'
            }}>
              <div style={{ fontWeight: 'bold', fontSize: 16 }}>{currentContract.contractNo}</div>
              <div style={{ color: '#666', fontSize: 12, marginTop: 4 }}>
                金额：¥{(currentContract.amount || 0).toLocaleString()}
              </div>
            </div>

            <List
              itemLayout="horizontal"
              dataSource={currentContract.comments || []}
              renderItem={(item: any) => (
                <List.Item style={{ borderBottom: '1px solid #f0f0f0', padding: '8px 0' }}>
                  <List.Item.Meta
                    avatar={<Avatar style={{ backgroundColor: '#87d068' }}>{item.userName?.[0] || 'U'}</Avatar>}
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 'bold' }}>{item.userName}</span>
                        <span style={{ fontSize: 11, color: '#999' }}>{dayjs(item.createdAt).format('MM-DD HH:mm')}</span>
                      </div>
                    }
                    description={
                      <div style={{ 
                        background: '#fafafa',
                        padding: '6px 10px',
                        borderRadius: 4,
                        marginTop: 4
                      }}>
                        {item.content.split(/(@[^\s]+)/).map((part: string, i: number) => 
                          part.startsWith('@') ? 
                            <span key={i} style={{ color: '#1890ff', fontWeight: 'bold' }}>{part}</span> : 
                            part
                        )}
                      </div>
                    }
                  />
                </List.Item>
              )}
              style={{ maxHeight: 'calc(100vh - 280px)', overflow: 'auto', marginBottom: 16 }}
            />

            <Form form={commentForm} onFinish={handleAddComment}>
              <Form.Item name="content" rules={[{ required: true, message: '请输入评论内容' }]}>
                <Input.TextArea 
                  rows={3} 
                  placeholder="输入评论，使用@姓名提及相关人员（例如：@张三 请确认交付时间）" 
                />
              </Form.Item>
              <div style={{ color: '#999', fontSize: 12, marginBottom: 8 }}>
                💡 提示：使用@+姓名可以提醒相关人员查看
              </div>
              <Button type="primary" htmlType="submit" block>发表评论</Button>
            </Form>
          </>
        )}
      </Drawer>
    </div>
  );
};

export default ContractList;