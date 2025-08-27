// app/dashboard/registrar/page.tsx

"use client";

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner"; 
import { FormEvent } from 'react';

export default function RegistrarDenunciaPage() {
    const router = useRouter();

    const handleCreateDenuncia = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const token = localStorage.getItem('authToken');
        const formData = new FormData(event.currentTarget);
        
        const nuevaDenuncia = {
            denunciantes: [{ nombre: formData.get('denunciante') }],
            denunciados: [{ nombre: formData.get('denunciado') }],
            relato_hechos: formData.get('relato'),
            falta: formData.get('falta'),
        };

        try {
            const response = await fetch('/api/denuncias', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(nuevaDenuncia),
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Error al crear la denuncia');
            }
            
            toast.success('Denuncia registrada exitosamente.');
            router.push('/dashboard'); 

        } catch (error: any) {
            toast.error(error.message);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
                <div className="container flex h-16 items-center px-4 md:px-6">
                    <Button variant="outline" asChild>
                        <Link href="/dashboard">← Volver al Dashboard</Link>
                    </Button>
                </div>
            </header>

            <main className="container flex justify-center p-4 md:p-6">
                <Card className="w-full max-w-4xl">
                    <CardHeader>
                        <CardTitle className="text-2xl">Registrar Nueva Denuncia</CardTitle>
                        <CardDescription>Completa todos los campos para iniciar un nuevo caso de fiscalización.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateDenuncia} className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label>Denunciante(s)</label>
                                <Input name="denunciante" placeholder="Nombre completo del denunciante" required />
                            </div>
                            <div className="space-y-2">
                                <label>Denunciado(s)</label>
                                <Input name="denunciado" placeholder="Nombre completo del denunciado" required />
                            </div>
                            <div className="space-y-2 md:col-span-2">
                                <label>Relato de los hechos</label>
                                <Textarea name="relato" placeholder="Describe detalladamente los hechos, lugares y fechas..." required className="min-h-[150px]" />
                            </div>
                            <div className="space-y-2">
                                <label>Tipo de Falta</label>
                                <Select name="falta" required>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecciona la gravedad de la falta" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="leve">Leve</SelectItem>
                                        <SelectItem value="grave">Grave</SelectItem>
                                        <SelectItem value="gravisima">Gravísima</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="md:col-span-2 flex justify-end">
                                <Button type="submit" size="lg">Registrar Denuncia</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}