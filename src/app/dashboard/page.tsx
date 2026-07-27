// app/dashboard/page.tsx

"use client";

import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import Image from "next/image";

import TecnicoDashboard from "@/components/dashboards/TecnicoDashboard";
import EncargadoDashboard from "@/components/dashboards/EncargadoDashboard";
import { LogOut, User, Shield, Menu, Bell, Search } from "lucide-react";
import { useState } from "react";

export default function DashboardPage() {
  // 1. Contexto de Autenticación y Estado Local
  const { user, isLoading, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  console.log("Usuario desde AuthContext:", user);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-green-50">
        <div className="text-center space-y-5 animate-in fade-in duration-500">
          <div className="relative w-16 h-16 mx-auto">
            {/* iOS-style spinner with gradient glow */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-green-600 to-emerald-700 opacity-20 blur-lg"></div>
            <div className="relative w-16 h-16 border-[3px] border-green-200/30 border-t-green-600 rounded-full animate-spin"></div>
          </div>
          <div className="space-y-2">
            <p className="text-green-800 font-semibold text-[17px] tracking-wide">
              Verificando credenciales...
            </p>
            <p className="text-green-600/60 text-[14px]">
              Cargando tu panel de control
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Utilidades de Interfaz (Estilos e íconos dinámicos según el rol)
  const getRoleBadgeColor = (rol: string) => {
    switch (rol) {
      case "tecnico_control":
        return "bg-blue-100/70 text-blue-800 border-blue-200/50";
      case "encargado_fiscalizacion":
        return "bg-amber-100/70 text-amber-800 border-amber-200/50";
      default:
        return "bg-green-100/70 text-green-800 border-green-200/50";
    }
  };

  const getRoleIcon = (rol: string) => {
    switch (rol) {
      case "tecnico_control":
        return <User className="h-4 w-4" />;
      case "encargado_fiscalizacion":
        return <Shield className="h-4 w-4" />;
      default:
        return <User className="h-4 w-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100">
      {/* 3. Barra Superior (Header) - Contiene Logo, Perfil del Usuario y Cerrar Sesión */}
      <header className="sticky top-0 z-50 border-b bg-white/70 backdrop-blur-2xl shadow-[0_1px_3px_rgba(16,185,129,0.08)] border-white/40">
        <div className="container flex h-[72px] items-center justify-between px-5 md:px-8">
          {/* Logo and Brand - Estilo iOS */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-green-600 to-emerald-700 rounded-[16px] blur-md opacity-30"></div>
                <div className="relative bg-gradient-to-br from-grey-900 to-green-900 p-2.5 rounded-[16px] shadow-sm">
                  <Image
                    src="/images/logo.png"
                    alt="Logo SISDEF"
                    width={32}
                    height={32}
                  />
                </div>
              </div>
              <div className="hidden md:block">
                <h1 className="font-bold text-[18px] text-green-900 tracking-tight leading-tight">
                  SISDEF
                </h1>
                <p className="text-[12px] text-green-600/70 font-medium tracking-wide">
                  Sistema Departamental de Fiscalización
                </p>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {/* Información de Usuario - Estilo iOS */}
            {user && (
              <div className="flex items-center gap-4 pl-5 border-l border-green-200/40">
                <div className="text-right">
                  <p className="font-semibold text-green-900 text-[14px] tracking-wide">
                    {user.nombre}
                  </p>
                  <div className="flex items-center justify-end gap-1.5 mt-1.5">
                    <div className="text-green-700/70">
                      {getRoleIcon(user.rol)}
                    </div>
                    <span
                      className={`text-[11px] px-2.5 py-1 rounded-[8px] border ${getRoleBadgeColor(
                        user.rol
                      )} font-semibold capitalize tracking-wide shadow-sm`}
                    >
                      {user.rol.replace("_", " ")}
                    </span>
                  </div>
                </div>
                <div className="w-11 h-11 bg-gradient-to-br from-green-500 to-emerald-600 rounded-[14px] flex items-center justify-center text-white font-bold text-[15px] shadow-md">
                  {user.nombre.charAt(0).toUpperCase()}
                </div>
              </div>
            )}

            {/* Logout Button - Estilo iOS */}
            <Button
              variant="outline"
              onClick={logout}
              className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 hover:text-green-900 hover:border-green-400/60 h-[40px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4"
            >
              <LogOut className="h-4 w-4 mr-2" strokeWidth={2} />
              <span className="tracking-wide">Cerrar Sesión</span>
            </Button>
          </div>

          {/* Menú Móvil Button */}
          <div className="flex md:hidden items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-green-700"
            >
              <Menu className="h-6 w-6" />
            </Button>
          </div>
        </div>

        {/* Menú Móvil - Estilo iOS */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-green-200/30 bg-white/80 backdrop-blur-2xl animate-in slide-in-from-top-2 duration-300">
            <div className="container px-5 py-5 space-y-4">
              {/* Barra de Búsqueda - Estilo iOS */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-green-500/60" strokeWidth={2} />
                <input
                  type="text"
                  placeholder="Buscar denuncias..."
                  className="pl-11 pr-4 py-3 border border-green-300/30 rounded-[12px] bg-white/70 backdrop-blur-sm text-[15px] placeholder:text-green-400/60 focus:ring-0 focus:border-green-500/60 focus:bg-white/90 transition-all w-full shadow-sm focus:shadow-md"
                />
              </div>

              {/* Información de Usuario - Mobile Estilo iOS */}
              {user && (
                <div className="flex items-center gap-3.5 p-4 bg-green-50/60 backdrop-blur-sm rounded-[16px]">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-600 rounded-[16px] flex items-center justify-center text-white font-bold text-[18px] shadow-md">
                    {user.nombre.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-green-900 text-[15px]">
                      {user.nombre}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <div className="text-green-700/70">
                        {getRoleIcon(user.rol)}
                      </div>
                      <span
                        className={`text-[11px] px-2.5 py-1 rounded-[8px] border ${getRoleBadgeColor(
                          user.rol
                        )} font-semibold capitalize tracking-wide shadow-sm`}
                      >
                        {user.rol.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Mobile Actions - Estilo iOS */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all text-[14px] font-semibold"
                >
                  <Bell className="h-4 w-4 mr-2" strokeWidth={2} />
                  <span className="tracking-wide">Notificaciones</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={logout}
                  className="flex-1 border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all text-[14px] font-semibold"
                >
                  <LogOut className="h-4 w-4 mr-2" strokeWidth={2} />
                  <span className="tracking-wide">Salir</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="container p-5 md:p-8">
        {/* Banner de Bienvenida - Estilo iOS with Glassmorphism */}
        <div className="mb-7 animate-in fade-in slide-in-from-top-3 duration-500">
          <div className="relative bg-gradient-to-br from-green-600 via-green-700 to-emerald-800 rounded-[24px] p-7 md:p-8 text-white shadow-[0_8px_32px_rgba(16,185,129,0.25)] overflow-hidden">
            {/* Glassmorphism overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-green-500/20 rounded-full blur-2xl"></div>
            
            <div className="relative flex items-center justify-between">
              <div className="flex-1">
                <h1 className="text-[28px] md:text-[34px] font-bold mb-3 tracking-tight leading-tight">
                  ¡Bienvenido, {user?.nombre.split(" ")[0]}!
                </h1>
                <p className="text-green-50/90 text-[15px] md:text-[16px] font-normal leading-relaxed max-w-2xl">
                  {user?.rol === "tecnico_control"
                    ? "Gestiona y da seguimiento a las denuncias asignadas."
                    : "Revisa y aprueba los procesos de fiscalización pendientes."}
                </p>
              </div>
              <div className="hidden md:block opacity-15">
                <Image
                  src="/images/logo-blanco.png" 
                  alt="Logo SISDEF"
                  width={100} 
                  height={100} 
                  className="drop-shadow-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Enrutamiento Condicional de Dashboards (Según el Rol del Usuario en Sesión) */}
        {user?.rol === "tecnico_control" && <TecnicoDashboard />}
        {user?.rol === "encargado_fiscalizacion" && <EncargadoDashboard />}
      </main>

      {/* Footer - Estilo iOS */}
      <footer className="border-t border-green-200/30 bg-white/60 backdrop-blur-xl mt-16">
        <div className="container px-5 md:px-8 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-5">
            <div className="flex items-center gap-4">
              <div className="bg-green-100/80 backdrop-blur-sm p-2.5 rounded-[12px] shadow-sm">
                <Shield className="h-5 w-5 text-green-700" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-green-900 tracking-wide">
                  Consejo de la Magistratura
                </p>
                <p className="text-[12px] text-green-600/70 mt-0.5 flex items-center gap-2">
                  <span className="inline-block w-1.5 h-1.5 bg-green-500/50 rounded-full"></span>
                  <span>Sistema seguro</span>
                  <span className="inline-block w-1 h-1 bg-green-500/30 rounded-full"></span>
                  <span>v2.1.0</span>
                </p>
              </div>
            </div>
            <div className="text-center md:text-right space-y-1">
              <p className="text-[12px] text-green-600/60 tracking-wide">
                © {new Date().getFullYear()} Todos los derechos reservados
              </p>
              <p className="text-[12px] text-green-600/50 font-medium">
                Departamento del Beni · Bolivia
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

