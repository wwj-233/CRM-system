import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TabBar } from 'antd-mobile';
import { 
  UserCircleOutline, 
  MessageOutline, 
  HistogramOutline,
  FileOutline,
  AddCircleOutline
} from 'antd-mobile-icons';

const MobileLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const tabs = [
    { key: '/m/customers', title: '客户', icon: <UserCircleOutline /> },
    { key: '/m/opportunities', title: '商机', icon: <HistogramOutline /> },
    { key: '/m/follow-ups/new', title: '快速跟进', icon: <AddCircleOutline /> },
    { key: '/m/follow-ups', title: '记录', icon: <MessageOutline /> },
    { key: '/m/contracts', title: '合同', icon: <FileOutline /> },
  ];

  React.useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.match(/MicroMessenger/i) || ua.match(/DingTalk/i) || ua.match(/Feishu/i)) {
      document.body.style.fontSize = '16px';
    }
  }, []);

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#f5f5f5' }}>
      <div style={{ 
        background: '#1677ff', 
        color: 'white', 
        padding: '12px 16px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <div style={{ fontSize: 18, fontWeight: 'bold' }}>CRM销售助手</div>
        <div style={{ fontSize: 12, opacity: 0.9 }}>欢迎，{user?.name || '销售'}</div>
      </div>
      
      <div style={{ flex: 1, overflow: 'auto', padding: '8px 0' }}>
        <Outlet />
      </div>

      <TabBar 
        activeKey={location.pathname} 
        onChange={key => navigate(key)}
        style={{ 
          background: 'white', 
          borderTop: '1px solid #eee',
          height: '50px',
          '--active-title-color': '#1677ff'
        } as any}
      >
        {tabs.map(item => (
          <TabBar.Item key={item.key} icon={item.icon} title={item.title} />
        ))}
      </TabBar>
    </div>
  );
};

export default MobileLayout;