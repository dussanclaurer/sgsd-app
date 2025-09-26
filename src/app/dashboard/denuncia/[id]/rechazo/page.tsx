// app/dashboard/denuncia/[id]/rechazo/page.tsx
"use client";
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from '@/components/ui/textarea';
import { FormEvent } from 'react';
import { toast } from "sonner";

export default function RechazoPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    const handleRechazoSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const token = localStorage.getItem('authToken');
        const formData = new FormData(event.currentTarget);
        const motivo = formData.get('motivo_rechazo') as string;

        try {
            const response = await fetch(`/api/denuncias/${id}/informe-rechazo`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ motivo_rechazo: motivo }),
            });
            if (!response.ok) throw new Error('Error al guardar el informe de rechazo.');
            toast.success('Informe de rechazo guardado correctamente.');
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
                <form onSubmit={handleRechazoSubmit} className="w-full max-w-4xl">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-2xl">Redactar Informe de Rechazo</CardTitle>
                            <CardDescription>Justifique detalladamente los motivos del rechazo de la denuncia.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Textarea name="motivo_rechazo" required className="min-h-[200px]" />
                            <Button type="submit" className="w-full mt-4" size="lg">Guardar Informe</Button>
                        </CardContent>
                    </Card>
                </form>
            </main>
        </div>
    );
}