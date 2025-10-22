// app/login/page.tsx

"use client";

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Eye, EyeOff, Shield, LogIn, Scale } from 'lucide-react';
import { jwtDecode } from 'jwt-decode';

interface AuthUser {
  rol: string;
}

export default function LoginPage() {
  const [nombre_usuario, setNombreUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { login } = useAuth();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre_usuario, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Algo salió mal');
      }

      login(data.token);

      toast.success('¡Bienvenido! Sesión iniciada correctamente.');

      const decodedUser: AuthUser = jwtDecode(data.token);
      if (decodedUser.rol.toLowerCase() === 'administrador') {
        router.push('/admin/usuarios');
      } else {
        router.push('/dashboard');
      }
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
        toast.error(error.message);
      } else {
        setError("Ocurrió un error inesperado.");
        toast.error("Ocurrió un error inesperado.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-grid-green-200/30 bg-[size:20px_20px] [mask-image:radial-gradient(ellipse_at_center,transparent_20%,white)]"></div>

      {/* Main Container */}
      <div className="relative w-full max-w-md">
        {/* Institutional Card */}
        <Card className="bg-white/80 backdrop-blur-xl border-green-200/50 shadow-2xl shadow-green-200/30">
          <CardHeader className="text-center pb-8">
            {/* Logo Container */}
            <div className="flex justify-center mb-6">
              <div className="bg-gradient-to-br from-green-600 to-emerald-700 p-4 rounded-2xl shadow-lg">
                <Scale className="h-8 w-8 text-white" />
              </div>
            </div>

            <div className="space-y-2">
              <CardTitle className="text-2xl font-bold text-green-900">
                CONTROL Y FISCALIZACIÓN
              </CardTitle>
              <CardTitle className="text-xl font-semibold bg-gradient-to-r from-green-700 to-emerald-800 bg-clip-text text-transparent">
                Iniciar Sesión
              </CardTitle>
            </div>

            <CardDescription className="text-green-700/80 text-base mt-3">
              Sistema Departamental de Fiscalización
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Username Field */}
              <div className="space-y-3">
                <Label htmlFor="username" className="text-green-900 text-sm font-medium">
                  Nombre de Usuario
                </Label>
                <div className="relative">
                  <Input
                    id="username"
                    type="text"
                    value={nombre_usuario}
                    onChange={(e) => setNombreUsuario(e.target.value)}
                    required
                    disabled={isLoading}
                    className="bg-white border-green-300 text-green-900 placeholder:text-green-400 h-12 pl-4 pr-4 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 disabled:opacity-50 border-2"
                    placeholder="Ingresa tu nombre de usuario"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-3">
                <Label htmlFor="password" className="text-green-900 text-sm font-medium">
                  Contraseña
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="bg-white border-green-300 text-green-900 placeholder:text-green-400 h-12 pl-4 pr-12 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 disabled:opacity-50 border-2"
                    placeholder="Ingresa tu contraseña"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-500 hover:text-green-700 transition-colors disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white font-semibold rounded-xl shadow-lg shadow-green-200 transition-all duration-200 transform hover:scale-[1.02] disabled:scale-100 disabled:opacity-50 text-base"
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Iniciando sesión...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <LogIn className="h-5 w-5" />
                    <span>Ingresar al Sistema</span>
                  </div>
                )}
              </Button>
            </form>

            {/* Additional Info */}
            <div className="text-center pt-4 border-t border-green-200/50">
              <p className="text-green-700/70 text-sm">
                ¿Problemas para acceder?{' '}
                <a
                  href="https://wa.me/59175175055"  // Reemplaza esto con tu número
                  className="text-green-600 hover:text-green-800 transition-colors font-medium"
                >
                  Contactar al administrador
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-green-700/60 text-sm font-medium">
            © {new Date().getFullYear()} SISDEF. Todos los derechos reservados.
          </p>
          <p className="text-green-600/50 text-xs mt-1">
            Sistema seguro • v2.1.0
          </p>
        </div>
      </div>

      {/* Floating Elements */}
      <div className="absolute top-1/4 left-1/4 w-4 h-4 bg-green-400 rounded-full opacity-40 animate-pulse"></div>
      <div className="absolute bottom-1/3 right-1/4 w-6 h-6 bg-emerald-400 rounded-full opacity-30 animate-pulse delay-1000"></div>
      <div className="absolute top-1/3 right-1/3 w-3 h-3 bg-green-300 rounded-full opacity-50 animate-pulse delay-500"></div>

      {/* Decorative Elements */}
      <div className="absolute bottom-10 left-10 opacity-10">
        <Scale className="h-20 w-20 text-green-600" />
      </div>
      <div className="absolute top-10 right-10 opacity-10">
        <Shield className="h-16 w-16 text-green-600" />
      </div>
    </main>
  );
}