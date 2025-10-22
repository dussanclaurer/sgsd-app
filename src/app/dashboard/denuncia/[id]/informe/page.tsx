// app/dashboard/denuncia/[id]/informe/page.tsx

"use client";

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Separator } from "@/components/ui/separator";
import { Textarea } from '@/components/ui/textarea';
import { FormEvent, useState } from 'react';
import { toast } from "sonner";
import {
    ArrowLeft,
    FileText,
    Save,
    User,
    Briefcase,
    Hash,
    BookOpen,
    Scale,
    TrendingUp,
    CheckCircle,
    AlertTriangle,
    ClipboardList
} from 'lucide-react';

export default function InformeFinalPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        antecedentes: '',
        marco_normativo: '',
        analisis_desarrollo: '',
        conclusiones: '',
        recomendaciones: ''
    });

    const handleReportSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsLoading(true);
        
        const token = localStorage.getItem('authToken');
        const formData = new FormData(event.currentTarget);

        const informeData = {
            destinatario_nombre: formData.get('destinatario_nombre') as string,
            destinatario_cargo: formData.get('destinatario_cargo') as string,
            referencia: formData.get('referencia') as string,
            antecedentes: formData.get('antecedentes') as string,
            marco_normativo: formData.get('marco_normativo') as string,
            analisis_desarrollo: formData.get('analisis_desarrollo') as string,
            conclusiones: formData.get('conclusiones') as string,
            recomendaciones: formData.get('recomendaciones') as string,
        };

        // Validación de campos requeridos
        if (!informeData.antecedentes.trim() || !informeData.conclusiones.trim() || !informeData.recomendaciones.trim()) {
            toast.error('Por favor, complete todos los campos requeridos.');
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch(`/api/denuncias/${id}/informe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify(informeData),
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Error al guardar el informe.');
            }

            toast.success('Informe final guardado correctamente.');
            router.push(`/dashboard/denuncia/${id}`);

        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error("Ocurrió un error inesperado.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const getSectionCompletion = (field: string) => {
        const value = formData[field as keyof typeof formData];
        return value.length > 0;
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-emerald-50/20">
            {/* Header Mejorado */}
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container flex h-16 items-center justify-between px-4 md:px-6">
                    <Button variant="outline" asChild className="border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                        <Link href={`/dashboard/denuncia/${id}`} className="flex items-center space-x-2">
                            <ArrowLeft className="h-4 w-4" />
                            <span>Volver a los Detalles</span>
                        </Link>
                    </Button>
                    
                    <div className="flex items-center space-x-2">
                        <div className="p-2 bg-emerald-100 rounded-lg">
                            <FileText className="h-5 w-5 text-emerald-600" />
                        </div>
                        <span className="text-sm font-medium text-emerald-700">Informe Final</span>
                    </div>
                </div>
            </header>

            <main className="container flex justify-center p-4 md:p-6">
                <form onSubmit={handleReportSubmit} className="w-full max-w-4xl">
                    <Card className="border-emerald-200 shadow-xl">
                        <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                    <ClipboardList className="h-6 w-6 text-emerald-600" />
                                </div>
                                <div>
                                    <CardTitle className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-teal-800 bg-clip-text text-transparent">
                                        Redactar Informe Final
                                    </CardTitle>
                                    <CardDescription className="text-emerald-700/80 text-lg">
                                        Complete las cinco secciones del informe. Esta acción es definitiva.
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        
                        <CardContent className="p-6 space-y-8">
                            {/* Alerta Informativa */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <div className="flex items-start space-x-3">
                                    <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                                    <div className="space-y-2">
                                        <h4 className="font-medium text-blue-800">Información importante</h4>
                                        <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                                            <li>Una vez guardado, el informe no podrá ser modificado</li>
                                            <li>Revise cuidadosamente cada sección antes de enviar</li>
                                            <li>Los campos marcados con * son obligatorios</li>
                                            <li>Este informe cerrará definitivamente el caso</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Sección 1: Encabezado del Informe */}
                            <div className="space-y-6">
                                <div className="flex items-center space-x-2">
                                    <FileText className="h-5 w-5 text-emerald-600" />
                                    <h3 className="text-lg font-semibold text-emerald-900">Encabezado del Informe</h3>
                                </div>
                                
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-emerald-800 flex items-center space-x-2">
                                            <User className="h-4 w-4" />
                                            <span>A: *</span>
                                        </label>
                                        <Input 
                                            name="destinatario_nombre" 
                                            placeholder="Nombre del Destinatario" 
                                            required 
                                            className="border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-emerald-800 flex items-center space-x-2">
                                            <Briefcase className="h-4 w-4" />
                                            <span>Cargo del Destinatario: *</span>
                                        </label>
                                        <Input 
                                            name="destinatario_cargo" 
                                            placeholder="Cargo del Destinatario" 
                                            required 
                                            className="border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500"
                                        />
                                    </div>
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-emerald-800 flex items-center space-x-2">
                                        <Hash className="h-4 w-4" />
                                        <span>Referencia (REF): *</span>
                                    </label>
                                    <Input 
                                        name="referencia" 
                                        placeholder="Asunto del informe" 
                                        required 
                                        className="border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>

                            <Separator className="bg-emerald-200" />

                            {/* Sección 2: Cuerpo del Informe */}
                            <div className="space-y-6">
                                <div className="flex items-center space-x-2">
                                    <BookOpen className="h-5 w-5 text-blue-600" />
                                    <h3 className="text-lg font-semibold text-blue-900">Cuerpo del Informe</h3>
                                </div>

                                {/* 1. Antecedentes */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-blue-800 flex items-center space-x-2">
                                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">1</span>
                                            <span>Antecedentes *</span>
                                        </label>
                                        {getSectionCompletion('antecedentes') && (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        )}
                                    </div>
                                    <Textarea 
                                        name="antecedentes" 
                                        required 
                                        className="min-h-[120px] border-blue-200 focus:border-blue-500 focus:ring-blue-500 resize-vertical"
                                        placeholder="Describa los hechos que dieron origen a la investigación, fechas relevantes, y contexto general del caso..."
                                        value={formData.antecedentes}
                                        onChange={(e) => handleInputChange('antecedentes', e.target.value)}
                                    />
                                </div>

                                {/* 2. Marco Normativo */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-purple-800 flex items-center space-x-2">
                                            <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs">2</span>
                                            <span>Marco Normativo</span>
                                        </label>
                                        {getSectionCompletion('marco_normativo') && (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        )}
                                    </div>
                                    <Textarea 
                                        name="marco_normativo" 
                                        className="min-h-[120px] border-purple-200 focus:border-purple-500 focus:ring-purple-500 resize-vertical"
                                        placeholder="Enumere las normas, leyes, reglamentos y disposiciones aplicables al caso..."
                                        value={formData.marco_normativo}
                                        onChange={(e) => handleInputChange('marco_normativo', e.target.value)}
                                    />
                                </div>

                                {/* 3. Análisis y Desarrollo */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-amber-800 flex items-center space-x-2">
                                            <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded text-xs">3</span>
                                            <span>Análisis y Desarrollo del Caso</span>
                                        </label>
                                        {getSectionCompletion('analisis_desarrollo') && (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        )}
                                    </div>
                                    <Textarea 
                                        name="analisis_desarrollo" 
                                        className="min-h-[150px] border-amber-200 focus:border-amber-500 focus:ring-amber-500 resize-vertical"
                                        placeholder="Desarrolle el análisis técnico-jurídico de los hechos, evidencias recabadas, y argumentación del caso..."
                                        value={formData.analisis_desarrollo}
                                        onChange={(e) => handleInputChange('analisis_desarrollo', e.target.value)}
                                    />
                                </div>

                                {/* 4. Conclusiones */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-green-800 flex items-center space-x-2">
                                            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">4</span>
                                            <span>Conclusiones *</span>
                                        </label>
                                        {getSectionCompletion('conclusiones') && (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        )}
                                    </div>
                                    <Textarea 
                                        name="conclusiones" 
                                        required 
                                        className="min-h-[150px] border-green-200 focus:border-green-500 focus:ring-green-500 resize-vertical"
                                        placeholder="Presente las conclusiones derivadas del análisis, determinando responsabilidades y resultados de la investigación..."
                                        value={formData.conclusiones}
                                        onChange={(e) => handleInputChange('conclusiones', e.target.value)}
                                    />
                                </div>

                                {/* 5. Recomendaciones */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium text-emerald-800 flex items-center space-x-2">
                                            <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded text-xs">5</span>
                                            <span>Recomendaciones *</span>
                                        </label>
                                        {getSectionCompletion('recomendaciones') && (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        )}
                                    </div>
                                    <Textarea 
                                        name="recomendaciones" 
                                        required 
                                        className="min-h-[120px] border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500 resize-vertical"
                                        placeholder="Proponga medidas correctivas, preventivas o acciones a tomar en base a los hallazgos de la investigación..."
                                        value={formData.recomendaciones}
                                        onChange={(e) => handleInputChange('recomendaciones', e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Botones de Acción */}
                            <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-emerald-200">
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => router.push(`/dashboard/denuncia/${id}`)}
                                    className="border-emerald-300 text-emerald-700 hover:bg-emerald-50 flex-1"
                                    disabled={isLoading}
                                >
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Cancelar
                                </Button>
                                <Button 
                                    type="submit" 
                                    size="lg"
                                    disabled={isLoading || !formData.antecedentes || !formData.conclusiones || !formData.recomendaciones}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1 transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span>Guardando...</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center space-x-2">
                                            <Save className="h-5 w-5" />
                                            <span>Guardar Informe Final Definitivo</span>
                                        </div>
                                    )}
                                </Button>
                            </div>

                            {/* Información Final */}
                            <div className="text-center">
                                <div className="flex items-center justify-center space-x-2 text-sm text-emerald-700/70">
                                    <Scale className="h-4 w-4" />
                                    <span>Este informe representa la conclusión oficial del proceso de investigación</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </form>
            </main>
        </div>
    );
}