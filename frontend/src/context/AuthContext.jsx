import React, { createContext, useState, useEffect, useContext } from 'react';
import API from '../api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userInfo = localStorage.getItem('userInfo');
    
    if (userInfo) {
      setUser(JSON.parse(userInfo));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      console.log('[AUTH] Starting login process for:', email);
      
      // Validate inputs
      if (!email || !email.includes('@')) {
        console.warn('[AUTH] Invalid email format:', email);
        return { 
          success: false, 
          message: 'Please enter a valid email address' 
        };
      }
      
      if (!password || password.length < 1) {
        console.warn('[AUTH] Password is empty');
        return { 
          success: false, 
          message: 'Password cannot be empty' 
        };
      }

      console.log('[AUTH] Sending login request to API...');
      const { data } = await API.post('/api/auth/login', {
        email,
        password
      });
      
      console.log('[AUTH] Login successful, response:', data);
      console.log('[AUTH] User ID:', data.user?.id);
      console.log('[AUTH] Token received:', data.token ? 'Yes' : 'No');
      
      localStorage.setItem('userInfo', JSON.stringify(data.user || data));
      localStorage.setItem('token', data.token);
      setUser(data.user || data);
      
      console.log('[AUTH] User data saved to localStorage and state');
      return { success: true };
    } catch (error) {
      console.error('[AUTH] Login error:', error);
      console.error('[AUTH] Error response:', error.response?.data);
      console.error('[AUTH] Error status:', error.response?.status);
      
      const errorMessage = error.response?.data?.message || 'Login failed. Please try again.';
      console.log('[AUTH] Returning error to user:', errorMessage);
      
      return { 
        success: false, 
        message: errorMessage
      };
    }
  };

  const register = async (username, email, password) => {
    try {
      console.log('[AUTH] Starting registration process for:', email);
      
      // Validate inputs
      if (!username || username.trim().length < 2) {
        console.warn('[AUTH] Invalid username');
        return { 
          success: false, 
          message: 'Username must be at least 2 characters' 
        };
      }
      
      if (!email || !email.includes('@')) {
        console.warn('[AUTH] Invalid email format:', email);
        return { 
          success: false, 
          message: 'Please enter a valid email address' 
        };
      }
      
      if (!password || password.length < 6) {
        console.warn('[AUTH] Password too short');
        return { 
          success: false, 
          message: 'Password must be at least 6 characters' 
        };
      }

      console.log('[AUTH] Sending registration request to API...');
      const { data } = await API.post('/api/auth/register', {
        username,
        email,
        password
      });
      
      console.log('[AUTH] Registration successful, response:', data);
      console.log('[AUTH] User ID:', data.user?.id);
      console.log('[AUTH] Token received:', data.token ? 'Yes' : 'No');
      
      localStorage.setItem('userInfo', JSON.stringify(data.user || data));
      localStorage.setItem('token', data.token);
      setUser(data.user || data);
      
      console.log('[AUTH] User data saved to localStorage and state');
      return { success: true };
    } catch (error) {
      console.error('[AUTH] Registration error:', error);
      console.error('[AUTH] Error response:', error.response?.data);
      console.error('[AUTH] Error status:', error.response?.status);
      
      const errorMessage = error.response?.data?.message || 'Registration failed. Please try again.';
      console.log('[AUTH] Returning error to user:', errorMessage);
      
      return { 
        success: false, 
        message: errorMessage
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('userInfo');
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
