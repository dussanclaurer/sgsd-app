// app/dashboard/denuncia/[id]/informe/ver/page.tsx

"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from "sonner";
import { FileDown } from 'lucide-react';

interface InformeFinal {
    id: string;
    fecha_creacion: string;
    antecedentes: string;
    marco_normativo: string;
    analisis_desarrollo: string;
    conclusiones: string;
    recomendaciones: string;
}

export default function VerInformeFinalPage() {
    const [informe, setInforme] = useState<InformeFinal | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    useEffect(() => {
        if (!id) return;
        const fetchInforme = async () => {
            const token = localStorage.getItem('authToken');
            if (!token) {
                router.push('/login');
                return;
            }
            try {
                const response = await fetch(`/api/denuncias/${id}/informe`, {
                    headers: { 'Authorization': `Bearer ${token}` },
                });
                if (!response.ok) {
                    throw new Error('No se pudo cargar el informe final.');
                }
                const data = await response.json();
                setInforme(data);
            } catch (error) {
                if (error instanceof Error) {
                    toast.error(error.message);
                } else {
                    toast.error("Ocurrió un error inesperado al cargar el informe.");
                }
            } finally {
                setIsLoading(false);
            }
        };
        fetchInforme();
    }, [id, router]);

    const handleExportPDF = async () => {
        const token = localStorage.getItem('authToken');
        toast.info("Generando PDF...");
        try {
            const response = await fetch(`/api/denuncias/${id}/informe/export`, {
                headers: { 'Authorization': `Bearer ${token}` },
            });
            if (!response.ok) throw new Error('No se pudo generar el PDF.');
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Informe-Final-${id}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error("Ocurrió un error inesperado.");
            }
        }
    };

    if (isLoading) return <div className="flex justify-center items-center h-screen"><p>Cargando informe...</p></div>;
    if (!informe) return <div className="text-center py-10"><p>Informe no encontrado.</p></div>;

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
                <div className="container flex h-16 items-center justify-between px-4 md:px-6">
                    <Button variant="outline" asChild>
                        <Link href={`/dashboard/denuncia/${id}`}>← Volver a los Detalles</Link>
                    </Button>
                    <Button variant="secondary" onClick={handleExportPDF}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Exportar a PDF
                    </Button>
                </div>
            </header>
            <main className="container p-4 md:p-6">
                <Card className="w-full max-w-4xl mx-auto">
                    <CardHeader>
                        <CardTitle className="text-2xl">Informe Final</CardTitle>
                        <CardDescription>Creado el: {new Date(informe.fecha_creacion).toLocaleString()}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <section>
                            <h2 className="text-lg font-semibold mb-2">1. Antecedentes</h2>
                            <p className="whitespace-pre-wrap text-justify">{informe.antecedentes}</p>
                        </section>
                        <Separator />
                        <section>
                            <h2 className="text-lg font-semibold mb-2">2. Marco Normativo</h2>
                            <p className="whitespace-pre-wrap text-justify">{informe.marco_normativo}</p>
                        </section>
                        <Separator />
                        <section>
                            <h2 className="text-lg font-semibold mb-2">3. Análisis y Desarrollo</h2>
                            <p className="whitespace-pre-wrap text-justify">{informe.analisis_desarrollo}</p>
                        </section>
                        <Separator />
                        <section>
                            <h2 className="text-lg font-semibold mb-2">4. Conclusiones</h2>
                            <p className="whitespace-pre-wrap text-justify">{informe.conclusiones}</p>
                        </section>
                        <Separator />
                        <section>
                            <h2 className="text-lg font-semibold mb-2">5. Recomendaciones</h2>
                            <p className="whitespace-pre-wrap text-justify">{informe.recomendaciones}</p>
                        </section>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}