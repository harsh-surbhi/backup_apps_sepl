import React, { createContext, useState, useContext, useEffect } from 'react';
import { authService } from '../services/auth.service';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        // No shared session; send user to main EasyReminder login
        console.log('No token found, redirecting to main app login');
        setLoading(false);
        window.location.href = '/login';
        return;
      }

      try {
        console.log('Fetching current user from API...');
        const [me, allUserNames] = await Promise.all([
          authService.getCurrentUser(),
          authService.getAllUserNames().catch(() => []),
        ]);
        if (me) {
          const matched = (allUserNames || []).find((u) =>
            String(u.id) === String(me.id) ||
            (u.email && me.email && String(u.email).toLowerCase() === String(me.email).toLowerCase())
          );

          const resolvedFirstName = matched?.firstName || me.firstName || '';
          const resolvedLastName = matched?.lastName || me.lastName || '';
          const combinedName = `${resolvedFirstName} ${resolvedLastName}`.trim();
          const resolvedFullName =
            combinedName || matched?.fullName || me.fullName || me.email || '';

          const enrichedUser = {
            ...me,
            firstName: resolvedFirstName,
            lastName: resolvedLastName,
            fullName: resolvedFullName,
          };

          console.log('Got user from API:', enrichedUser);
          localStorage.setItem('user', JSON.stringify(enrichedUser));
          setUser(enrichedUser);
        } else {
          console.log('No user returned from API, redirecting to main app');
          setLoading(false);
          window.location.href = '/login';
        }
      } catch (err) {
        console.error('Failed to hydrate user from main session:', err);
        console.error('Error details:', err.response?.status, err.response?.data);
        
        // Check if there's a cached user in localStorage
        const cachedUser = localStorage.getItem('user');
        if (cachedUser) {
          try {
            const parsedUser = JSON.parse(cachedUser);
            console.log('Using cached user data:', parsedUser);
            setUser(parsedUser);
          } catch (parseErr) {
            console.error('Failed to parse cached user:', parseErr);
            // Only redirect if we can't use cached data
            setLoading(false);
            window.location.href = '/login';
          }
        } else {
          // No cached user, redirect to main app login
          setLoading(false);
          window.location.href = '/login';
        }
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const login = async () => {
    // Authentication is delegated to EasyReminder; redirect to main app
    window.location.href = '/';
    return Promise.reject(new Error('Use EasyReminder login'));
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const isAdmin = () => {
    if (!user) return false;
    // Check insurance portal's role_name (returned from /auth/me)
    return (user.role || '').toLowerCase() === 'admin';
  };

  const value = {
    user,
    login,
    logout,
    isAdmin,
    isAuthenticated: !!user,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
