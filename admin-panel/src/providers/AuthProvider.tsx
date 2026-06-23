import { createContext, useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { api } from '../lib/api';
import {
  clearStoredRefreshToken,
  clearStoredToken,
  clearStoredUser,
  setStoredLastEmail,
  getStoredToken,
  getStoredUser,
  setStoredRefreshToken,
  setStoredToken,
  setStoredUser
} from '../lib/storage';
import type { AuthUser } from '../types';

type LoginInput = {
  email: string;
  password: string;
};

type AuthContextValue = {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(getStoredUser());

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      async login(input) {
        const response = await api.post('/auth/login', input);
        setStoredLastEmail(input.email.trim());
        setStoredToken(response.data.accessToken);
        setStoredRefreshToken(response.data.refreshToken);
        setStoredUser(response.data.user);
        setToken(response.data.accessToken);
        setUser(response.data.user);
        navigate('/dashboard');
      },
      logout() {
        clearStoredToken();
        clearStoredRefreshToken();
        clearStoredUser();
        setToken(null);
        setUser(null);
        navigate('/login');
      }
    }),
    [navigate, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
