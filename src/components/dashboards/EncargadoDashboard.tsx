// components/dashboards/EncargadoDashboard.tsx

"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

export default function EncargadoDashboard() {
    const [cronogramas, setCronogramas] = useState<any[]>([]);
    const [ampliaciones, setAmpliaciones] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        const fetchTareas = async () => {
            try {
                const [cronoRes, ampRes] = await Promise.all([
                    fetch('/api/cronogramas/pendientes', { headers: { 'Authorization': `Bearer ${token}` } }),
                    fetch('/api/cronogramas/ampliaciones-pendientes', { headers: { 'Authorization': `Bearer ${token}` } })
                ]);
                const cronoData = await cronoRes.json();
                const ampData = await ampRes.json();
                setCronogramas(cronoData);
                setAmpliaciones(ampData);
            } catch (error) { console.error(error); }
            finally { setIsLoading(false); }
        };
        fetchTareas();
    }, []);

    if (isLoading) return <div className="flex justify-center items-center h-screen"><p>Cargando tareas pendientes...</p></div>;

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader>
                    <CardTitle>Cronogramas Pendientes de Aprobación</CardTitle>
                    <CardDescription>Estos cronogramas requieren tu revisión y aprobación para iniciar el plazo de investigación.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        {/* Cabecera de la tabla */}
                        <TableBody>
                            {cronogramas.map((crono) => (
                                <TableRow key={crono.id}>
                                    <TableCell>
                                        <Link href={`/dashboard/denuncia/${crono.denuncia.id}`} className="font-medium text-primary hover:underline">
                                            {crono.denuncia.codigo_denuncia}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{new Date(crono.fecha_creacion).toLocaleDateString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Solicitudes de Ampliación Pendientes</CardTitle>
                    <CardDescription>Estas solicitudes de ampliación de plazo requieren tu decisión.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        {/* Cabecera de la tabla */}
                        <TableBody>
                            {ampliaciones.map((amp) => (
                                <TableRow key={amp.id}>
                                    <TableCell>
                                        <Link href={`/dashboard/denuncia/${amp.denuncia.id}`} className="font-medium text-primary hover:underline">
                                            {amp.denuncia.codigo_denuncia}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{new Date(amp.fecha_creacion).toLocaleDateString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}