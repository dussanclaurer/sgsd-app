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
import {
  ArrowLeft,
  Search,
  FileText,
  Shield,
  Filter,
  Download,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { toast } from "sonner";

interface Denuncia {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  fecha_creacion: string;
  fecha_creacion_personalizada?: string;
}

export default function HistorialDenunciasPage() {
  const [denuncias, setDenuncias] = useState<Denuncia[]>([]);
  const [filteredDenuncias, setFilteredDenuncias] = useState<Denuncia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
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
        setFilteredDenuncias(data);
      } catch (error) {
        console.error(error);
        toast.error('Error al cargar las denuncias');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllDenuncias();
  }, [router]);

  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredDenuncias(denuncias);
    } else {
      const filtered = denuncias.filter(denuncia =>
        denuncia.codigo_denuncia.toLowerCase().includes(searchTerm.toLowerCase()) ||
        denuncia.falta.toLowerCase().includes(searchTerm.toLowerCase()) ||
        denuncia.estado.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredDenuncias(filtered);
    }
  }, [searchTerm, denuncias]);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'admitida': return 'default';
      case 'rechazada': return 'destructive';
      case 'en_observacion': return 'secondary';
      case 'observacion': return 'secondary';
      default: return 'outline';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'admitida': return <CheckCircle className="h-3 w-3" />;
      case 'rechazada': return <XCircle className="h-3 w-3" />;
      case 'en_observacion':
      case 'observacion': return <Clock className="h-3 w-3" />;
      default: return <AlertTriangle className="h-3 w-3" />;
    }
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    const token = localStorage.getItem('authToken');

    try {
      const response = await fetch('/api/denuncias', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Error al actualizar las denuncias');

      const data = await response.json();
      setDenuncias(data);
      setFilteredDenuncias(data);
      toast.success('Datos actualizados correctamente');
    } catch (error) {
      toast.error('Error al actualizar las denuncias');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-green-50/30 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-green-700 font-medium">Cargando denuncias...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-green-50/30 dark:bg-slate-950">
      {/* Header Mejorado */}
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <Button variant="outline" asChild className="border-green-300 text-green-700 hover:bg-green-50">
            <Link href="/dashboard" className="flex items-center space-x-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Volver al Dashboard</span>
            </Link>
          </Button>

          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={isLoading}
              className="border-green-300 text-green-700 hover:bg-green-50"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
          </div>
        </div>
      </header>

      <main className="container p-4 md:p-6">
        <Card className="border-green-200 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Shield className="h-6 w-6 text-green-700" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-green-700 to-emerald-800 bg-clip-text text-transparent">
                    Historial de Denuncias
                  </CardTitle>
                  <CardDescription className="text-green-700/80">
                    Consulta, busca y filtra todos los casos registrados en el sistema
                  </CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="border-green-300 text-green-700 px-3 py-1">
                Total: {filteredDenuncias.length} denuncias
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {/* Barra de Búsqueda Mejorada */}
            <div className="mb-6 relative">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-green-600 h-4 w-4" />
                <Input
                  placeholder="Buscar por código, tipo de falta o estado..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-green-200 focus:border-green-500 focus:ring-green-500"
                />
              </div>
              {searchTerm && (
                <p className="text-sm text-green-700/70 mt-2">
                  Mostrando {filteredDenuncias.length} de {denuncias.length} denuncias
                </p>
              )}
            </div>

            {/* Tabla Mejorada */}
            <div className="rounded-lg border border-green-200 overflow-hidden">
              <Table>
                <TableHeader className="bg-green-50/50">
                  <TableRow>
                    <TableHead className="text-green-900 font-semibold w-[200px]">
                      <div className="flex items-center space-x-2">
                        <FileText className="h-4 w-4" />
                        <span>Código</span>
                      </div>
                    </TableHead>
                    <TableHead className="text-green-900 font-semibold">Estado</TableHead>
                    <TableHead className="text-green-900 font-semibold">Tipo de Falta</TableHead>
                    <TableHead className="text-green-900 font-semibold text-right">Fecha de Creación</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDenuncias.length > 0 ? (
                    filteredDenuncias.map((d) => (
                      <TableRow key={d.id} className="hover:bg-green-50/30 transition-colors group">
                        <TableCell className="font-medium">
                          <Link
                            href={`/dashboard/denuncia/${d.id}`}
                            className="text-green-700 hover:text-green-900 hover:underline font-semibold flex items-center space-x-2 group-hover:text-green-900"
                          >
                            <FileText className="h-4 w-4" />
                            <span>{d.codigo_denuncia}</span>
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={getStatusVariant(d.estado)}
                            className="flex items-center space-x-1 w-fit capitalize text-xs"
                          >
                            {getStatusIcon(d.estado)}
                            <span>{d.estado.replace(/_/g, ' ')}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize text-green-700/80">
                          {d.falta}
                        </TableCell>
                        <TableCell className="text-right text-green-700/80">
                          {new Date(
                            d.fecha_creacion_personalizada || d.fecha_creacion
                          ).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-12">
                        <div className="flex flex-col items-center space-y-4 text-green-700/60">
                          <Search className="h-16 w-16 opacity-40" />
                          <div className="space-y-2">
                            <p className="text-lg font-medium">
                              {searchTerm ? 'No se encontraron denuncias' : 'No hay denuncias registradas'}
                            </p>
                            <p className="text-sm">
                              {searchTerm
                                ? `No hay resultados para "${searchTerm}"`
                                : 'No se han registrado denuncias en el sistema'
                              }
                            </p>
                          </div>
                          {searchTerm && (
                            <Button
                              variant="outline"
                              onClick={() => setSearchTerm('')}
                              className="border-green-300 text-green-700 hover:bg-green-50"
                            >
                              Limpiar búsqueda
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Información adicional */}
            {filteredDenuncias.length > 0 && (
              <div className="flex flex-col sm:flex-row justify-between items-center mt-6 pt-4 border-t border-green-200 text-sm text-green-700/70">
                <p>
                  Mostrando <span className="font-semibold">{filteredDenuncias.length}</span> denuncias
                  {searchTerm && ` para "${searchTerm}"`}
                </p>
                <div className="flex items-center space-x-4 mt-2 sm:mt-0">
                  <div className="flex items-center space-x-2">
                    <Badge variant="default" className="text-xs">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Admitida
                    </Badge>
                    <Badge variant="destructive" className="text-xs">
                      <XCircle className="h-3 w-3 mr-1" />
                      Rechazada
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      <Clock className="h-3 w-3 mr-1" />
                      En Observación
                    </Badge>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}