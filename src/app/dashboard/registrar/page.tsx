// app/dashboard/registrar/page.tsx

"use client";

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/DatePicker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from '@/components/ui/separator';
import { FormEvent, useState } from 'react';
import { toast } from "sonner";
import {
    ArrowLeft,
    User,
    Users,
    FileText,
    Scale,
    MapPin,
    Calendar
} from 'lucide-react';

export default function RegistrarDenunciaPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [isAntigua, setIsAntigua] = useState(false);
    const [fechaPersonalizada, setFechaPersonalizada] = useState<Date | undefined>();

    const handleCreateDenuncia = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsLoading(true);

        const token = localStorage.getItem('authToken');
        const formData = new FormData(event.currentTarget);

        const nuevaDenuncia: any = {
            ciudad: formData.get('ciudad'),
            denunciantes: [{ nombre: formData.get('denunciante_nombre'), ci: formData.get('denunciante_ci') }],
            denunciados: [{ nombre: formData.get('denunciado_nombre'), cargo: formData.get('denunciado_cargo') }],
            falta: formData.get('falta'),
            relato_hechos: isAntigua ? 'Documento adjunto en expediente.' : formData.get('relato_hechos'),
        };

        if (isAntigua && fechaPersonalizada) {
            nuevaDenuncia.fecha_creacion_personalizada = fechaPersonalizada;
        }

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
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-green-50/30 dark:bg-slate-950">
            {/* Header Mejorado */}
            <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container flex h-16 items-center px-4 md:px-6">
                    <Button variant="outline" asChild className="border-green-300 text-green-700 hover:bg-green-50">
                        <Link href="/dashboard" className="flex items-center space-x-2">
                            <ArrowLeft className="h-4 w-4" />
                            <span>Volver al Dashboard</span>
                        </Link>
                    </Button>
                </div>
            </header>

            <main className="container flex justify-center p-4 md:p-6">
                <form onSubmit={handleCreateDenuncia} className="w-full max-w-4xl">
                    <Card className="border-green-200 shadow-xl">
                        <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200 text-center">
                            <div className="flex items-center justify-center space-x-3">
                                <div>
                                    <CardTitle className="text-3xl font-bold bg-gradient-to-r from-green-700 to-emerald-800 bg-clip-text text-transparent">
                                        Acta de Recepción de Denuncia
                                    </CardTitle>
                                    <CardDescription className="text-green-700/80 text-lg mt-2">
                                        Unidad de Control y Fiscalización
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-8 p-6">
                            {/* --- NUEVO CHECKBOX --- */}
                            <div className="flex items-center space-x-2">
                                <Checkbox id="is-antigua" onCheckedChange={(checked) => setIsAntigua(checked as boolean)} />
                                <label htmlFor="is-antigua" className="text-sm font-medium leading-none">
                                    Registrar como Denuncia Antigua
                                </label>
                            </div>
                            {/* SECCIÓN CIUDAD Y FECHA */}
                            {/* --- CAMPO DE FECHA CONDICIONAL --- */}
                            {isAntigua && (
                                <div className="space-y-2">
                                    <label>Fecha Original de la Denuncia</label>
                                    <DatePicker date={fechaPersonalizada} setDate={setFechaPersonalizada} />
                                </div>
                            )}
                            <div className="space-y-4 p-4 rounded-lg border border-green-100 bg-green-50/30">
                                <div className="flex items-center space-x-2 text-green-900">
                                    <MapPin className="h-5 w-5" />
                                    {/*XXX: Se sugiere no colocar en el título fecha de recepción */}
                                    <h3 className="font-semibold">Lugar y Fecha de Recepción</h3>
                                </div>
                                <div className="space-y-3">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-green-800">Ciudad de Recepción</label>
                                        <Input
                                            name="ciudad"
                                            placeholder="Ej: Trinidad"
                                            required
                                            className="border-green-200 focus:border-green-500 focus:ring-green-500"
                                        />
                                    </div>
                                    {/*XXX: Quitar este mensaje cuando se hubiera tickeado "Registrar como Denuncia Antigua"  */}
                                    <div className="flex items-center space-x-2 text-sm text-green-700/70">
                                        <Calendar className="h-4 w-4" />
                                        <span>La fecha y hora se registrarán automáticamente</span>
                                    </div>
                                    {/*TODO: Aunque se tiene el mensaje anterior, es preciso mostrar cuál es esa fecha con la que se recepcionará, incluso inactivarlo y dejarlo con la fecha de hoy (fecha del servidor) */}
                                </div>
                            </div>

                            <Separator className="bg-green-200" />

                            {/* SECCIÓN DENUNCIANTE */}
                            <div className="space-y-4 p-4 rounded-lg border border-amber-100 bg-amber-50/30">
                                <div className="flex items-center space-x-2 text-amber-900">
                                    <User className="h-5 w-5" />
                                    <h3 className="font-semibold">Datos del Denunciante</h3>
                                </div>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-amber-800">Nombre(s) Completo(s)</label>
                                        <Input
                                            name="denunciante_nombre"
                                            required
                                            pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]{3,60}$"
                                            title="Solo letras, acentos y espacios (mín. 3, máx. 60 caracteres)"
                                            placeholder="Ej: Juan Carlos"
                                            className="border-amber-200 focus:border-amber-500 focus:ring-amber-500"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-amber-800">Cédula de Identidad</label>
                                        <Input
                                            name="denunciante_ci"
                                            required
                                            type="text"
                                            inputMode="numeric"
                                            pattern="\d{6,10}"
                                            title="Ingrese entre 6 y 10 dígitos numéricos"
                                            placeholder="Ej: 12345678"
                                            className="border-amber-200 focus:border-amber-500 focus:ring-amber-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-amber-200" />

                            {/* SECCIÓN DENUNCIADO */}
                            <div className="space-y-4 p-4 rounded-lg border border-blue-100 bg-blue-50/30">
                                <div className="flex items-center space-x-2 text-blue-900">
                                    <Users className="h-5 w-5" />
                                    <h3 className="font-semibold">Datos del Denunciado</h3>
                                </div>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-blue-800">Nombre(s) Completo(s)</label>
                                        <Input
                                            name="denunciado_nombre"
                                            required
                                            pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]{3,60}$"
                                            title="Solo letras, acentos y espacios (mín. 3, máx. 60 caracteres)"
                                            placeholder="Ej: María López"
                                            className="border-blue-200 focus:border-blue-500 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-blue-800">Cargo</label>
                                        <Input
                                            name="denunciado_cargo"
                                            placeholder="Ej: Juez, Secretario, etc."
                                            required
                                            className="border-blue-200 focus:border-blue-500 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-blue-200" />

                            {/* SECCIÓN HECHOS Y FALTAS */}
                            <div className="space-y-4 p-4 rounded-lg border border-purple-100 bg-purple-50/30">
                                <div className="flex items-center space-x-2 text-purple-900">
                                    <Scale className="h-5 w-5" />
                                    <h3 className="font-semibold">Descripción de la Denuncia</h3>
                                </div>
                                <div className="space-y-4">
                                    {!isAntigua && (
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-purple-800">Relato de los Hechos</label>
                                            <Textarea
                                                name="relato_hechos"
                                                placeholder="Describe detalladamente los hechos, lugares y fechas..."
                                                required
                                                className="min-h-[150px] border-purple-200 focus:border-purple-500 focus:ring-purple-500 resize-vertical"
                                            />
                                        </div>
                                    )}
                                    {isAntigua && (
                                        <p className="text-sm text-muted-foreground p-4 border rounded-md bg-slate-50">
                                            El relato de los hechos se adjuntará como documento escaneado en la página de detalles de la denuncia después de su creación.
                                        </p>
                                    )}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-purple-800">Presunta Comisión de Faltas</label>
                                        <Select name="falta" required>
                                            <SelectTrigger className="border-purple-200 focus:border-purple-500 focus:ring-purple-500">
                                                <SelectValue placeholder="Selecciona la gravedad de la falta" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="leve" className="focus:bg-purple-50">Leves</SelectItem>
                                                <SelectItem value="grave" className="focus:bg-purple-50">Graves</SelectItem>
                                                <SelectItem value="gravisima" className="focus:bg-purple-50">Gravísimas</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            {/* BOTÓN DE ENVÍO */}
                            <div className="flex justify-end pt-6">
                                <Button
                                    type="submit"
                                    size="lg"
                                    disabled={isLoading}
                                    className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg font-semibold transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? (
                                        <div className="flex items-center space-x-2">
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            <span>Registrando...</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center space-x-2">
                                            <FileText className="h-5 w-5" />
                                            <span>Registrar Denuncia</span>
                                        </div>
                                    )}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </form>
            </main>
        </div>
    );
}