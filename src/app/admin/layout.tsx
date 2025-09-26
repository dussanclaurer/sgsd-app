// app/admin/layout.tsx

"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user?.rol !== 'administrador') {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  if (isLoading || user?.rol !== 'administrador') {
    return <div className="flex h-screen items-center justify-center">Verificando permisos...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <h1 className="text-xl font-bold">Panel de Administrador</h1>
          <div className="flex items-center gap-4">
            {user && (
              <div className="text-right">
                <p className="font-semibold text-sm">{user.nombre}</p>
                <p className="text-xs text-muted-foreground capitalize">
                  {user.rol.replace('_', ' ')}
                </p>
              </div>
            )}
            <Button variant="destructive" onClick={logout}>Cerrar Sesión</Button>
          </div>
        </div>
      </header>
      <main className="container p-4 md:p-6">
        {children}
      </main>
    </div>
  );
}
