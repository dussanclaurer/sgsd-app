// app/dashboard/denuncia/[id]/informe/page.tsx

"use client";

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from '@/components/ui/input';
import { Separator } from "@/components/ui/separator";
import { Textarea } from '@/components/ui/textarea';
import { FormEvent } from 'react';
import { toast } from "sonner";

export default function InformeFinalPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    const handleReportSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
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
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
                <div className="container flex h-16 items-center px-4 md:px-6">
                    <Button variant="outline" asChild>
                        <Link href={`/dashboard/denuncia/${id}`}>← Volver a los Detalles</Link>
                    </Button>
                </div>
            </header>

            <main className="container flex justify-center p-4 md:p-6">
                <form onSubmit={handleReportSubmit} className="w-full max-w-4xl">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-2xl">Redactar Informe Final</CardTitle>
                            <CardDescription>Complete las cinco secciones del informe. Esta acción es definitiva.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <h3 className="text-lg font-semibold border-b pb-2">Encabezado del Informe</h3>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label>A:</label>
                                    <Input name="destinatario_nombre" placeholder="Nombre del Destinatario" required />
                                </div>
                                <div className="space-y-2">
                                    <label>Cargo del Destinatario:</label>
                                    <Input name="destinatario_cargo" placeholder="Cargo del Destinatario" required />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label>Referencia (REF):</label>
                                <Input name="referencia" placeholder="Asunto del informe" required />
                            </div>

                            <Separator className="my-6" />

                            <div className="space-y-2">
                                <label>1. Antecedentes</label>
                                <Textarea name="antecedentes" required className="min-h-[100px]" />
                            </div>
                            <div className="space-y-2">
                                <label>2. Marco Normativo</label>
                                <Textarea name="marco_normativo" className="min-h-[100px]" />
                            </div>
                            <div className="space-y-2">
                                <label>3. Análisis y Desarrollo del Caso</label>
                                <Textarea name="analisis_desarrollo" className="min-h-[150px]" />
                            </div>
                            <div className="space-y-2">
                                <label>4. Conclusiones</label>
                                <Textarea name="conclusiones" required className="min-h-[150px]" />
                            </div>
                            <div className="space-y-2">
                                <label>5. Recomendaciones</label>
                                <Textarea name="recomendaciones" required className="min-h-[100px]" />
                            </div>
                            <Button type="submit" className="w-full" size="lg">Guardar Informe Final Definitivo</Button>
                        </CardContent>
                    </Card>
                </form>
            </main>
        </div>
    );
}