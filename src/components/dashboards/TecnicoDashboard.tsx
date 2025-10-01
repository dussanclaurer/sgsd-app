// components/dashboards/TecnicoDashboard.tsx

"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from '@/components/ui/badge';
import { PlusCircle } from 'lucide-react';
import { toast } from 'sonner';

interface Denuncia {
    id: string;
    codigo_denuncia: string;
    estado: string;
    falta: string;
    fecha_creacion: string;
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
                    fetch('/api/denuncias?limit=3', { headers: { 'Authorization': `Bearer ${token}` } })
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
            case 'observacion':
            default: return 'secondary';
        }
    };

    if (isLoading) return <p>Cargando datos del técnico...</p>;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Resumen General</h2>
                <Button asChild>
                    <Link href="/dashboard/registrar">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Registrar Denuncia
                    </Link>
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader><CardTitle>Denuncias Totales</CardTitle></CardHeader>
                    <CardContent><p className="text-4xl font-bold">{stats?.total ?? 0}</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>En Observación</CardTitle></CardHeader>
                    <CardContent><p className="text-4xl font-bold">{stats?.en_observacion ?? 0}</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Admitidas</CardTitle></CardHeader>
                    <CardContent><p className="text-4xl font-bold">{stats?.admitida ?? 0}</p></CardContent>
                </Card>
                <Card className="border-green-500">
                    <CardHeader><CardTitle>Informes Finales</CardTitle></CardHeader>
                    <CardContent><p className="text-4xl font-bold text-green-600">{stats?.informes_finales ?? 0}</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Rechazadas</CardTitle></CardHeader>
                    <CardContent><p className="text-4xl font-bold text-destructive">{stats?.rechazada ?? 0}</p></CardContent>
                </Card>
            </div>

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