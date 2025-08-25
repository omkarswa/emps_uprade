import React, { useState, useEffect } from 'react';
import { Table, Card, Button, Space, Typography, Avatar, Tag, Input, Select, message } from 'antd';
import { TeamOutlined, UserAddOutlined, SearchOutlined, UserOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Text } = Typography;
const { Search } = Input;
const { Option } = Select;

export const TeamView = ({ employeeId, isCEO = false }) => {
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [departments, setDepartments] = useState([]);

  const fetchTeamMembers = async () => {
    try {
      setLoading(true);
      const url = isCEO ? '/api/employees' : `/api/employees/team/${employeeId}`;
      const response = await axios.get(url);
      setTeamMembers(response.data);
    } catch (error) {
      console.error('Error fetching team members:', error);
      message.error('Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamMembers();
    fetchDepartments();
  }, [employeeId]);

  const fetchDepartments = async () => {
    try {
      const response = await axios.get('/api/employees/departments');
      setDepartments(response.data);
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const filteredMembers = teamMembers.filter(member => {
    const matchesSearch =
      member.name.toLowerCase().includes(searchText.toLowerCase()) ||
      member.email.toLowerCase().includes(searchText.toLowerCase());
    const matchesDepartment =
      departmentFilter === 'all' || member.department === departmentFilter;
    return matchesSearch && matchesDepartment;
  });

  const columns = [
    {
      title: 'Employee',
      dataIndex: 'name',
      key: 'name',
      render: (_, record) => (
        <Space>
          <Avatar icon={<UserOutlined />} />
          <div>
            <div className="font-medium">{record.name}</div>
            <Text type="secondary" className="text-sm">{record.email}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: 'Department',
      dataIndex: 'department',
      key: 'department',
      render: (dept) => <Tag color="blue">{dept}</Tag>,
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role) => {
        let color =
          role === 'CEO' ? 'gold' : role === 'Manager' ? 'purple' : 'default';
        return <Tag color={color}>{role}</Tag>;
      },
    },
    {
      title: 'Status',
      dataIndex: 'isClockedIn',
      key: 'status',
      render: (isClockedIn) => (
        <Tag color={isClockedIn ? 'green' : 'default'}>
          {isClockedIn ? 'Clocked In' : 'Clocked Out'}
        </Tag>
      ),
    },
  ];

  return (
    <Card
      className="shadow-lg rounded-xl"
      title={
        <Space>
          <TeamOutlined />
          <span className="font-semibold">
            {isCEO ? 'All Employees' : 'My Team'}
          </span>
        </Space>
      }
      extra={
        <Button type="primary" icon={<UserAddOutlined />}>
          Add Team Member
        </Button>
      }
    >
      {/* Filters Section */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-4 mb-4">
        <Search
          placeholder="Search team members..."
          prefix={<SearchOutlined />}
          className="w-full md:w-64"
          onSearch={setSearchText}
          onChange={(e) => setSearchText(e.target.value)}
          value={searchText}
          allowClear
        />
        <Select
          value={departmentFilter}
          className="w-full md:w-52"
          onChange={setDepartmentFilter}
          placeholder="Filter by department"
        >
          <Option value="all">All Departments</Option>
          {departments.map((dept) => (
            <Option key={dept} value={dept}>
              {dept}
            </Option>
          ))}
        </Select>
      </div>

      {/* Table */}
      <Table
        columns={columns}
        dataSource={filteredMembers}
        rowKey="_id"
        loading={loading}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 'max-content' }}
      />
    </Card>
  );
};
