// app/admin/layout.tsx

"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { LogOut, Shield, Menu, Bell, Search, Settings, Users, Database } from 'lucide-react';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && user?.rol !== 'administrador') {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading || user?.rol !== 'administrador') {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-purple-700 font-medium text-lg">Verificando permisos de administrador...</p>
          <p className="text-purple-600/70 text-sm">Redirigiendo si es necesario</p>
        </div>
      </div>
    );
  }

  const getRoleBadgeColor = () => {
    return 'bg-purple-100 text-purple-800 border-purple-200';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-violet-50 to-indigo-100">
      {/* Header/Navbar */}
      <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur-xl shadow-sm border-purple-200">
        <div className="container flex h-20 items-center justify-between px-4 md:px-6">
          {/* Logo and Brand */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-purple-600 to-indigo-700 p-2 rounded-xl shadow-lg">
                <Settings className="h-8 w-8 text-white" />
              </div>
              <div className="hidden md:block">
                <h1 className="font-bold text-lg bg-gradient-to-r from-purple-800 to-indigo-900 bg-clip-text text-transparent">
                  PANEL DE ADMINISTRACIÓN
                </h1>
                <p className="text-xs text-purple-600/80 font-medium">Sistema de Gestión - Super Admin</p>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {/* User Info */}
            {user && (
              <div className="flex items-center gap-4 pl-4 border-l border-purple-200">
                <div className="text-right">
                  <p className="font-semibold text-purple-900 text-sm">{user.nombre}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Shield className="h-4 w-4 text-purple-600" />
                    <span className={`text-xs px-2 py-1 rounded-full border ${getRoleBadgeColor()} font-medium capitalize`}>
                      {user.rol.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                  {user.nombre.charAt(0).toUpperCase()}
                </div>
              </div>
            )}

            {/* Logout Button */}
            <Button 
              variant="outline" 
              onClick={logout}
              className="border-purple-300 text-purple-700 hover:bg-purple-50 hover:text-purple-900 hover:border-purple-400 transition-all"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Cerrar Sesión
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-purple-700"
            >
              <Menu className="h-6 w-6" />
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-purple-200 bg-white/95 backdrop-blur-xl">
            <div className="container px-4 py-4 space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-purple-500" />
                <input
                  type="text"
                  placeholder="Buscar en sistema..."
                  className="pl-10 pr-4 py-2 border border-purple-300 rounded-lg bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all w-full"
                />
              </div>

              {/* User Info */}
              {user && (
                <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                    {user.nombre.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-purple-900">{user.nombre}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Shield className="h-4 w-4 text-purple-600" />
                      <span className={`text-xs px-2 py-1 rounded-full border ${getRoleBadgeColor()} font-medium capitalize`}>
                        {user.rol.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions Mobile */}
              <div className="grid grid-cols-3 gap-2">
                <Button variant="outline" className="flex flex-col h-16 border-purple-300 text-purple-700">
                  <Database className="h-5 w-5 mb-1" />
                  <span className="text-xs">Base de Datos</span>
                </Button>
                <Button variant="outline" className="flex flex-col h-16 border-purple-300 text-purple-700">
                  <Users className="h-5 w-5 mb-1" />
                  <span className="text-xs">Usuarios</span>
                </Button>
                <Button variant="outline" className="flex flex-col h-16 border-purple-300 text-purple-700">
                  <Bell className="h-5 w-5 mb-1" />
                  <span className="text-xs">Alertas</span>
                </Button>
              </div>

              {/* Mobile Actions */}
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={logout}
                  className="flex-1 border-purple-300 text-purple-700"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Cerrar Sesión
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Welcome Banner */}
      <div className="container p-4 md:p-6">
        <div className="bg-gradient-to-r from-purple-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">
                Panel de Control Administrativo
              </h1>
              <p className="text-purple-100 text-lg">
                Bienvenido, {user?.nombre}. Gestiona todo el sistema desde aquí.
              </p>
              <div className="flex items-center gap-4 mt-4 text-purple-200 text-sm">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  <span>Acceso Total al Sistema</span>
                </div>
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  <span>Configuración Completa</span>
                </div>
              </div>
            </div>
            <div className="hidden md:block opacity-20">
              <Settings className="h-24 w-24" />
            </div>
          </div>
        </div>

        {/* Main Content */}
        <main>
          {children}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-purple-200 bg-white/80 mt-12">
        <div className="container px-4 md:px-6 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-2 rounded-lg">
                <Settings className="h-5 w-5 text-purple-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-purple-900">Panel de Administración</p>
                <p className="text-xs text-purple-600/80">Sistema seguro • Acceso restringido • v2.1.0</p>
              </div>
            </div>
            <div className="text-center md:text-right">
              <p className="text-xs text-purple-600/70">
                © {new Date().getFullYear()} Consejo de la Magistratura - Administración
              </p>
              <p className="text-xs text-purple-600/50 mt-1">
                Solo personal autorizado • Departamento del Beni
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}