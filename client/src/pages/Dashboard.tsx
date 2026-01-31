import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Button, Table, Statistic } from 'antd';
import { 
  FunnelChart, Funnel, Tooltip, Cell, ResponsiveContainer,
  PieChart, Pie, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend 
} from 'recharts';
import { 
  UserOutlined, 
  FundOutlined, 
  FileTextOutlined,
  RiseOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#13c2c2'];

const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<any>({});
  const [funnelData, setFunnelData] = useState<any[]>([]);
  const [sceneData, setSceneData] = useState<any[]>([]);
  const [regionData, setRegionData] = useState<any[]>([]);
  const [ranking, setRanking] = useState<any[]>([]);
  const { isDirector } = useAuth();

  useEffect(() => {
    fetchMetrics();
    fetchFunnel();
    fetchSceneStats();
    fetchRegionStats();
    fetchRanking();
  }, []);

  const fetchMetrics = async () => {
    try {
      const res = await api.get('/dashboard/metrics');
      setMetrics(res.data);
    } catch (error) {
      console.error('获取指标失败');
    }
  };

  const fetchFunnel = async () => {
    try {
      const res = await api.get('/dashboard/funnel');
      setFunnelData(res.data);
    } catch (error) {
      console.error('获取漏斗失败');
    }
  };

  const fetchSceneStats = async () => {
    try {
      const res = await api.get('/dashboard/scene-stats');
      setSceneData(res.data.map((item: any) => ({ name: item.scene, value: item.count })));
    } catch (error) {
      console.error('获取场景失败');
    }
  };

  const fetchRegionStats = async () => {
    try {
      const res = await api.get('/dashboard/region-distribution');
      setRegionData(res.data.map((item: any) => ({ name: item.region, value: item.count })));
    } catch (error) {
      console.error('获取区域失败');
    }
  };

  const fetchRanking = async () => {
    try {
      const res = await api.get('/dashboard/ranking');
      setRanking(res.data);
    } catch (error) {
      console.error('获取排行失败');
    }
  };

  const columns = [
    { title: '排名', dataIndex: 'index', render: (_: any, __: any, index: number) => index + 1 },
    { title: '销售', dataIndex: 'salesperson' },
    { title: '合同金额', dataIndex: 'totalAmount', render: (val: number) => `¥${(val || 0).toLocaleString()}` },
    { title: '合同数', dataIndex: 'count' }
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic 
              title="客户总数" 
              value={metrics.customerCount || 0} 
              prefix={<UserOutlined />} 
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic 
              title="活跃商机" 
              value={metrics.activeOpportunities || 0} 
              prefix={<FundOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic 
              title="本月合同额" 
              value={metrics.monthAmount || 0} 
              prefix={<RiseOutlined />}
              valueStyle={{ color: '#3f8600' }}
              suffix="元"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic 
              title="本周新签" 
              value={metrics.weekNewContracts || 0} 
              prefix={<FileTextOutlined />}
            />
            <Button type="link" size="small" style={{ padding: 0 }} onClick={() => window.location.href = '/contracts'}>
              查看详情→
            </Button>
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col xs={24} lg={12}>
          <Card title="商机转化漏斗">
            <ResponsiveContainer width="100%" height={300}>
              <FunnelChart>
                <Tooltip formatter={(value: any) => [`${value}个`, '数量']} />
                <Funnel
                  dataKey="count"
                  data={funnelData}
                  isAnimationActive
                >
                  {funnelData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
            <div style={{ fontSize: 12, color: '#666' }}>
              {funnelData.map((d: any, i: number) => (
                <div key={i} style={{ marginBottom: 4 }}>
                  • {d.stage}: {d.count}个 {i > 0 && d.conversionRate !== 100 && `(转化率 ${d.conversionRate}%)`}
                </div>
              ))}
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="客户场景分布">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={sceneData}
                  cx="50%"
                  cy="50%"
                  labelLine={true}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {sceneData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="客户区域分布">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={regionData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#1890ff" name="客户数" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="销售排行榜（本月合同金额）">
            <Table 
              dataSource={ranking} 
              columns={columns} 
              rowKey="salesperson"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      {isDirector && (
        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col span={24}>
            <Card title="全局管理工具" extra={<GlobalOutlined />}>
              <Button type="primary" style={{ marginRight: 8 }} onClick={() => window.location.href = '/duplicate-customers'}>
                重复客户管理
              </Button>
              <Button onClick={() => window.location.href = '/public-sea-logs'}>
                查看公海释放日志
              </Button>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default Dashboard;