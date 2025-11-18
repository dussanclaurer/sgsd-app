// components/dashboards/EncargadoDashboard.tsx

"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
    Clock,
    FileCheck,
    Calendar,
    AlertTriangle,
    CheckCircle,
    XCircle,
    TrendingUp,
    Users,
    Shield,
    FileText,
    RefreshCw
} from 'lucide-react';

interface TareaPendiente {
    id: string;
    fecha_creacion: string;
    denuncia: {
        id: string;
        codigo_denuncia: string;
    }
}

interface Denuncia {
    id: string;
    codigo_denuncia: string;
    estado: string;
    falta: string;
    fecha_creacion: string;
}

export default function EncargadoDashboard() {
    const [denunciasRecientes, setDenunciasRecientes] = useState<Denuncia[]>([]);
    const [cronogramas, setCronogramas] = useState<TareaPendiente[]>([]);
    const [ampliaciones, setAmpliaciones] = useState<TareaPendiente[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        const fetchTareas = async () => {
            try {
                const [cronoRes, ampRes, denunciasRes] = await Promise.all([
                    fetch('/api/cronogramas/pendientes', { headers: { 'Authorization': `Bearer ${token}` } }),
                    fetch('/api/cronogramas/ampliaciones-pendientes', { headers: { 'Authorization': `Bearer ${token}` } }),
                    fetch('/api/denuncias?limit=5', { headers: { 'Authorization': `Bearer ${token}` } })
                ]);

                if (!cronoRes.ok || !ampRes.ok) {
                    throw new Error("Error al cargar las tareas pendientes.");
                }

                const cronoData = await cronoRes.json();
                const ampData = await ampRes.json();
                const denunciasData = await denunciasRes.json();

                setCronogramas(cronoData);
                setAmpliaciones(ampData);
                setDenunciasRecientes(denunciasData);

            } catch (error) {
                if (error instanceof Error) {
                    console.error(error.message);
                    toast.error(error.message);
                }
            }
            finally { setIsLoading(false); }
        };
        fetchTareas();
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
            default: return <AlertTriangle className="h-4 w-4" />;
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-64">
                <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-green-700 font-medium">Cargando panel del encargado...</p>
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
                        Panel del Encargado
                    </h2>
                    <p className="text-green-700/80 text-lg">
                        Gestión de revisiones y aprobaciones pendientes
                    </p>
                </div>
                <div className="flex items-center space-x-4">
                    <Button variant="outline" className="border-green-300 text-green-700 hover:bg-green-50">
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Actualizar
                    </Button>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid gap-6 md:grid-cols-3">
                <Card className="border-amber-200 bg-amber-50/50 border-2 transition-all duration-200 hover:shadow-lg hover:scale-[1.02]">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-amber-900 text-sm font-medium">
                            Cronogramas Pendientes
                        </CardTitle>
                        <div className="p-2 rounded-full bg-amber-100">
                            <FileCheck className="h-5 w-5 text-amber-700" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-amber-700">
                            {cronogramas.length}
                        </div>
                        <p className="text-xs text-amber-600/70 mt-2">
                            Esperando tu revisión y aprobación
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-blue-200 bg-blue-50/50 border-2 transition-all duration-200 hover:shadow-lg hover:scale-[1.02]">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-blue-900 text-sm font-medium">
                            Ampliaciones Pendientes
                        </CardTitle>
                        <div className="p-2 rounded-full bg-blue-100">
                            <Calendar className="h-5 w-5 text-blue-700" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-blue-700">
                            {ampliaciones.length}
                        </div>
                        <p className="text-xs text-blue-600/70 mt-2">
                            Solicitudes de plazo por revisar
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-green-200 bg-green-50/50 border-2 transition-all duration-200 hover:shadow-lg hover:scale-[1.02]">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-green-900 text-sm font-medium">
                            Denuncias Recientes
                        </CardTitle>
                        <div className="p-2 rounded-full bg-green-100">
                            <Shield className="h-5 w-5 text-green-700" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-green-700">
                            {denunciasRecientes.length}
                        </div>
                        <p className="text-xs text-green-600/70 mt-2">
                            Últimas registradas en el sistema
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Cronogramas Pendientes */}
            <Card className="border-amber-200 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-xl text-amber-900 flex items-center space-x-2">
                                <FileCheck className="h-6 w-6" />
                                <span>Cronogramas Pendientes de Aprobación ({cronogramas.length})</span>
                            </CardTitle>
                            <CardDescription className="text-amber-700/80">
                                Estos cronogramas requieren tu revisión antes de continuar con el proceso
                            </CardDescription>
                        </div>
                        <div className="p-2 bg-amber-100 rounded-lg">
                            <Clock className="h-6 w-6 text-amber-700" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-amber-50/50">
                            <TableRow>
                                <TableHead className="text-amber-900 font-semibold">Código de Denuncia</TableHead>
                                <TableHead className="text-amber-900 font-semibold">Fecha de Creación</TableHead>
                                <TableHead className="text-amber-900 font-semibold text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cronogramas.length > 0 ? cronogramas.map((crono) => (
                                <TableRow key={crono.id} className="hover:bg-amber-50/30 transition-colors">
                                    <TableCell className="font-medium">
                                        <Link
                                            href={`/dashboard/denuncia/${crono.denuncia.id}`}
                                            className="text-amber-700 hover:text-amber-900 hover:underline font-semibold flex items-center space-x-2"
                                        >
                                            <FileText className="h-4 w-4" />
                                            <span>{crono.denuncia.codigo_denuncia}</span>
                                        </Link>
                                    </TableCell>
                                    <TableCell className="text-amber-700/80">
                                        {new Date(crono.fecha_creacion).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric'
                                        })}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            size="sm"
                                            className="bg-amber-600 hover:bg-amber-700 text-white"
                                            asChild
                                        >
                                            <Link href={`/dashboard/denuncia/${crono.denuncia.id}`}>
                                                Revisar
                                            </Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-8 text-amber-700/60">
                                        <FileCheck className="h-12 w-12 mx-auto mb-4 opacity-40" />
                                        <p className="text-lg font-medium">No hay cronogramas pendientes</p>
                                        <p className="text-sm">Todos los cronogramas han sido revisados</p>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Ampliaciones Pendientes */}
            <Card className="border-blue-200 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-blue-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-xl text-blue-900 flex items-center space-x-2">
                                <Calendar className="h-6 w-6" />
                                <span>Solicitudes de Ampliación Pendientes ({ampliaciones.length})</span>
                            </CardTitle>
                            <CardDescription className="text-blue-700/80">
                                Estas solicitudes de plazo requieren tu decisión para continuar
                            </CardDescription>
                        </div>
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <AlertTriangle className="h-6 w-6 text-blue-700" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-blue-50/50">
                            <TableRow>
                                <TableHead className="text-blue-900 font-semibold">Código de Denuncia</TableHead>
                                <TableHead className="text-blue-900 font-semibold">Fecha de Solicitud</TableHead>
                                <TableHead className="text-blue-900 font-semibold text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {ampliaciones.length > 0 ? ampliaciones.map((amp) => (
                                <TableRow key={amp.id} className="hover:bg-blue-50/30 transition-colors">
                                    <TableCell className="font-medium">
                                        <Link
                                            href={`/dashboard/denuncia/${amp.denuncia.id}`}
                                            className="text-blue-700 hover:text-blue-900 hover:underline font-semibold flex items-center space-x-2"
                                        >
                                            <FileText className="h-4 w-4" />
                                            <span>{amp.denuncia.codigo_denuncia}</span>
                                        </Link>
                                    </TableCell>
                                    <TableCell className="text-blue-700/80">
                                        {new Date(amp.fecha_creacion).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric'
                                        })}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            size="sm"
                                            className="bg-blue-600 hover:bg-blue-700 text-white"
                                            asChild
                                        >
                                            <Link href={`/dashboard/denuncia/${amp.denuncia.id}`}>
                                                Decidir
                                            </Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-8 text-blue-700/60">
                                        <Calendar className="h-12 w-12 mx-auto mb-4 opacity-40" />
                                        <p className="text-lg font-medium">No hay ampliaciones pendientes</p>
                                        <p className="text-sm">Todas las solicitudes han sido procesadas</p>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Denuncias Recientes */}
            <Card className="border-green-200 shadow-lg">
                <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-xl text-green-900">Denuncias Recientes</CardTitle>
                            <CardDescription className="text-green-700/80">
                                Últimas denuncias registradas en el sistema para tu supervisión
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
                                <TableHead className="text-green-900 font-semibold">Tipo de Falta</TableHead>{/*FIXME: incluir la hora del registro de la denuncia reciente */}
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
                                            {new Date(d.fecha_creacion).toLocaleDateString('es-ES', {
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: 'numeric'
                                            })}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center py-8 text-green-700/60">
                                        <Shield className="h-12 w-12 mx-auto mb-4 opacity-40" />
                                        <p className="text-lg font-medium">No hay denuncias recientes</p>
                                        <p className="text-sm">No se han registrado nuevas denuncias</p>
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
        </div>
    );
}