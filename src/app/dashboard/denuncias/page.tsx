// app/dashboard/denuncias/page.tsx

"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input'; 

interface Denuncia {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  fecha_creacion: string;
}

export default function HistorialDenunciasPage() {
  const [denuncias, setDenuncias] = useState<Denuncia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchAllDenuncias = async () => {
      try {

        const response = await fetch('/api/denuncias', {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
          throw new Error('Error al cargar las denuncias');
        }

        const data = await response.json();
        setDenuncias(data);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllDenuncias();
  }, [router]);
  
  const getStatusVariant = (status: string) => {
    switch (status) {
        case 'admitida': return 'default';
        case 'rechazada': return 'destructive';
        case 'en_observacion':
        default: return 'secondary';
    }
  };

  if (isLoading) return <div className="flex justify-center items-center h-screen"><p>Cargando denuncias...</p></div>;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center px-4 md:px-6">
            <Button variant="outline" asChild>
                <Link href="/dashboard">← Volver al Dashboard</Link>
            </Button>
        </div>
      </header>

      <main className="container p-4 md:p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Historial de Denuncias</CardTitle>
            <CardDescription>Consulta, busca y filtra todos los casos registrados en el sistema.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              {/* Dejamos preparado el campo para un futuro buscador */}
              <Input placeholder="Buscar por código, denunciante, etc..." />
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Código</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Tipo de Falta</TableHead>
                  <TableHead className="text-right">Fecha de Creación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {denuncias.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">
                      <Link href={`/dashboard/denuncia/${d.id}`} className="text-primary hover:underline">
                        {d.codigo_denuncia}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(d.estado) as any}>
                        {d.estado.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize">{d.falta}</TableCell>
                    <TableCell className="text-right">{new Date(d.fecha_creacion).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {/* Aquí, en el futuro, podríamos añadir controles de paginación */}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}