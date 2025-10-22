// components/dashboards/TecnicoDashboard.tsx

"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { PlusCircle, FileText, AlertCircle, CheckCircle, XCircle, Clock, TrendingUp, Users, Shield } from 'lucide-react';
import { toast } from 'sonner';

interface Denuncia {
    id: string;
    codigo_denuncia: string;
    estado: string;
    falta: string;
    fecha_creacion: string;
    fecha_creacion_personalizada?: string;
}

interface Stats {
    total: number;
    en_observacion: number;
    admitida: number;
    rechazada: number;
    informes_finales: number;
}

export default function TecnicoDashboard() {
    const [denunciasRecientes, setDenunciasRecientes] = useState<Denuncia[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        const fetchData = async () => {
            try {
                const [statsRes, denunciasRes] = await Promise.all([
                    fetch('/api/denuncias/stats', { headers: { 'Authorization': `Bearer ${token}` } }),
                    fetch('/api/denuncias?limit=5', { headers: { 'Authorization': `Bearer ${token}` } })
                ]);

                if (!statsRes.ok || !denunciasRes.ok) {
                    throw new Error("No se pudieron cargar los datos del dashboard.");
                }

                const statsData = await statsRes.json();
                const denunciasData = await denunciasRes.json();
                setStats(statsData);
                setDenunciasRecientes(denunciasData);
            } catch (error) {
                if (error instanceof Error) {
                    toast.error(error.message);
                } else {
                    toast.error("Error inesperado al cargar los datos.");
                }
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const getStatusVariant = (status: string) => {
        switch (status) {
            case 'admitida': return 'default';
            case 'rechazada': return 'destructive';
            case 'observacion': return 'secondary';
            default: return 'outline';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'admitida': return <CheckCircle className="h-4 w-4" />;
            case 'rechazada': return <XCircle className="h-4 w-4" />;
            case 'observacion': return <Clock className="h-4 w-4" />;
            default: return <AlertCircle className="h-4 w-4" />;
        }
    };

    const getCardIcon = (index: number) => {
        const icons = [
            <FileText className="h-6 w-6" />,
            <Clock className="h-6 w-6" />,
            <CheckCircle className="h-6 w-6" />,
            <Shield className="h-6 w-6" />,
            <XCircle className="h-6 w-6" />
        ];
        return icons[index] || <TrendingUp className="h-6 w-6" />;
    };

    const getCardColors = (index: number) => {
        const colors = [
            { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700' },
            { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700' },
            { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700' },
            { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700' },
            { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' }
        ];
        return colors[index] || { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700' };
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-64">
                <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-green-700 font-medium">Cargando datos del dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-2">
                    <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-green-700 to-emerald-800 bg-clip-text text-transparent">
                        Panel del Técnico
                    </h2>
                    <p className="text-green-700/80 text-lg">
                        Resumen general de denuncias y actividades
                    </p>
                </div>
                <Button asChild className="bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 shadow-lg">
                    <Link href="/dashboard/registrar">
                        <PlusCircle className="mr-2 h-5 w-5" />
                        Registrar Nueva Denuncia
                    </Link>
                </Button>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
                {[
                    { title: 'Denuncias Totales', value: stats?.total ?? 0 },
                    { title: 'En Observación', value: stats?.en_observacion ?? 0 },
                    { title: 'Admitidas', value: stats?.admitida ?? 0 },
                    { title: 'Informes Finales', value: stats?.informes_finales ?? 0 },
                    { title: 'Rechazadas', value: stats?.rechazada ?? 0 }
                ].map((stat, index) => {
                    const colors = getCardColors(index);
                    return (
                        <Card key={stat.title} className={`${colors.bg} ${colors.border} border-2 transition-all duration-200 hover:shadow-lg hover:scale-[1.02]`}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className={`text-sm font-medium ${colors.text}`}>
                                    {stat.title}
                                </CardTitle>
                                <div className={`p-2 rounded-full ${colors.bg}`}>
                                    {getCardIcon(index)}
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className={`text-3xl font-bold ${colors.text}`}>
                                    {stat.value}
                                </div>
                                <p className="text-xs text-green-600/70 mt-2">
                                    {index === 0 ? 'Total registradas' :
                                        index === 1 ? 'En revisión' :
                                            index === 2 ? 'Procesando' :
                                                index === 3 ? 'Completadas' : 'No procedentes'}
                                </p>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {/* Recent Denuncias Section */}
            <Card className="border-green-200 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-xl text-green-900">Denuncias Recientes</CardTitle>
                            <CardDescription className="text-green-700/80">
                                Últimas denuncias registradas en el sistema
                            </CardDescription>
                        </div>
                        <div className="p-2 bg-green-100 rounded-lg">
                            <Users className="h-6 w-6 text-green-700" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-green-50/50">
                            <TableRow>
                                <TableHead className="text-green-900 font-semibold">Código</TableHead>
                                <TableHead className="text-green-900 font-semibold">Estado</TableHead>
                                <TableHead className="text-green-900 font-semibold">Tipo de Falta</TableHead>
                                <TableHead className="text-green-900 font-semibold text-right">Fecha</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {denunciasRecientes.length > 0 ? (
                                denunciasRecientes.map((d) => (
                                    <TableRow key={d.id} className="hover:bg-green-50/30 transition-colors">
                                        <TableCell className="font-medium">
                                            <Link
                                                href={`/dashboard/denuncia/${d.id}`}
                                                className="text-green-700 hover:text-green-900 hover:underline font-semibold flex items-center space-x-2"
                                            >
                                                <FileText className="h-4 w-4" />
                                                <span>{d.codigo_denuncia}</span>
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={getStatusVariant(d.estado)}
                                                className="flex items-center space-x-1 w-fit"
                                            >
                                                {getStatusIcon(d.estado)}
                                                <span className="capitalize">{d.estado.replace('_', ' ')}</span>
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-green-700/80">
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
                                    <TableCell colSpan={4} className="text-center py-8 text-green-700/60">
                                        <FileText className="h-12 w-12 mx-auto mb-4 opacity-40" />
                                        <p className="text-lg font-medium">No hay denuncias registradas</p>
                                        <p className="text-sm">Comienza registrando tu primera denuncia</p>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>

                    {denunciasRecientes.length > 0 && (
                        <div className="flex justify-end p-4 border-t border-green-200">
                            <Button variant="outline" asChild className="border-green-300 text-green-700 hover:bg-green-50">
                                <Link href="/dashboard/denuncias" className="flex items-center space-x-2">
                                    <TrendingUp className="h-4 w-4" />
                                    <span>Ver Todas las Denuncias</span>
                                </Link>
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
            {/* 
            Quick Actions Section 
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card className="border-blue-200 bg-blue-50/50">
                    <CardHeader>
                        <CardTitle className="text-blue-900 flex items-center space-x-2">
                            <FileText className="h-5 w-5" />
                            <span>Documentación</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-blue-700/80 text-sm mb-4">
                            Accede a formatos y plantillas para el proceso de denuncias
                        </p>
                        <Button variant="outline" className="w-full border-blue-300 text-blue-700 hover:bg-blue-100">
                            Ver Formatos
                        </Button>
                    </CardContent>
                </Card>

                <Card className="border-amber-200 bg-amber-50/50">
                    <CardHeader>
                        <CardTitle className="text-amber-900 flex items-center space-x-2">
                            <Clock className="h-5 w-5" />
                            <span>Pendientes</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-amber-700/80 text-sm mb-4">
                            Revisa las denuncias que requieren tu atención inmediata
                        </p>
                        <Button variant="outline" className="w-full border-amber-300 text-amber-700 hover:bg-amber-100">
                            Ver Pendientes
                        </Button>
                    </CardContent>
                </Card>

                <Card className="border-green-200 bg-green-50/50">
                    <CardHeader>
                        <CardTitle className="text-green-900 flex items-center space-x-2">
                            <TrendingUp className="h-5 w-5" />
                            <span>Reportes</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-green-700/80 text-sm mb-4">
                            Genera reportes y estadísticas de tu gestión
                        </p>
                        <Button variant="outline" className="w-full border-green-300 text-green-700 hover:bg-green-100">
                            Generar Reporte
                        </Button>
                    </CardContent>
                </Card>
            </div>*/}
        </div>
    );
}