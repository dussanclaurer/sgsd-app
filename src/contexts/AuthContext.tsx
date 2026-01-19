// src/contexts/AuthContext.tsx

"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation'; 

interface AuthUser {
  id: string;
  nombre: string;
  nombre_usuario?: string;
  rol: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (nombre_usuario: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null, 
  isLoading: true, 
  login: async () => {}, 
  logout: async () => {}, 
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // ✅ CSRF PROTECTION: Verificar sesión al montar (cookie httpOnly se envía automáticamente)
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      // ✅ CSRF PROTECTION: Cookie httpOnly se envía automáticamente, sin acceso desde JS
      const response = await fetch('/api/auth/me', {
        credentials: 'include', // ← CRÍTICO: enviar httpOnly cookies
      });

      if (response.ok) {
        const data = await response.json();
        setUser({
          id: data.user.id,
          nombre: data.user.nombre,
          rol: data.user.rol,
        });
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Error verificando autenticación:', error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (nombre_usuario: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre_usuario, password }),
        credentials: 'include', // ← CRÍTICO: recibir httpOnly cookies
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Login falló');
      }

      const data = await response.json();
      
      // ✅ CSRF PROTECTION: NO guardamos token en localStorage (está en httpOnly cookie)
      const userFromResponse = data.user;
      setUser({
        id: userFromResponse.id,
        nombre: userFromResponse.nombre,
        nombre_usuario: userFromResponse.nombre_usuario,
        rol: userFromResponse.rol,
      });

      // Redirigir según rol
      if (userFromResponse.rol === 'administrador') {
        router.push('/admin/usuarios');
      } else {
        router.push('/dashboard');
      }
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      // ✅ CSRF PROTECTION: Llamar endpoint para eliminar httpOnly cookie
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include', // ← CRÍTICO: enviar cookie para eliminarla
      });

      setUser(null);
      router.push('/login');
    } catch (error) {
      console.error('Error en logout:', error);
      // Incluso si falla, limpiar estado local
      setUser(null);
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);