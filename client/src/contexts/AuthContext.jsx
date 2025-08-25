import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { message } from 'antd';

// Create the authentication context
export const AuthContext = createContext();

// Custom hook to use the auth context
export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  // Check for existing session on initial load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Check if user is already logged in (e.g., from localStorage or session)
        const user = JSON.parse(localStorage.getItem('user'));
        if (user) {
          // Optionally validate token with backend
          // const isValid = await validateToken(user.token);
          // if (isValid) {
          setCurrentUser(user);
          // }
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Login function
  const login = useCallback(async (email, password) => {
    try {
      // Replace with your actual API call
      // const response = await fetch('/api/auth/login', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ email, password }),
      // });
      // const data = await response.json();
      
      // Mock response for demo
      const data = {
        id: '1',
        email,
        name: email.split('@')[0],
        token: 'mock-jwt-token',
        role: 'admin',
        avatar: null
      };

      if (data) {
        setCurrentUser(data);
        localStorage.setItem('user', JSON.stringify(data));
        
        // Redirect to the intended URL or home
        const from = location.state?.from?.pathname || '/';
        navigate(from, { replace: true });
        
        return { success: true };
      }
      
      throw new Error('Login failed');
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }, [navigate, location]);

  // Logout function
  const logout = useCallback(async () => {
    try {
      // Optional: Call your API to invalidate the token
      // await fetch('/api/auth/logout', {
      //   method: 'POST',
      //   headers: {
      //     'Authorization': `Bearer ${currentUser?.token}`,
      //   },
      // });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear user data
      setCurrentUser(null);
      localStorage.removeItem('user');
      
      // Redirect to login page
      navigate('/login', { state: { from: location }, replace: true });
    }
  }, [currentUser, navigate, location]);

  // Check if user is authenticated
  const isAuthenticated = useCallback(() => {
    return !!currentUser;
  }, [currentUser]);

  // Check if user has specific role
  const hasRole = useCallback((role) => {
    if (!currentUser) return false;
    if (Array.isArray(role)) {
      return role.includes(currentUser.role);
    }
    return currentUser.role === role;
  }, [currentUser]);

  // Update user data
  const updateUser = useCallback((userData) => {
    setCurrentUser(prev => {
      const updatedUser = { ...prev, ...userData };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      return updatedUser;
    });
  }, []);

  // The context value that will be provided to child components
  const value = {
    currentUser,
    loading,
    login,
    logout,
    isAuthenticated,
    hasRole,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

// Higher Order Component for protecting routes
export const withAuth = (Component) => {
  return function WithAuth(props) {
    const { currentUser, loading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
      if (!loading && !currentUser) {
        // Redirect to login page with the return URL
        navigate('/login', { 
          state: { from: location },
          replace: true 
        });
      }
    }, [currentUser, loading, navigate, location]);

    if (loading || !currentUser) {
      return (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
        }}>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    return <Component {...props} />;
  };
};

export default AuthContext;
