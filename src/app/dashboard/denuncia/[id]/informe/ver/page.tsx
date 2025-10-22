// app/dashboard/denuncia/[id]/informe/ver/page.tsx

"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from "sonner";
import { 
    ArrowLeft, 
    FileDown, 
    FileText, 
    Calendar,
    Download,
    Shield,
    BookOpen,
    Scale,
    TrendingUp,
    CheckCircle,
    Clock,
    Printer
} from 'lucide-react';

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
    const [isExporting, setIsExporting] = useState(false);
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
        setIsExporting(true);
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
            
            toast.success('PDF generado y descargado correctamente.');
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error("Ocurrió un error inesperado al generar el PDF.");
            }
        } finally {
            setIsExporting(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-slate-50 to-emerald-50/30 flex items-center justify-center">
                <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-emerald-700 font-medium">Cargando informe final...</p>
                </div>
            </div>
        );
    }

    if (!informe) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-slate-50 to-emerald-50/30 flex items-center justify-center">
                <Card className="border-red-200 shadow-lg max-w-md">
                    <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 border-b border-red-200 text-center">
                        <CardTitle className="text-red-900">Informe no encontrado</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 text-center space-y-4">
                        <FileText className="h-16 w-16 text-red-400 mx-auto" />
                        <p className="text-red-700">El informe solicitado no existe o no tienes acceso.</p>
                        <Button asChild className="bg-red-600 hover:bg-red-700">
                            <Link href={`/dashboard/denuncia/${id}`}>Volver a los Detalles</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-emerald-50/30 print:bg-white">
            {/* Header Mejorado */}
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 print:hidden">
                <div className="container flex h-16 items-center justify-between px-4 md:px-6">
                    <Button variant="outline" asChild className="border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                        <Link href={`/dashboard/denuncia/${id}`} className="flex items-center space-x-2">
                            <ArrowLeft className="h-4 w-4" />
                            <span>Volver a los Detalles</span>
                        </Link>
                    </Button>
                    
                    <div className="flex items-center space-x-3">
                        <div className="hidden sm:flex items-center space-x-2">
                            <span className="text-sm font-medium text-emerald-700">Informe Final</span>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                            <Button 
                                variant="secondary" 
                                onClick={handleExportPDF}
                                disabled={isExporting}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                {isExporting ? (
                                    <div className="flex items-center space-x-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        <span>Generando...</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center space-x-2">
                                        <FileDown className="h-4 w-4" />
                                        <span>Exportar PDF</span>
                                    </div>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            <main className="container p-4 md:p-6 print:p-0">
                <Card className="w-full max-w-4xl mx-auto border-emerald-200 shadow-xl print:shadow-none print:border-none">
                    <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200 print:bg-white print:border-b">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-emerald-100 rounded-lg print:bg-gray-100">
                                    <FileText className="h-6 w-6 text-emerald-600" />
                                </div>
                                <div>
                                    <CardTitle className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-teal-800 bg-clip-text text-transparent print:text-emerald-800">
                                        Informe Final
                                    </CardTitle>
                                    <CardDescription className="text-emerald-700/80 flex items-center space-x-2 mt-1">
                                        <Calendar className="h-4 w-4" />
                                        <span>
                                            Creado el: {new Date(informe.fecha_creacion).toLocaleDateString('es-ES', {
                                                day: '2-digit',
                                                month: 'long',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </span>
                                    </CardDescription>
                                </div>
                            </div>
                            <Badge variant="outline" className="border-emerald-300 text-emerald-700 px-3 py-1 print:border-gray-300">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Finalizado
                            </Badge>
                        </div>
                    </CardHeader>
                    
                    <CardContent className="p-6 space-y-8 print:p-8">
                        {/* Sección 1: Antecedentes */}
                        <section className="space-y-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center print:bg-gray-100">
                                    <span className="text-blue-700 font-semibold text-sm print:text-gray-700">1</span>
                                </div>
                                <h2 className="text-xl font-semibold text-blue-900 print:text-gray-900 flex items-center space-x-2">
                                    <span>Antecedentes</span>
                                </h2>
                            </div>
                            <div className="pl-11">
                                <div className="p-4 border border-blue-200 rounded-lg bg-blue-50/30 print:bg-white print:border print:border-gray-200">
                                    <p className="whitespace-pre-wrap text-justify text-blue-900/80 print:text-gray-700 leading-relaxed">
                                        {informe.antecedentes}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <Separator className="bg-blue-200 print:bg-gray-300" />

                        {/* Sección 2: Marco Normativo */}
                        <section className="space-y-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center print:bg-gray-100">
                                    <span className="text-purple-700 font-semibold text-sm print:text-gray-700">2</span>
                                </div>
                                <h2 className="text-xl font-semibold text-purple-900 print:text-gray-900 flex items-center space-x-2">
                                    <span>Marco Normativo</span>
                                </h2>
                            </div>
                            <div className="pl-11">
                                <div className="p-4 border border-purple-200 rounded-lg bg-purple-50/30 print:bg-white print:border print:border-gray-200">
                                    <p className="whitespace-pre-wrap text-justify text-purple-900/80 print:text-gray-700 leading-relaxed">
                                        {informe.marco_normativo || 'No se especificó marco normativo.'}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <Separator className="bg-purple-200 print:bg-gray-300" />

                        {/* Sección 3: Análisis y Desarrollo */}
                        <section className="space-y-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center print:bg-gray-100">
                                    <span className="text-amber-700 font-semibold text-sm print:text-gray-700">3</span>
                                </div>
                                <h2 className="text-xl font-semibold text-amber-900 print:text-gray-900 flex items-center space-x-2">
                                    <span>Análisis y Desarrollo</span>
                                </h2>
                            </div>
                            <div className="pl-11">
                                <div className="p-4 border border-amber-200 rounded-lg bg-amber-50/30 print:bg-white print:border print:border-gray-200">
                                    <p className="whitespace-pre-wrap text-justify text-amber-900/80 print:text-gray-700 leading-relaxed">
                                        {informe.analisis_desarrollo || 'No se especificó análisis y desarrollo.'}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <Separator className="bg-amber-200 print:bg-gray-300" />

                        {/* Sección 4: Conclusiones */}
                        <section className="space-y-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center print:bg-gray-100">
                                    <span className="text-green-700 font-semibold text-sm print:text-gray-700">4</span>
                                </div>
                                <h2 className="text-xl font-semibold text-green-900 print:text-gray-900 flex items-center space-x-2">
                                    <span>Conclusiones</span>
                                </h2>
                            </div>
                            <div className="pl-11">
                                <div className="p-4 border border-green-200 rounded-lg bg-green-50/30 print:bg-white print:border print:border-gray-200">
                                    <p className="whitespace-pre-wrap text-justify text-green-900/80 print:text-gray-700 leading-relaxed">
                                        {informe.conclusiones}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <Separator className="bg-green-200 print:bg-gray-300" />

                        {/* Sección 5: Recomendaciones */}
                        <section className="space-y-4">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center print:bg-gray-100">
                                    <span className="text-emerald-700 font-semibold text-sm print:text-gray-700">5</span>
                                </div>
                                <h2 className="text-xl font-semibold text-emerald-900 print:text-gray-900 flex items-center space-x-2">
                                    <span>Recomendaciones</span>
                                </h2>
                            </div>
                            <div className="pl-11">
                                <div className="p-4 border border-emerald-200 rounded-lg bg-emerald-50/30 print:bg-white print:border print:border-gray-200">
                                    <p className="whitespace-pre-wrap text-justify text-emerald-900/80 print:text-gray-700 leading-relaxed">
                                        {informe.recomendaciones}
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Información de Cierre */}
                        <div className="border-t border-emerald-200 pt-6 mt-8 print:border-t print:border-gray-300">
                            <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-emerald-700/70 print:text-gray-600">
                                <div className="flex items-center space-x-2">
                                    <Clock className="h-4 w-4" />
                                    <span>Informe generado automáticamente por el sistema</span>
                                </div>
                                <div className="mt-2 sm:mt-0">
                                    <span>ID: {id}</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}