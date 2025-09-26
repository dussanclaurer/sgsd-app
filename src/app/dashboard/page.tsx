// app/dashboard/page.tsx
"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";

import TecnicoDashboard from "@/components/dashboards/TecnicoDashboard";
import EncargadoDashboard from "@/components/dashboards/EncargadoDashboard";

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  

  console.log("Usuario desde AuthContext:", user);

  if (isLoading) {
    return <div className="flex justify-center items-center h-screen"><p>Verificando rol...</p></div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/images/consejo.png"
              alt="Consejo de la Magistratura del Beni"
              className="h-12 w-auto dark:invert"
            />
          </div>
          <div className="flex items-center gap-4">
            {user && (
                <div className="text-right">
                    <p className="font-semibold text-sm">{user.nombre}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                        {user.rol.replace('_', ' ')}
                    </p>
                </div>
            )}
            <Button variant="outline" onClick={logout}>Cerrar Sesión</Button>
        </div>
        </div>
      </header>

      <main className="container p-4 md:p-6">
        {user?.rol === 'tecnico_control' && <TecnicoDashboard />}
        {user?.rol === 'encargado_fiscalizacion' && <EncargadoDashboard />}
      </main>
    </div>
  );
}