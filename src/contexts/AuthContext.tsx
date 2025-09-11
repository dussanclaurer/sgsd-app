// src/contexts/AuthContext.tsx

"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useRouter } from 'next/navigation'; 

interface AuthUser {
  userId: string;
  nombre: string;
  rol: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({user: null, isLoading: true, login: () => {}, logout: () => {}, });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        const decodedUser: AuthUser = jwtDecode(token);
        setUser(decodedUser);
      } catch (error) {
        console.error("Token inválido o expirado:", error);
        localStorage.removeItem('authToken');
      }
    }
    setIsLoading(false);
  }, []);

  // --- NUEVA LÓGICA DE LOGIN ---
  const login = (token: string) => {
    localStorage.setItem('authToken', token);
    const decodedUser: AuthUser = jwtDecode(token);
    setUser(decodedUser);
    router.push('/dashboard');
  };

  // --- NUEVA LÓGICA DE LOGOUT ---
  const logout = () => {
    localStorage.removeItem('authToken');
    setUser(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);