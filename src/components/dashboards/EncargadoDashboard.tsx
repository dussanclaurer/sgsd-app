// components/dashboards/EncargadoDashboard.tsx

"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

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
                    fetch('/api/denuncias?limit=3', { headers: { 'Authorization': `Bearer ${token}` } })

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
            case 'observacion':
            default: return 'secondary';
        }
    };

    if (isLoading) return <p>Cargando tareas pendientes...</p>;

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Cronogramas Pendientes de Aprobación ({cronogramas.length})</CardTitle>
                    <CardDescription>Estos cronogramas requieren tu revisión.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Código de Denuncia</TableHead>
                                <TableHead>Fecha de Creación</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cronogramas.length > 0 ? cronogramas.map((crono) => (
                                <TableRow key={crono.id}>
                                    <TableCell>
                                        <Link href={`/dashboard/denuncia/${crono.denuncia.id}`} className="font-medium text-primary hover:underline">
                                            {crono.denuncia.codigo_denuncia}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{new Date(crono.fecha_creacion).toLocaleDateString()}</TableCell>
                                </TableRow>
                            )) : (
                                <TableRow><TableCell colSpan={2} className="text-center">No hay cronogramas pendientes.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Solicitudes de Ampliación Pendientes ({ampliaciones.length})</CardTitle>
                    <CardDescription>Estas solicitudes de plazo requieren tu decisión.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Código de Denuncia</TableHead>
                                <TableHead>Fecha de Solicitud</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {ampliaciones.length > 0 ? ampliaciones.map((amp) => (
                                <TableRow key={amp.id}>
                                    <TableCell>
                                        <Link href={`/dashboard/denuncia/${amp.denuncia.id}`} className="font-medium text-primary hover:underline">
                                            {amp.denuncia.codigo_denuncia}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{new Date(amp.fecha_creacion).toLocaleDateString()}</TableCell>
                                </TableRow>
                            )) : (
                                <TableRow><TableCell colSpan={2} className="text-center">No hay solicitudes de ampliación pendientes.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Últimas Denuncias Registradas</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Código</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Fecha</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {denunciasRecientes.map((d) => (
                                <TableRow key={d.id}>
                                    <TableCell className="font-medium">
                                        <Link href={`/dashboard/denuncia/${d.id}`} className="text-primary hover:underline">{d.codigo_denuncia}</Link>
                                    </TableCell>
                                    <TableCell><Badge variant={getStatusVariant(d.estado) as "default" | "destructive" | "secondary" | "outline" | null | undefined}>{d.estado.replace('_', ' ')}</Badge></TableCell>
                                    <TableCell className="text-right">{new Date(d.fecha_creacion).toLocaleDateString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <div className="flex justify-end mt-4">
                        <Button variant="outline" asChild>
                            <Link href="/dashboard/denuncias">Ver Todas las Denuncias</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}