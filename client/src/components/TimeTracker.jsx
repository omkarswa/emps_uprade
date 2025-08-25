import React, { useState, useEffect } from 'react';
import { Button, Card, Typography, Space, Alert, Spin, Badge } from 'antd';
import { ClockCircleOutlined, CheckCircleOutlined, FieldTimeOutlined } from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';

const { Title, Text } = Typography;

const TimeTracker = ({ employeeId }) => {
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [lastCheckIn, setLastCheckIn] = useState(null);
  const [totalHoursWorked, setTotalHoursWorked] = useState(0);
  const [currentSessionDuration, setCurrentSessionDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchEmployeeStatus();
    
    // Set up interval to update current session duration
    let interval;
    if (isClockedIn) {
      interval = setInterval(() => {
        setCurrentSessionDuration(prev => prev + 1);
      }, 60000); // Update every minute
    }
    
    return () => clearInterval(interval);
  }, [isClockedIn]);

  const fetchEmployeeStatus = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/time-entries/employee/${employeeId}/status`);
      const { isClockedIn, lastCheckIn, totalHoursWorked, currentEntry } = response.data;
      
      setIsClockedIn(isClockedIn);
      setLastCheckIn(lastCheckIn);
      setTotalHoursWorked(totalHoursWorked || 0);
      
      if (currentEntry) {
        // Calculate minutes since check-in
        const minutes = Math.floor((new Date() - new Date(currentEntry.checkIn)) / (1000 * 60));
        setCurrentSessionDuration(minutes);
      }
    } catch (err) {
      setError('Failed to fetch employee status');
      console.error('Error fetching employee status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClockIn = async () => {
    try {
      setLoading(true);
      await axios.post(`/api/employees/${employeeId}/clock-in`, {
        location: 'Office', // In a real app, you might get this from geolocation
      });
      await fetchEmployeeStatus();
    } catch (err) {
      setError('Failed to clock in');
      console.error('Error clocking in:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClockOut = async () => {
    try {
      setLoading(true);
      await axios.post(`/api/employees/${employeeId}/clock-out`, {
        notes: 'Regular work hours' // Optional notes
      });
      await fetchEmployeeStatus();
      setCurrentSessionDuration(0);
    } catch (err) {
      setError('Failed to clock out');
      console.error('Error clocking out:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (loading && !isClockedIn) {
    return <Spin tip="Loading time tracker..." />;
  }

  return (
    <Card 
      title={
        <Space>
          <FieldTimeOutlined />
          <span>Time Tracker</span>
          {isClockedIn && (
            <Badge status="processing" text="Active" />
          )}
        </Space>
      }
      style={{ marginBottom: 24 }}
    >
      {error && (
        <Alert
          message="Error"
          description={error}
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}
      
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={2}>
          {isClockedIn ? 'You are clocked in' : 'You are clocked out'}
        </Title>
        
        {isClockedIn && lastCheckIn && (
          <Text type="secondary">
            Since {moment(lastCheckIn).format('h:mm A')} • {formatDuration(currentSessionDuration)}
          </Text>
        )}
      </div>
      
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <Text strong>Today's Total: </Text>
        <Text>{formatDuration(totalHoursWorked * 60)}</Text>
      </div>
      
      <div style={{ textAlign: 'center' }}>
        {isClockedIn ? (
          <Button 
            type="primary" 
            danger 
            size="large"
            icon={<CheckCircleOutlined />}
            onClick={handleClockOut}
            loading={loading}
          >
            Clock Out
          </Button>
        ) : (
          <Button 
            type="primary" 
            size="large"
            icon={<ClockCircleOutlined />}
            onClick={handleClockIn}
            loading={loading}
          >
            Clock In
          </Button>
        )}
      </div>
    </Card>
  );
};

export default TimeTracker;
