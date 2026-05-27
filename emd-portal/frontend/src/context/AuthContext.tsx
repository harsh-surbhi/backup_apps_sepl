import React, { createContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { adminApi } from '../services/api';

export interface UserPermissions {
  can_view_products: boolean;
  can_view_tasks: boolean;
  can_view_emd: boolean;
  can_view_insurance?: boolean;
  can_view_sepl?: boolean;
  can_create_sepl?: boolean;
  can_delete_sepl?: boolean;
  can_view_billing_portal?: boolean;
  can_create_billing_portal?: boolean;
  can_delete_billing_portal?: boolean;
  can_view_hr_recruitment?: boolean;
  can_create_hr_recruitment?: boolean;
  can_delete_hr_recruitment?: boolean;
  can_view_letters?: boolean;
  can_create_letters?: boolean;
  can_delete_letters?: boolean;
  is_authorized_signatory?: boolean;
  can_view_tasktracker?: boolean;
  can_create_tasktracker?: boolean;
  can_delete_tasktracker?: boolean;
  is_admin: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  permissions?: UserPermissions;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  permissionsLoaded: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  setUser: (user: User | null) => void;
  setIsLoading: (loading: boolean) => void;
  fetchPermissions: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [isLoading, setIsLoading] = useState(false);
  // Default to loaded so UI isn’t blocked if we don’t have a token yet
  const [permissionsLoaded, setPermissionsLoaded] = useState(() => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) return true;
    const user = JSON.parse(savedUser);
    return !!user?.permissions;
  });

  const fetchPermissions = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setPermissionsLoaded(true);
      return;
    }

    try {
      const response = await adminApi.getStatus();
      
      // Backend returns permissions directly in response.data
      const permissions: UserPermissions = {
        can_view_products: response.data.can_view_products === 1 || response.data.can_view_products === true || false,
        can_view_tasks: response.data.can_view_tasks === 1 || response.data.can_view_tasks === true || false,
        can_view_emd: response.data.can_view_emd === 1 || response.data.can_view_emd === true || false,
        can_view_insurance: response.data.can_view_insurance === 1 || response.data.can_view_insurance === true || false,
        can_view_sepl: response.data.can_view_sepl === 1 || response.data.can_view_sepl === true || false,
        can_create_sepl: response.data.can_create_sepl === 1 || response.data.can_create_sepl === true || false,
        can_delete_sepl: response.data.can_delete_sepl === 1 || response.data.can_delete_sepl === true || false,
        can_view_billing_portal: response.data.can_view_billing_portal === 1 || response.data.can_view_billing_portal === true || false,
        can_create_billing_portal: response.data.can_create_billing_portal === 1 || response.data.can_create_billing_portal === true || false,
        can_delete_billing_portal: response.data.can_delete_billing_portal === 1 || response.data.can_delete_billing_portal === true || false,
        can_view_hr_recruitment: response.data.can_view_hr_recruitment === 1 || response.data.can_view_hr_recruitment === true || false,
        can_create_hr_recruitment: response.data.can_create_hr_recruitment === 1 || response.data.can_create_hr_recruitment === true || false,
        can_delete_hr_recruitment: response.data.can_delete_hr_recruitment === 1 || response.data.can_delete_hr_recruitment === true || false,
        can_view_letters: response.data.can_view_letters === 1 || response.data.can_view_letters === true || false,
        can_create_letters: response.data.can_create_letters === 1 || response.data.can_create_letters === true || false,
        can_delete_letters: response.data.can_delete_letters === 1 || response.data.can_delete_letters === true || false,
        is_authorized_signatory: response.data.is_authorized_signatory === 1 || response.data.is_authorized_signatory === true || false,
        can_view_tasktracker: response.data.can_view_tasktracker === 1 || response.data.can_view_tasktracker === true || false,
        can_create_tasktracker: response.data.can_create_tasktracker === 1 || response.data.can_create_tasktracker === true || false,
        can_delete_tasktracker: response.data.can_delete_tasktracker === 1 || response.data.can_delete_tasktracker === true || false,
        is_admin: response.data.is_admin === 1 || response.data.is_admin === true || false,
      };
      
      setUser(prev => {
        if (prev) {
          const updatedUser = { ...prev, permissions };
          return updatedUser;
        }
        return null;
      });
      
      // Update localStorage with permissions
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const userData = JSON.parse(savedUser);
        const updatedUserData = { ...userData, permissions };
        localStorage.setItem('user', JSON.stringify(updatedUserData));
      }
      
      setPermissionsLoaded(true);
    } catch (error) {
      setPermissionsLoaded(true); // Mark as loaded even on error to prevent infinite loading
    }
  }, []);

  // Fetch permissions on mount AND whenever user changes
  useEffect(() => {
    if (user) {
      fetchPermissions();
    }
  }, [user?.id]); // Only depend on user.id to avoid infinite loops

  const login = useCallback((newUser: User, token: string) => {
    setUser(newUser);
    localStorage.setItem('user', JSON.stringify(newUser));
    localStorage.setItem('token', token);
    // Fetch permissions after login
    setTimeout(() => {
      fetchPermissions();
    }, 100);
  }, [fetchPermissions]);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    permissionsLoaded,
    login,
    logout,
    setUser,
    setIsLoading,
    fetchPermissions,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
