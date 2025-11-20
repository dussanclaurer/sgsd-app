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
  const { user, isLoading, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  console.log("Usuario desde AuthContext:", user);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-green-700 font-medium text-lg">
            Verificando credenciales...
          </p>
          <p className="text-green-600/70 text-sm">
            Cargando tu panel de control
          </p>
        </div>
      </div>
    );
  }

  const getRoleBadgeColor = (rol: string) => {
    switch (rol) {
      case "tecnico_control":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "encargado_fiscalizacion":
        return "bg-amber-100 text-amber-800 border-amber-200";
      default:
        return "bg-green-100 text-green-800 border-green-200";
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
      {/* Header/Navbar */}
      <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur-xl shadow-sm border-green-200">
        <div className="container flex h-20 items-center justify-between px-4 md:px-6">
          {/* Logo and Brand */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-grey-900 to-green-900 p-2 rounded-xl shadow-lg">
                <Image
                  src="/images/logo.png"
                  alt="Logo SISDEF"
                  width={32}
                  height={32}
                />
              </div>
              <div className="hidden md:block">
                <h1 className="font-bold text-lg bg-gradient-to-r from-green-800 to-emerald-900 bg-clip-text text-transparent">
                  SISDEF
                </h1>
                <p className="text-xs text-green-600/80 font-medium">
                  Sistema Departamental de Fiscalizacion
                </p>
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {/* User Info */}
            {user && (
              <div className="flex items-center gap-4 pl-4 border-l border-green-200">
                <div className="text-right">
                  <p className="font-semibold text-green-900 text-sm">
                    {user.nombre}
                  </p>
                  <div className="flex items-center gap-1 mt-1">
                    {getRoleIcon(user.rol)}
                    <span
                      className={`text-xs px-2 py-1 rounded-full border ${getRoleBadgeColor(
                        user.rol
                      )} font-medium capitalize`}
                    >
                      {user.rol.replace("_", " ")}
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                  {user.nombre.charAt(0).toUpperCase()}
                </div>
              </div>
            )}

            {/* Logout Button */}
            <Button
              variant="outline"
              onClick={logout}
              className="border-green-300 text-green-700 hover:bg-green-50 hover:text-green-900 hover:border-green-400 transition-all"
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
              className="text-green-700"
            >
              <Menu className="h-6 w-6" />
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-green-200 bg-white/95 backdrop-blur-xl">
            <div className="container px-4 py-4 space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-green-500" />
                <input
                  type="text"
                  placeholder="Buscar denuncias..."
                  className="pl-10 pr-4 py-2 border border-green-300 rounded-lg bg-white focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all w-full"
                />
              </div>

              {/* User Info */}
              {user && (
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                    {user.nombre.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-green-900">
                      {user.nombre}
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      {getRoleIcon(user.rol)}
                      <span
                        className={`text-xs px-2 py-1 rounded-full border ${getRoleBadgeColor(
                          user.rol
                        )} font-medium capitalize`}
                      >
                        {user.rol.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Mobile Actions */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 border-green-300 text-green-700"
                >
                  <Bell className="h-4 w-4 mr-2" />
                  Notificaciones
                </Button>
                <Button
                  variant="outline"
                  onClick={logout}
                  className="flex-1 border-green-300 text-green-700"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Salir
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="container p-4 md:p-6">
        {/* Welcome Banner */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-green-600 to-emerald-800 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold mb-2">
                  ¡Bienvenido de vuelta, {user?.nombre.split(" ")[0]}!
                </h1>
                <p className="text-green-100 text-lg">
                  {user?.rol === "tecnico_control"
                    ? "Gestiona y da seguimiento a las denuncias asignadas."
                    : "Revisa y aprueba los procesos de fiscalización pendientes."}
                </p>
              </div>
              <div className="hidden md:block opacity-20">
                <Image
                  src="/images/logo-blanco.png" // Ruta desde la carpeta 'public'
                  alt="Logo SISDEF"
                  width={96} // Corresponde a tu clase w-8 (24 * 4px = 32px)
                  height={96} // Corresponde a tu clase h-8
                  // No necesitas 'className' aquí si 'width' y 'height' ya están definidos
                />
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        {user?.rol === "tecnico_control" && <TecnicoDashboard />}
        {user?.rol === "encargado_fiscalizacion" && <EncargadoDashboard />}
      </main>

      {/* Footer */}
      <footer className="border-t border-green-200 bg-white/80 mt-12">
        <div className="container px-4 md:px-6 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-lg">
                <Shield className="h-5 w-5 text-green-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-green-900">
                  Consejo de la Magistratura
                </p>
                <p className="text-xs text-green-600/80">
                  Sistema seguro • v2.1.0
                </p>
              </div>
            </div>
            <div className="text-center md:text-right">
              <p className="text-xs text-green-600/70">
                © {new Date().getFullYear()} Todos los derechos reservados.
              </p>
              <p className="text-xs text-green-600/50 mt-1">
                Departamento del Beni - Bolivia
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
