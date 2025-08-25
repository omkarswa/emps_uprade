import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Layout, Menu, Button, Avatar, Dropdown, Typography, Badge, Divider, theme } from 'antd';
import { 
  LogoutOutlined, 
  UserOutlined, 
  MenuFoldOutlined, 
  MenuUnfoldOutlined,
  DashboardOutlined,
  ClockCircleOutlined,
  TeamOutlined,
  SettingOutlined,
  BellOutlined
} from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

export const Dashboard = () => {
  const { currentUser, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [selectedKey, setSelectedKey] = useState('1');
  const location = useLocation();
  const navigate = useNavigate();

  const { token } = theme.useToken();
  const colorBgContainer = token.colorBgContainer;
  const borderRadiusLG = token.borderRadiusLG;

  useEffect(() => {
    if (location.pathname.includes('time-entries')) setSelectedKey('2');
    else if (location.pathname.includes('team')) setSelectedKey('3');
    else setSelectedKey('1');
  }, [location]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      label: (
        <Link to="/profile">
          <UserOutlined /> Profile
        </Link>
      ),
    },
    { type: 'divider' },
    {
      key: 'logout',
      label: (
        <span onClick={handleLogout}>
          <LogoutOutlined /> Logout
        </span>
      ),
    },
  ];

  return (
    <Layout className="min-h-screen">
      {/* Sidebar */}
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={250}
        className="fixed left-0 top-0 bottom-0 z-10"
      >
        <div
          className="h-16 mx-4 my-4 rounded-md flex items-center justify-center text-white font-bold text-lg truncate"
          style={{ background: 'rgba(255,255,255,0.2)' }}
        >
          {collapsed ? 'EMP' : 'Employee Portal'}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={[
            { key: '1', icon: <DashboardOutlined />, label: 'Dashboard', onClick: () => navigate('/') },
            { key: '2', icon: <ClockCircleOutlined />, label: 'Time Entries', onClick: () => navigate('/time-entries') },
            { key: '3', icon: <TeamOutlined />, label: 'Team', onClick: () => navigate('/team') },
            { key: '4', icon: <SettingOutlined />, label: 'Settings', disabled: true },
          ]}
        />
      </Sider>

      {/* Main Layout */}
      <Layout style={{ marginLeft: collapsed ? 80 : 250, transition: 'all 0.2s' }}>
        <Header
          className="flex items-center justify-between px-6 sticky top-0 z-10 shadow-md"
          style={{ background: colorBgContainer }}
        >
          <div className="flex items-center gap-2">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              className="text-lg"
            />
            <Title level={4} className="!m-0">
              {location.pathname.includes('time-entries')
                ? 'Time Entries'
                : location.pathname.includes('team')
                ? 'Team'
                : 'Dashboard'}
            </Title>
          </div>

          <div className="flex items-center gap-4">
            <Badge dot>
              <Button type="text" icon={<BellOutlined className="text-lg" />} />
            </Badge>
            <Divider type="vertical" className="h-6" />
            <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
              <div className="flex items-center gap-2 cursor-pointer p-1 rounded-md hover:bg-gray-100 transition">
                <Avatar style={{ backgroundColor: '#1890ff' }}>
                  {currentUser?.name
                    ? currentUser.name.split(' ').map((n) => n[0]).join('')
                    : <UserOutlined />}
                </Avatar>
                {!collapsed && (
                  <div className="text-left">
                    <Text strong className="block leading-tight">
                      {currentUser?.name || 'User'}
                    </Text>
                    <Text type="secondary" className="text-xs leading-tight">
                      {currentUser?.role || 'Employee'}
                    </Text>
                  </div>
                )}
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content
          className="m-6 p-6"
          style={{ background: colorBgContainer, borderRadius: borderRadiusLG }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default Dashboard;
