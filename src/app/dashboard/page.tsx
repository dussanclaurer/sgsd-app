"use client";

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link'; 

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from '@/components/ui/badge'; 


interface Denuncia {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  fecha_creacion: string;
}

export default function DashboardPage() {
  const [denuncias, setDenuncias] = useState<Denuncia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchDenuncias = async () => {
      const token = localStorage.getItem('authToken');

      if (!token) {
        router.push('/login');
        return;
      }

      try {
        const response = await fetch('/api/denuncias', {
          headers: {
            'Authorization': `Bearer ${token}`, 
          },
        });

        if (!response.ok) {
          throw new Error('No se pudo cargar la información.');
        }

        const data = await response.json();
        setDenuncias(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDenuncias();
  }, [router]);

  const handleCreateDenuncia = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = localStorage.getItem('authToken');
    const formData = new FormData(event.currentTarget);
    
    const nuevaDenuncia = {
        denunciantes: [{ nombre: formData.get('denunciante') }],
        denunciados: [{ nombre: formData.get('denunciado') }],
        relato_hechos: formData.get('relato'),
        falta: formData.get('falta'),
    };

    try {
        const response = await fetch('/api/denuncias', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(nuevaDenuncia),
        });

        if (!response.ok) {
            throw new Error('Error al crear la denuncia');
        }

        const createdDenuncia = await response.json();
        setDenuncias([createdDenuncia, ...denuncias]);
        (event.target as HTMLFormElement).reset(); 

    } catch (error: any) {
        alert(error.message);
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'admitida':
        return 'default';
      case 'rechazada':
        return 'destructive';
      case 'observacion':
      default:
        return 'secondary';
    }
  };

  if (isLoading) return <div className="flex justify-center items-center h-screen"><p>Cargando...</p></div>;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <h1 className="text-xl font-bold">Panel de Fiscalización</h1>
          <Button variant="outline" onClick={() => {
              localStorage.removeItem('authToken');
              router.push('/login');
          }}>Cerrar Sesión</Button>
        </div>
      </header>

      <main className="container grid gap-8 p-4 md:p-6">
        {/* Formulario de Nueva Denuncia */}
        <Card>
          <CardHeader>
            <CardTitle>Registrar Nueva Denuncia</CardTitle>
            <CardDescription>Completa los siguientes campos para crear un nuevo caso.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateDenuncia} className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label>Denunciante(s)</label>
                <Input name="denunciante" placeholder="Nombre del denunciante" required />
              </div>
              <div className="space-y-2">
                <label>Denunciado(s)</label>
                <Input name="denunciado" placeholder="Nombre del denunciado" required />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label>Relato de los hechos</label>
                <Textarea name="relato" placeholder="Describe detalladamente los hechos..." required />
              </div>
              <div className="space-y-2">
                <label>Tipo de Falta</label>
                <Select name="falta" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona la gravedad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="leve">Leve</SelectItem>
                    <SelectItem value="grave">Grave</SelectItem>
                    <SelectItem value="gravisima">Gravísima</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2 flex justify-end">
                <Button type="submit">Crear Denuncia</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Historial de Denuncias */}
        <Card>
          <CardHeader>
            <CardTitle>Historial de Denuncias</CardTitle>
            <CardDescription>Lista de todos los casos registrados.</CardDescription>
          </CardHeader>
          <CardContent>
            {error && <p className="text-sm font-medium text-red-500">{error}</p>}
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
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
