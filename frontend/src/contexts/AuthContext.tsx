import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getToken, setToken, removeToken, getRole, setRole } from '@/lib/api';

interface AuthContextType {
  isAuthenticated: boolean;
  userRole: string | null;
  login: (token: string, role: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(!!getToken());
  const [userRole, setUserRole] = useState<string | null>(getRole());

  useEffect(() => {
    const token = getToken();
    const role = getRole();
    setIsAuthenticated(!!token);
    setUserRole(role);
  }, []);

  const login = (token: string, role: string) => {
    setToken(token);
    setRole(role);
    setIsAuthenticated(true);
    setUserRole(role);
  };

  const logout = () => {
    removeToken();
    setIsAuthenticated(false);
    setUserRole(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, userRole, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
