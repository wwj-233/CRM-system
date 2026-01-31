import React from 'react';
import { Layout, Menu, Button } from 'antd';
import { 
  UserOutlined, 
  TeamOutlined, 
  LogoutOutlined,
  DashboardOutlined,
  ScheduleOutlined,
  SoundOutlined,
  FileTextOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import { useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const { Header, Sider, Content } = Layout;

const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, isDirector } = useAuth();

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '工作台'
    },
    ...(isDirector ? [{
      key: '/salespersons',
      icon: <TeamOutlined />,
      label: '销售人员管理'
    }] : []),
    {
      key: '/customers',
      icon: <UserOutlined />,
      label: '客户管理'
    },
    {
      key: '/opportunities',
      icon: <ScheduleOutlined />,
      label: '商机看板'
    },
    {
      key: '/follow-ups',
      icon: <SoundOutlined />,
      label: '客户跟进'
    },
    {
      key: '/todos',
      icon: <ClockCircleOutlined />,
      label: '跟进待办'
    },
    {
      key: '/contracts',
      icon: <FileTextOutlined />,
      label: '合同管理'
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        background: '#001529', 
        color: 'white', 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ color: 'white', margin: 0 }}>CRM 客户管理系统</h1>
        <div>
          <span style={{ marginRight: 16 }}>欢迎，{user?.name}（{user?.role === 'director' ? '总监' : '销售'}）</span>
          <Button icon={<LogoutOutlined />} onClick={logout} type="primary" danger>
            退出
          </Button>
        </div>
      </Header>
      
      <Layout>
        <Sider theme="light" width={200}>
          <Menu
            mode="inline"
            defaultSelectedKeys={['/dashboard']}
            style={{ height: '100%', borderRight: 0 }}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
          />
        </Sider>
        
        <Content style={{ 
          margin: '24px 16px', 
          padding: 24, 
          background: '#fff',
          minHeight: 280
        }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;