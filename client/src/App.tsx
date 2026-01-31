import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import AppLayout from './components/Layout';
import MobileLayout from './components/MobileLayout';
import SalespersonList from './pages/SalespersonList';
import CustomerList from './pages/CustomerList';
import OpportunityBoard from './pages/OpportunityBoard';
import FollowUpList from './pages/FollowUpList';
import ContractList from './pages/ContractList';
import Dashboard from './pages/Dashboard';
import TodoBoard from './pages/TodoBoard';
import PrivateRoute from './components/PrivateRoute';
import { useIsMobile } from './hooks/useIsMobile';

function App() {
  const isMobile = useIsMobile();
  
  return (
    <ConfigProvider locale={zhCN}>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            {isMobile && (
              <Route path="/m" element={<PrivateRoute><MobileLayout /></PrivateRoute>}>
                <Route path="customers" element={<CustomerList />} />
                <Route path="opportunities" element={<OpportunityBoard />} />
                <Route path="follow-ups" element={<FollowUpList />} />
                <Route path="follow-ups/new" element={<FollowUpList />} />
                <Route path="contracts" element={<ContractList />} />
              </Route>
            )}
            
            <Route path="/" element={<PrivateRoute><AppLayout /></PrivateRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="salespersons" element={<SalespersonList />} />
              <Route path="customers" element={<CustomerList />} />
              <Route path="opportunities" element={<OpportunityBoard />} />
              <Route path="follow-ups" element={<FollowUpList />} />
              <Route path="contracts" element={<ContractList />} />
              <Route path="todos" element={<TodoBoard />} />
            </Route>
            
            <Route path="*" element={<Navigate to={isMobile ? "/m/customers" : "/dashboard"} replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ConfigProvider>
  );
}

export default App;