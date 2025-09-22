// app/dashboard/registrar/page.tsx

"use client";

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from '@/components/ui/separator';
import { FormEvent } from 'react';
import { toast } from "sonner";

export default function RegistrarDenunciaPage() {
    const router = useRouter();

    const handleCreateDenuncia = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const token = localStorage.getItem('authToken');
        const formData = new FormData(event.currentTarget);

        const nuevaDenuncia = {
            ciudad: formData.get('ciudad'),
            denunciantes: [{
                nombre: formData.get('denunciante_nombre'),
                ci: formData.get('denunciante_ci')
            }],
            denunciados: [{
                nombre: formData.get('denunciado_nombre'),
                cargo: formData.get('denunciado_cargo')
            }],
            relato_hechos: formData.get('relato_hechos'),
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

        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error("Ocurrió un error inesperado.");
            }
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
                <div className="container flex h-16 items-center px-4 md:px-6">
                    <Button variant="outline" asChild>
                        <Link href="/dashboard">← Volver</Link>
                    </Button>
                </div>
            </header>

            <main className="container flex justify-center p-4 md:p-6">
                <form onSubmit={handleCreateDenuncia} className="w-full max-w-4xl">
                    <Card>
                        <CardHeader className="text-center">
                            <CardTitle className="text-2xl">Acta de Recepción de Denuncia</CardTitle>
                            <CardDescription>Unidad de Control y Fiscalización</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* SECCIÓN CIUDAD Y FECHA */}
                            <div className="space-y-2">
                                <label>Ciudad de Recepción</label>
                                <Input name="ciudad" placeholder="Ej: Trinidad" required />
                                <p className="text-sm text-muted-foreground">La fecha y hora se registrarán automáticamente.</p>
                            </div>

                            <Separator />

                            {/* SECCIÓN DENUNCIANTE */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Datos del Denunciante</h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label>Nombre(s) Completo(s)</label>
                                        <Input
                                            name="denunciante_nombre"
                                            required
                                            pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]{3,60}$"
                                            title="Solo letras, acentos y espacios (mín. 3, máx. 60 caracteres)"
                                            placeholder="Ej: Juan Carlos"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label>Cédula de Identidad</label>
                                        <Input
                                            name="denunciante_ci"
                                            required
                                            type="text"
                                            inputMode="numeric"
                                            pattern="\d{6,10}"
                                            title="Ingrese entre 6 y 10 dígitos numéricos"
                                            placeholder="Ej: 12345678"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* SECCIÓN DENUNCIADO */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Datos del Denunciado</h3>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label>Nombre(s) Completo(s)</label>
                                        <Input
                                            name="denunciado_nombre"
                                            required
                                            pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]{3,60}$"
                                            title="Solo letras, acentos y espacios (mín. 3, máx. 60 caracteres)"
                                            placeholder="Ej: María López"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label>Cargo</label>
                                        <Input name="denunciado_cargo" placeholder="Ej: Juez, Secretario, etc." required />
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* SECCIÓN HECHOS Y FALTAS */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold">Descripción de la Denuncia</h3>
                                <div className="space-y-2">
                                    <label>Relato de los Hechos</label>
                                    <Textarea name="relato_hechos" placeholder="Describe detalladamente los hechos, lugares y fechas..." required className="min-h-[150px]" />
                                </div>
                                <div className="space-y-2">
                                    <label>Presunta Comisión de Faltas</label>
                                    <Select name="falta" required>
                                        <SelectTrigger><SelectValue placeholder="Selecciona la gravedad de la falta" /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="leve">Leves</SelectItem>
                                            <SelectItem value="grave">Graves</SelectItem>
                                            <SelectItem value="gravisima">Gravísimas</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex justify-end pt-4">
                                <Button type="submit" size="lg">Registrar Denuncia</Button>
                            </div>
                        </CardContent>
                    </Card>
                </form>
            </main>
        </div>
    );
}