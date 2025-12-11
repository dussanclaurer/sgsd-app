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
    <main className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-green-50 flex items-center justify-center p-6 relative overflow-hidden">
      {/* iOS-style Gradient Mesh Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-200/40 via-transparent to-transparent"></div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-green-200/30 via-transparent to-transparent"></div>
      
      {/* Subtle Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b98120_1px,transparent_1px),linear-gradient(to_bottom,#10b98120_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,transparent_30%,black)]"></div>

      {/* Main Container with iOS-style Animation */}
      <div className="relative w-full max-w-[420px] animate-in fade-in slide-in-from-bottom-4 duration-700">
        {/* Frosted Glass Card - iOS Style */}
        <Card className="bg-white/60 backdrop-blur-2xl border-white/40 shadow-[0_8px_32px_0_rgba(16,185,129,0.12)] rounded-[28px] overflow-hidden">
          <CardHeader className="text-center pb-6 pt-10 px-8">
            {/* Logo Container with iOS-style Depth */}
            <div className="flex justify-center mb-8">
              <div className="relative">
                {/* Glow effect behind icon */}
                <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-emerald-600 rounded-[24px] blur-xl opacity-40 scale-110"></div>
                {/* Icon container */}
                <div className="relative bg-gradient-to-br from-green-600 to-emerald-700 p-5 rounded-[24px] shadow-[0_4px_20px_rgba(16,185,129,0.3)]">
                  <Scale className="h-9 w-9 text-white drop-shadow-sm" strokeWidth={1.5} />
                </div>
              </div>
            </div>

            {/* Title with iOS Typography */}
            <div className="space-y-3">
              <CardTitle className="text-[26px] font-bold text-green-900 tracking-tight leading-tight">
                Control y Fiscalización
              </CardTitle>
              <CardTitle className="text-[17px] font-semibold text-green-700/90 tracking-normal">
                Iniciar Sesión
              </CardTitle>
            </div>

            <CardDescription className="text-green-600/70 text-[15px] mt-4 font-normal leading-relaxed">
              Sistema Departamental de Fiscalización
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 px-8 pb-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Username Field - iOS Style */}
              <div className="space-y-2">
                <Label htmlFor="username" className="text-green-900 text-[13px] font-semibold tracking-wide uppercase opacity-70 pl-1">
                  Usuario
                </Label>
                <div className="relative">
                  <Input
                    id="username"
                    type="text"
                    value={nombre_usuario}
                    onChange={(e) => setNombreUsuario(e.target.value)}
                    required
                    disabled={isLoading}
                    className="bg-white/70 backdrop-blur-sm border-green-300/30 text-green-900 text-[17px] placeholder:text-green-400/60 h-[52px] px-5 rounded-[14px] focus:ring-0 focus:border-green-500/60 focus:bg-white/90 transition-all duration-300 disabled:opacity-50 border shadow-sm focus:shadow-md hover:border-green-400/50"
                    placeholder="Nombre de usuario"
                  />
                </div>
              </div>

              {/* Password Field - iOS Style */}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-green-900 text-[13px] font-semibold tracking-wide uppercase opacity-70 pl-1">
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
                    className="bg-white/70 backdrop-blur-sm border-green-300/30 text-green-900 text-[17px] placeholder:text-green-400/60 h-[52px] px-5 pr-14 rounded-[14px] focus:ring-0 focus:border-green-500/60 focus:bg-white/90 transition-all duration-300 disabled:opacity-50 border shadow-sm focus:shadow-md hover:border-green-400/50"
                    placeholder="Contraseña"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-green-500/70 hover:text-green-700 active:scale-95 transition-all disabled:opacity-50 p-1 rounded-lg hover:bg-green-100/50"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" strokeWidth={1.8} />
                    ) : (
                      <Eye className="h-5 w-5" strokeWidth={1.8} />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button - iOS Style with Premium Feel */}
              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[54px] bg-gradient-to-b from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white font-semibold text-[17px] rounded-[14px] shadow-[0_4px_16px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_24px_rgba(16,185,129,0.4)] transition-all duration-300 transform active:scale-[0.98] disabled:scale-100 disabled:opacity-60 disabled:cursor-not-allowed border-0"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-2.5">
                      <div className="w-[18px] h-[18px] border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span className="tracking-wide">Iniciando sesión...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2.5">
                      <LogIn className="h-5 w-5" strokeWidth={2} />
                      <span className="tracking-wide">Ingresar</span>
                    </div>
                  )}
                </Button>
              </div>
            </form>

            {/* Additional Info - iOS Style */}
            <div className="text-center pt-6 mt-2">
              <p className="text-green-700/60 text-[14px] leading-relaxed">
                ¿Problemas para acceder?{' '}
                <a
                  href="https://wa.me/59175175055"
                  className="text-green-600 hover:text-green-800 transition-colors font-medium inline-block hover:underline decoration-green-600/30 underline-offset-2"
                >
                  Contactar soporte
                </a>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer - iOS Style with Better Spacing */}
        <div className="text-center mt-10 space-y-1.5 px-4">
          <p className="text-green-700/50 text-[13px] font-medium tracking-wide">
            © {new Date().getFullYear()} SISDEF · Todos los derechos reservados
          </p>
          <p className="text-green-600/40 text-[12px] tracking-wide flex items-center justify-center gap-2">
            <span className="inline-block w-1.5 h-1.5 bg-green-500/50 rounded-full"></span>
            <span>Sistema seguro</span>
            <span className="inline-block w-1 h-1 bg-green-500/30 rounded-full"></span>
            <span>v2.1.0</span>
          </p>
        </div>
      </div>

      {/* Floating Elements - More Subtle iOS Style */}
      <div className="absolute top-[20%] left-[15%] w-3 h-3 bg-green-400/30 rounded-full blur-[1px] animate-pulse"></div>
      <div className="absolute bottom-[30%] right-[20%] w-4 h-4 bg-emerald-400/20 rounded-full blur-[1px] animate-pulse [animation-delay:1000ms]"></div>
      <div className="absolute top-[35%] right-[25%] w-2.5 h-2.5 bg-green-300/40 rounded-full blur-[1px] animate-pulse [animation-delay:500ms]"></div>

      {/* Decorative Elements - More Subtle */}
      <div className="absolute bottom-16 left-12 opacity-[0.04] pointer-events-none">
        <Scale className="h-24 w-24 text-green-600" strokeWidth={1} />
      </div>
      <div className="absolute top-16 right-12 opacity-[0.04] pointer-events-none">
        <Shield className="h-20 w-20 text-green-600" strokeWidth={1} />
      </div>
    </main>
  );
}