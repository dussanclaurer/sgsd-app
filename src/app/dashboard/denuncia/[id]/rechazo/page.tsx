// app/dashboard/denuncia/[id]/rechazo/page.tsx

"use client";

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from '@/components/ui/textarea';
import { FormEvent, useState } from 'react';
import { toast } from "sonner";
import { 
    ArrowLeft, 
    FileText, 
    AlertTriangle, 
    Shield,
    Save,
    CheckCircle
} from 'lucide-react';

export default function RechazoPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const [isLoading, setIsLoading] = useState(false);
    const [motivo, setMotivo] = useState('');

    const [isSubmitting, setIsSubmitting] = useState(false); // Changed from isLoading to isSubmitting
    const [motivoRechazo, setMotivoRechazo] = useState(''); // Changed from motivo to motivoRechazo

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => { // Renamed function and updated signature
        e.preventDefault();
        
        if (!motivoRechazo.trim()) {
            toast.error("El motivo de rechazo es obligatorio.");
            return;
        }

        setIsSubmitting(true);
        try {
            // ✅ CSRF PROTECTION: httpOnly cookies se envían automáticamente
            const response = await fetch(`/api/denuncias/${params.id}/informe-rechazo`, {
                method: 'POST', // Changed from PATCH to POST
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include', // New: automatically sends httpOnly cookies
                body: JSON.stringify({ motivo_rechazo: motivoRechazo }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Error al registrar el rechazo');
            }

            toast.success('Rechazo registrado exitosamente');
            router.push(`/dashboard/denuncia/${params.id}`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Error al registrar el rechazo');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-red-50/20">
            {/* Header Mejorado */}
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container flex h-16 items-center justify-between px-4 md:px-6">
                    <Button variant="outline" asChild className="border-red-300 text-red-700 hover:bg-red-50">
                        <Link href={`/dashboard/denuncia/${id}`} className="flex items-center space-x-2">
                            <ArrowLeft className="h-4 w-4" />
                            <span>Volver a los Detalles</span>
                        </Link>
                    </Button>
                    
                    <div className="flex items-center space-x-2">
                        <div className="p-2 bg-red-100 rounded-lg">
                            <Shield className="h-5 w-5 text-red-600" />
                        </div>
                        <span className="text-sm font-medium text-red-700">Informe de Rechazo</span>
                    </div>
                </div>
            </header>

            <main className="container flex justify-center p-4 md:p-6">
                <form onSubmit={handleSubmit} className="w-full max-w-4xl">
                    <Card className="border-red-200 shadow-xl">
                        <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 border-b border-red-200">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-red-100 rounded-lg">
                                    <AlertTriangle className="h-6 w-6 text-red-600" />
                                </div>
                                <div>
                                    <CardTitle className="text-2xl font-bold bg-gradient-to-r from-red-700 to-orange-800 bg-clip-text text-transparent">
                                        Redactar Informe de Rechazo
                                    </CardTitle>
                                    <CardDescription className="text-red-700/80 text-lg">
                                        Justifique detalladamente los motivos del rechazo de la denuncia
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        
                        <CardContent className="p-6 space-y-6">
                            {/* Información Contextual */}
                            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                                <div className="flex items-start space-x-3">
                                    <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                                    <div className="space-y-2">
                                        <h4 className="font-medium text-amber-800">Consideraciones importantes</h4>
                                        <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
                                            <li>Sea claro y específico en los motivos del rechazo</li>
                                            <li>Fundamente su decisión basándose en la normativa aplicable</li>
                                            <li>Incluya referencias a artículos o disposiciones relevantes</li>
                                            <li>Este informe será parte del registro oficial del caso</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* Campo de Texto Mejorado */}
                            <div className="space-y-3">
                                <label className="text-sm font-medium text-red-800 flex items-center space-x-2">
                                    <FileText className="h-4 w-4" />
                                    <span>Motivos del Rechazo *</span>
                                </label>
                                <Textarea 
                                    name="motivo_rechazo" 
                                    required 
                                    className="min-h-[300px] border-red-200 focus:border-red-500 focus:ring-red-500 resize-vertical"
                                    placeholder="Describa detalladamente los fundamentos legales y técnicos que justifican el rechazo de la denuncia. Incluya referencias a la normativa aplicable y el análisis realizado..."
                                    value={motivo}
                                    onChange={(e) => setMotivo(e.target.value)}
                                />
                                <div className="flex justify-between items-center text-sm">
                                    <span className={`${motivo.length < 50 ? 'text-red-600' : 'text-green-600'} font-medium`}>
                                        {motivo.length < 50 ? 'Mínimo recomendado: 50 caracteres' : 'Longitud adecuada'}
                                    </span>
                                    <span className="text-red-700/70">
                                        {motivo.length} caracteres
                                    </span>
                                </div>
                            </div>

                            {/* Botón de Envío Mejorado */}
                            <div className="flex flex-col sm:flex-row gap-4 pt-4">
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => router.push(`/dashboard/denuncia/${id}`)}
                                    className="border-red-300 text-red-700 hover:bg-red-50 flex-1"
                                    disabled={isSubmitting}
                                >
                                    <ArrowLeft className="mr-2 h-4 w-4" />
                                    Cancelar
                                </Button>
                                <Button 
                                    type="submit" 
                                    size="lg"
                                    disabled={isSubmitting || motivo.length < 10}
                                    className="bg-red-600 hover:bg-red-700 text-white flex-1 transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span>Guardando...</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center space-x-2">
                                            <Save className="h-5 w-5" />
                                            <span>Guardar Informe de Rechazo</span>
                                        </div>
                                    )}
                                </Button>
                            </div>

                            {/* Información Adicional */}
                            <div className="border-t border-red-200 pt-4">
                                <div className="flex items-center justify-center space-x-2 text-sm text-red-700/70">
                                    <CheckCircle className="h-4 w-4" />
                                    <span>El informe quedará registrado en el historial de la denuncia</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </form>
            </main>
        </div>
    );
}