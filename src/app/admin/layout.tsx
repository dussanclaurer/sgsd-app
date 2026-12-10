// app/admin/layout.tsx

"use client";

import { useAuth } from "@/contexts/AuthContext";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { LogOut, Shield, Menu, Bell, Search, Settings, Users, Database, Building2 } from 'lucide-react';

const SECCIONES = [
  { href: "/admin/usuarios", etiqueta: "Usuarios", Icono: Users },
  { href: "/admin/funcionarios", etiqueta: "Funcionarios", Icono: Building2 },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && user?.rol !== 'administrador') {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading || user?.rol !== 'administrador') {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-purple-100 via-violet-50 to-indigo-100">
        <div className="text-center space-y-5">
          <div className="relative w-14 h-14 mx-auto">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-700 opacity-20 blur-md"></div>
            <div className="relative w-14 h-14 border-[3px] border-purple-200/30 border-t-purple-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-purple-700 font-bold text-[16px] tracking-wide">Verificando permisos de administrador...</p>
          <p className="text-purple-600/60 text-[14px]">Redirigiendo si es necesario</p>
        </div>
      </div>
    );
  }

  const getRoleBadgeColor = () => {
    return 'bg-purple-100/80 text-purple-800 border-purple-300/40';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-violet-50 to-indigo-100">
      {/* Header - Estilo iOS */}
      <header className="sticky top-0 z-50 border-b bg-white/70 backdrop-blur-2xl shadow-[0_1px_3px_rgba(139,92,246,0.08)] border-white/40">
        <div className="container flex h-[72px] items-center justify-between px-5 md:px-8">
          {/* Logo and Brand */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-purple-600 to-indigo-700 p-2.5 rounded-[14px] shadow-md">
                <Settings className="h-7 w-7 text-white" strokeWidth={1.8} />
              </div>
              <div className="hidden md:block">
                <h1 className="font-bold text-[17px] text-purple-900 tracking-tight">
                  PANEL DE ADMINISTRACIÓN
                </h1>
                <p className="text-[12px] text-purple-600/70 font-medium mt-0.5">Sistema de Gestión - Super Admin</p>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {/* Información de Usuario */}
            {user && (
              <div className="flex items-center gap-4 pl-4 border-l border-purple-200/40">
                <div className="text-right">
                  <p className="font-bold text-purple-900 text-[14px]">{user.nombre}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Shield className="h-3.5 w-3.5 text-purple-600" strokeWidth={2} />
                    <span className={`text-[12px] px-2.5 py-1 rounded-[8px] border ${getRoleBadgeColor()} font-semibold capitalize shadow-sm`}>
                      {user.rol.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                <div className="w-11 h-11 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-[12px] flex items-center justify-center text-white font-bold text-[16px] shadow-sm">
                  {user.nombre.charAt(0).toUpperCase()}
                </div>
              </div>
            )}

            {/* Logout Button */}
            <Button 
              variant="outline" 
              onClick={logout}
              className="border-purple-300/40 bg-white/60 backdrop-blur-sm text-purple-700 hover:bg-purple-50/80 hover:border-purple-400/60 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4"
            >
              <LogOut className="h-4 w-4 mr-2" strokeWidth={2} />
              Cerrar Sesión
            </Button>
          </div>

          {/* Menú Móvil Button */}
          <div className="flex md:hidden items-center gap-2">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-purple-700 h-11 w-11"
            >
              <Menu className="h-6 w-6" strokeWidth={2} />
            </Button>
          </div>
        </div>

        {/* Menú Móvil - Estilo iOS */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-purple-200/30 bg-white/95 backdrop-blur-2xl">
            <div className="container px-4 py-5 space-y-4">
              {/* Barra de Búsqueda */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-purple-500" strokeWidth={2} />
                <input
                  type="text"
                  placeholder="Buscar en sistema..."
                  className="pl-10 pr-4 py-3 border border-purple-300/30 rounded-[12px] bg-white/70 backdrop-blur-sm focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500/60 transition-all w-full text-[15px] placeholder:text-purple-400/60"
                />
              </div>

              {/* Información de Usuario */}
              {user && (
                <div className="flex items-center gap-3.5 p-4 bg-purple-50/60 backdrop-blur-sm rounded-[14px] border border-purple-200/30">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-[12px] flex items-center justify-center text-white font-bold text-[17px] shadow-sm">
                    {user.nombre.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-purple-900 text-[15px]">{user.nombre}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Shield className="h-3.5 w-3.5 text-purple-600" strokeWidth={2} />
                      <span className={`text-[12px] px-2.5 py-1 rounded-[8px] border ${getRoleBadgeColor()} font-semibold capitalize shadow-sm`}>
                        {user.rol.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions Mobile */}
              <div className="grid grid-cols-3 gap-2.5">
                <Button variant="outline" className="flex flex-col h-18 border-purple-300/40 text-purple-700 rounded-[12px] bg-white/60 backdrop-blur-sm">
                  <Database className="h-5 w-5 mb-1.5" strokeWidth={2} />
                  <span className="text-[12px] font-semibold">Base de Datos</span>
                </Button>
                <Button variant="outline" className="flex flex-col h-18 border-purple-300/40 text-purple-700 rounded-[12px] bg-white/60 backdrop-blur-sm">
                  <Users className="h-5 w-5 mb-1.5" strokeWidth={2} />
                  <span className="text-[12px] font-semibold">Usuarios</span>
                </Button>
                <Button variant="outline" className="flex flex-col h-18 border-purple-300/40 text-purple-700 rounded-[12px] bg-white/60 backdrop-blur-sm">
                  <Bell className="h-5 w-5 mb-1.5" strokeWidth={2} />
                  <span className="text-[12px] font-semibold">Alertas</span>
                </Button>
              </div>

              {/* Mobile Actions */}
              <Button 
                variant="outline" 
                onClick={logout}
                className="w-full border-purple-300/40 text-purple-700 h-[48px] rounded-[12px]"
              >
                <LogOut className="h-4 w-4 mr-2" strokeWidth={2} />
                Cerrar Sesión
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Banner de Bienvenida - Estilo iOS */}
      <div className="container p-5 md:p-8">
        <div className="relative bg-gradient-to-br from-purple-600 via-violet-700 to-indigo-700 rounded-[24px] p-7 md:p-8 text-white shadow-[0_8px_32px_rgba(139,92,246,0.25)] mb-8 overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative flex items-center justify-between">
            <div className="flex-1">
              <h1 className="text-[26px] md:text-[32px] font-bold mb-2.5 tracking-tight">
                Panel de Control Administrativo
              </h1>
              <p className="text-purple-100 text-[16px] md:text-[17px] mb-4">
                Bienvenido, {user?.nombre}. Gestiona todo el sistema desde aquí.
              </p>
              <div className="flex flex-wrap items-center gap-4 text-purple-200 text-[14px]">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4" strokeWidth={2} />
                  <span className="font-medium">Acceso Total al Sistema</span>
                </div>
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4" strokeWidth={2} />
                  <span className="font-medium">Configuración Completa</span>
                </div>
              </div>
            </div>
            <div className="hidden md:block opacity-15">
              <Settings className="h-28 w-28" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        {/* Navegación entre secciones del panel */}
        <nav className="flex gap-2 mb-6" aria-label="Secciones de administración">
          {SECCIONES.map(({ href, etiqueta, Icono }) => {
            const activa = pathname?.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2 h-[44px] px-4 rounded-[12px] text-[14px] font-semibold border transition-all ${
                  activa
                    ? "bg-purple-700 text-white border-purple-700 shadow-sm"
                    : "bg-white/60 text-purple-700 border-purple-300/40 hover:bg-purple-50"
                }`}
              >
                <Icono className="h-4 w-4" strokeWidth={2} />
                {etiqueta}
              </Link>
            );
          })}
        </nav>

        {/* Main Content */}
        <main>
          {children}
        </main>
      </div>

      {/* Footer - Estilo iOS */}
      <footer className="border-t border-purple-200/30 bg-white/70 backdrop-blur-xl mt-12">
        <div className="container px-5 md:px-8 py-7">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3.5">
              <div className="bg-purple-100/80 backdrop-blur-sm p-2.5 rounded-[12px]">
                <Settings className="h-5 w-5 text-purple-700" strokeWidth={1.8} />
              </div>
              <div>
                <p className="text-[14px] font-bold text-purple-900">Panel de Administración</p>
                <p className="text-[12px] text-purple-600/70 mt-0.5">Sistema seguro • Acceso restringido • v2.1.0</p>
              </div>
            </div>
            <div className="text-center md:text-right">
              <p className="text-[12px] text-purple-600/60">
                © {new Date().getFullYear()} Consejo de la Magistratura - Administración
              </p>
              <p className="text-[11px] text-purple-600/40 mt-1">
                Solo personal autorizado • Departamento del Beni
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
