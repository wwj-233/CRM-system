import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../services/api';
import { Salesperson, Region } from '../types';

const SalespersonList: React.FC = () => {
  const [data, setData] = useState<Salesperson[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/salespersons');
      setData(response.data);
    } catch (error) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (values: any) => {
    try {
      if (editingId) {
        await api.put(`/salespersons/${editingId}`, values);
        message.success('更新成功');
      } else {
        await api.post('/salespersons', values);
        message.success('创建成功');
      }
      setModalVisible(false);
      form.resetFields();
      setEditingId(null);
      fetchData();
    } catch (error: any) {
      message.error(error.response?.data?.message || '操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/salespersons/${id}`);
      message.success('删除成功');
      fetchData();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const columns = [
    { title: '姓名', dataIndex: 'name', key: 'name' },
    { 
      title: '销售区域', 
      dataIndex: 'region', 
      key: 'region',
      render: (text: Region) => text
    },
    { title: '工作地点', dataIndex: 'workLocation', key: 'workLocation' },
    { title: '销售Leader', dataIndex: 'salesLeader', key: 'salesLeader' },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Salesperson) => (
        <>
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => {
              setEditingId(record._id);
              form.setFieldsValue(record);
              setModalVisible(true);
            }}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description="删除后将无法恢复，是否继续？"
            onConfirm={() => handleDelete(record._id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={() => {
            setEditingId(null);
            form.resetFields();
            setModalVisible(true);
          }}
        >
          新建销售人员
        </Button>
      </div>

      <Table 
        columns={columns} 
        dataSource={data} 
        rowKey="_id" 
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title={editingId ? '编辑销售人员' : '新建销售人员'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          {!editingId && (
            <>
              <Form.Item name="username" label="登录账号" rules={[{ required: true }]}>
                <Input placeholder="请输入登录账号" />
              </Form.Item>
              <Form.Item name="password" label="初始密码" rules={[{ required: true }]}>
                <Input.Password placeholder="请输入初始密码" />
              </Form.Item>
            </>
          )}
          
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input placeholder="请输入姓名" />
          </Form.Item>
          
          <Form.Item name="region" label="销售区域" rules={[{ required: true }]}>
            <Select placeholder="请选择销售区域">
              {Object.values(Region).map(region => (
                <Select.Option key={region} value={region}>{region}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item name="workLocation" label="工作地点" rules={[{ required: true }]}>
            <Input placeholder="请输入工作地点" />
          </Form.Item>
          
          <Form.Item name="salesLeader" label="销售Leader" rules={[{ required: true }]}>
            <Input placeholder="请输入销售Leader" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingId ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SalespersonList;