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
import { FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from "sonner";
import SelectorFuncionarios, { FuncionarioOpcion } from "@/components/denuncia/SelectorFuncionarios";
import {
    ArrowLeft,
    User,
    Users,
    FileText,
    Scale,
    MapPin,
    Calendar,
    Paperclip,
    X
} from 'lucide-react';

const MAX_DOCUMENTOS = 10;
const MAX_TAMANO = 10 * 1024 * 1024; // 10 MB, igual que en el servidor

export default function RegistrarDenunciaPage() {
    const router = useRouter();
    // 1. Estado Local del Formulario (Carga, Tipo de denuncia, Fecha personalizada)
    const [isLoading, setIsLoading] = useState(false);
    const [isAntigua, setIsAntigua] = useState(false);
    const [fechaPersonalizada, setFechaPersonalizada] = useState<Date | undefined>();
    // Denunciados: seleccionados del catálogo de funcionarios
    const [denunciados, setDenunciados] = useState<FuncionarioOpcion[]>([]);
    // Denunciante: se completa a partir del CI si ya fue registrado antes
    const [denunciante, setDenunciante] = useState({ ci: '', nombre: '', contacto: '' });
    // Documentos presentados con la denuncia (se adjuntan al registrar)
    const [documentos, setDocumentos] = useState<{ archivo: File; descripcion: string }[]>([]);

    const agregarDocumentos = (lista: FileList | null) => {
        if (!lista) return;
        const nuevos = Array.from(lista);
        const muyGrandes = nuevos.filter((f) => f.size > MAX_TAMANO);
        if (muyGrandes.length > 0) {
            toast.error(`Superan los 10 MB: ${muyGrandes.map((f) => f.name).join(', ')}`);
        }
        const validos = nuevos.filter((f) => f.size <= MAX_TAMANO);
        if (documentos.length + validos.length > MAX_DOCUMENTOS) {
            toast.error(`Puede adjuntar como máximo ${MAX_DOCUMENTOS} documentos.`);
            return;
        }
        setDocumentos([...documentos, ...validos.map((archivo) => ({ archivo, descripcion: '' }))]);
    };

    // Sugerencias de denunciantes ya registrados mientras se escribe el CI o el nombre
    type DenuncianteSugerido = { ci: string; nombre: string; contacto: string | null };
    const [sugerencias, setSugerencias] = useState<DenuncianteSugerido[]>([]);
    const [textoBusqueda, setTextoBusqueda] = useState('');
    const seccionDenuncianteRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const q = textoBusqueda.trim();
        if (q.length < 3) {
            setSugerencias([]);
            return;
        }
        const controlador = new AbortController();
        const espera = setTimeout(async () => {
            try {
                const res = await fetch(`/api/denunciantes?q=${encodeURIComponent(q)}`, {
                    credentials: 'include',
                    signal: controlador.signal,
                });
                if (res.ok) setSugerencias(await res.json());
            } catch {
                // Búsqueda cancelada o sin conexión: no se muestran sugerencias
            }
        }, 250);
        return () => {
            clearTimeout(espera);
            controlador.abort();
        };
    }, [textoBusqueda]);

    // Cerrar las sugerencias al hacer clic fuera de la sección del denunciante
    useEffect(() => {
        const cerrar = (e: MouseEvent) => {
            if (!seccionDenuncianteRef.current?.contains(e.target as Node)) setSugerencias([]);
        };
        document.addEventListener('mousedown', cerrar);
        return () => document.removeEventListener('mousedown', cerrar);
    }, []);

    const elegirDenunciante = (d: DenuncianteSugerido) => {
        setDenunciante({ ci: d.ci, nombre: d.nombre, contacto: d.contacto || '' });
        setTextoBusqueda('');
        setSugerencias([]);
    };

    const buscarDenunciante = async () => {
        if (!/^\d{6,10}$/.test(denunciante.ci)) return;
        try {
            const res = await fetch(`/api/denunciantes/${denunciante.ci}`, { credentials: 'include' });
            if (!res.ok) return;
            const datos = await res.json();
            setDenunciante((actual) => ({
                ...actual,
                nombre: actual.nombre || datos.nombre,
                contacto: actual.contacto || datos.contacto || '',
            }));
            toast.info('Denunciante ya registrado: se completaron sus datos.');
        } catch {
            // Si falla la consulta, el técnico completa los datos a mano
        }
    };

    // 2. Manejador de Envío del Formulario
    const handleCreateDenuncia = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (denunciados.length === 0) {
            toast.error('Seleccione al menos un funcionario denunciado.');
            return;
        }
        setIsLoading(true);

        // 3. Extracción de Datos usando FormData
        const formData = new FormData(event.currentTarget);

        // 4. Construcción del Payload para la API
        const nuevaDenuncia: any = {
            ciudad: formData.get('ciudad'),
            denunciantes: [{ nombre: denunciante.nombre, ci: denunciante.ci, contacto: denunciante.contacto }],
            denunciados_ids: denunciados.map((f) => f.id),
            falta: formData.get('falta'),
            relato_hechos: isAntigua ? 'Documento adjunto en expediente.' : formData.get('relato_hechos'),
        };

        if (isAntigua && fechaPersonalizada) {
            nuevaDenuncia.fecha_creacion_personalizada = fechaPersonalizada;
        }

        try {
            // 5. Envío de Petición al Servidor (API Endpoint /api/denuncias)
            // SEGURIDAD: httpOnly cookies (sesión) se envían automáticamente
            // Los datos y los documentos adjuntos viajan juntos: si un archivo no es válido,
            // la denuncia no se registra a medias.
            const envio = new FormData();
            envio.append('datos', JSON.stringify(nuevaDenuncia));
            documentos.forEach((d) => envio.append('archivos', d.archivo));
            envio.append('descripciones', JSON.stringify(documentos.map((d) => d.descripcion)));

            const response = await fetch('/api/denuncias', {
                method: 'POST',
                credentials: 'include',
                body: envio,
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
        <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-green-50">
            {/* 6. Barra de Navegación (Header) */}
            <header className="sticky top-0 z-10 border-b bg-white/70 backdrop-blur-2xl supports-[backdrop-filter]:bg-white/60 shadow-[0_1px_3px_rgba(16,185,129,0.08)] border-white/40">
                <div className="container flex h-[72px] items-center px-5 md:px-8">
                    <Button 
                        variant="outline" 
                        asChild 
                        className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 hover:border-green-400/60 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4"
                    >
                        <Link href="/dashboard" className="flex items-center gap-2.5">
                            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
                            <span className="tracking-wide">Volver al Dashboard</span>
                        </Link>
                    </Button>
                </div>
            </header>

            <main className="container flex justify-center p-5 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <form onSubmit={handleCreateDenuncia} className="w-full max-w-4xl">
                    <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.12)] rounded-[24px] overflow-hidden">
                        <CardHeader className="bg-gradient-to-br from-green-50/60 via-emerald-50/40 to-green-50/60 backdrop-blur-xl border-b border-green-200/30 text-center py-8 px-7">
                            <div className="flex flex-col items-center space-y-3">
                                <div className="relative">
                                    <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-emerald-600 rounded-[20px] blur-xl opacity-30 scale-110"></div>
                                    <div className="relative bg-gradient-to-br from-green-600 to-emerald-700 p-4 rounded-[20px] shadow-[0_4px_20px_rgba(16,185,129,0.3)]">
                                        <Scale className="h-8 w-8 text-white drop-shadow-sm" strokeWidth={1.5} />
                                    </div>
                                </div>
                                <div>
                                    <CardTitle className="text-[28px] font-bold text-green-900 tracking-tight leading-tight">
                                        Acta de Recepción de Denuncia
                                    </CardTitle>
                                    <CardDescription className="text-green-600/70 text-[15px] mt-2.5 font-normal">
                                        Unidad de Control y Fiscalización
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-6 p-7 md:p-8">
                            {/* 7. Sección de Interfaz: Opciones de Denuncia (Normal/Antigua) */}
                            <div className="flex items-center gap-3 p-4 bg-green-50/40 backdrop-blur-sm rounded-[14px] border border-green-200/30">
                                <Checkbox 
                                    id="is-antigua" 
                                    onCheckedChange={(checked) => setIsAntigua(checked as boolean)} 
                                    className="rounded-[6px] data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
                                />
                                <label htmlFor="is-antigua" className="text-[14px] font-semibold text-green-900 leading-none cursor-pointer">
                                    Registrar como Denuncia Antigua
                                </label>
                            </div>

                            {/* Campo de Fecha Condicional - Estilo iOS */}
                            {isAntigua && (
                                <div className="space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
                                    <label className="text-[13px] font-semibold text-green-900 tracking-wide uppercase opacity-70 pl-1">Fecha Original de la Denuncia</label>
                                    <DatePicker date={fechaPersonalizada} setDate={setFechaPersonalizada} />
                                </div>
                            )}
                            
                            {/* 8. Sección de Interfaz: Datos de Recepción */}
                            <div className="space-y-4 p-5 rounded-[18px] border border-green-200/40 bg-green-50/30 backdrop-blur-sm">
                                <div className="flex items-center gap-2.5 text-green-900">
                                    <MapPin className="h-5 w-5" strokeWidth={1.8} />
                                    {/*XXX: Se sugiere no colocar en el título fecha de recepción */}
                                    <h3 className="font-bold text-[17px] tracking-tight">Lugar de Recepción</h3>
                                </div>
                                <div className="space-y-4">
                                    <div className="space-y-2.5">
                                        <label className="text-[13px] font-semibold text-green-800 tracking-wide uppercase opacity-70 pl-1">Ciudad de Recepción</label>
                                        <Input
                                            name="ciudad"
                                            defaultValue="Trinidad"
                                            placeholder="Ej: Trinidad"
                                            required
                                            className="bg-white/70 backdrop-blur-sm border-green-300/30 text-green-900 text-[15px] placeholder:text-green-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-green-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-green-400/50"
                                        />
                                    </div>
                                    <div className="flex items-center gap-2.5 text-[13px] text-green-700/60 px-1">
                                        <Calendar className="h-4 w-4" strokeWidth={1.8} />
                                        <span>La fecha y hora se registrarán automáticamente</span>
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-green-300/30" />

                            {/* 9. Sección de Interfaz: Datos del Denunciante */}
                            <div ref={seccionDenuncianteRef} className="relative z-40 space-y-4 p-5 rounded-[18px] border border-amber-200/40 bg-amber-50/30 backdrop-blur-sm">
                                <div className="flex items-center gap-2.5 text-amber-900">
                                    <User className="h-5 w-5" strokeWidth={1.8} />
                                    <h3 className="font-bold text-[17px] tracking-tight">Datos del Denunciante</h3>
                                </div>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="space-y-2.5">
                                        <label className="text-[13px] font-semibold text-amber-800 tracking-wide uppercase opacity-70 pl-1">Cédula de Identidad</label>
                                        <Input
                                            name="denunciante_ci"
                                            required
                                            type="text"
                                            inputMode="numeric"
                                            pattern="\d{6,10}"
                                            title="Ingrese entre 6 y 10 dígitos numéricos"
                                            placeholder="Ej: 12345678"
                                            value={denunciante.ci}
                                            autoComplete="off"
                                            onChange={(e) => {
                                                setDenunciante({ ...denunciante, ci: e.target.value.trim() });
                                                setTextoBusqueda(e.target.value.trim());
                                            }}
                                            onBlur={buscarDenunciante}
                                            className="bg-white/70 backdrop-blur-sm border-amber-300/30 text-amber-900 text-[15px] placeholder:text-amber-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-amber-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-amber-400/50"
                                        />
                                        <p className="text-[12px] text-amber-700/60 pl-1">Escriba el CI o el nombre: si ya fue registrado, aparecerá en la lista para elegirlo.</p>
                                    </div>
                                    <div className="space-y-2.5">
                                        <label className="text-[13px] font-semibold text-amber-800 tracking-wide uppercase opacity-70 pl-1">Nombre(s) Completo(s)</label>
                                        <Input
                                            name="denunciante_nombre"
                                            required
                                            pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]{3,100}$"
                                            title="Solo letras, acentos y espacios (mín. 3, máx. 100 caracteres)"
                                            placeholder="Ej: Juan Carlos Pérez"
                                            value={denunciante.nombre}
                                            autoComplete="off"
                                            onChange={(e) => {
                                                setDenunciante({ ...denunciante, nombre: e.target.value });
                                                setTextoBusqueda(e.target.value);
                                            }}
                                            className="bg-white/70 backdrop-blur-sm border-amber-300/30 text-amber-900 text-[15px] placeholder:text-amber-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-amber-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-amber-400/50"
                                        />
                                    </div>
                                    {sugerencias.length > 0 && (
                                        <div className="relative md:col-span-2 -mt-2">
                                            <ul className="absolute z-50 w-full rounded-[14px] border border-amber-200/70 bg-white shadow-xl max-h-64 overflow-y-auto" role="listbox" aria-label="Denunciantes registrados">
                                                {sugerencias.map((d) => (
                                                    <li key={d.ci}>
                                                        <button
                                                            type="button"
                                                            onClick={() => elegirDenunciante(d)}
                                                            className="w-full text-left px-4 py-3 hover:bg-amber-50 border-b border-amber-100 last:border-b-0"
                                                        >
                                                            <span className="block text-[14px] font-semibold text-amber-950">{d.nombre}</span>
                                                            <span className="block text-[12px] text-amber-700">
                                                                CI {d.ci}{d.contacto ? ` · ${d.contacto}` : ''}
                                                            </span>
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    <div className="space-y-2.5 md:col-span-2">
                                        <label className="text-[13px] font-semibold text-amber-800 tracking-wide uppercase opacity-70 pl-1">Contacto (teléfono o dirección)</label>
                                        <Input
                                            name="denunciante_contacto"
                                            maxLength={150}
                                            placeholder="Ej: 71234567"
                                            value={denunciante.contacto}
                                            onChange={(e) => setDenunciante({ ...denunciante, contacto: e.target.value })}
                                            className="bg-white/70 backdrop-blur-sm border-amber-300/30 text-amber-900 text-[15px] placeholder:text-amber-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-amber-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-amber-400/50"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-amber-300/30" />

                            {/* 10. Sección de Interfaz: Funcionario(s) Denunciado(s), seleccionados del catálogo */}
                            <div className="relative z-30 space-y-4 p-5 rounded-[18px] border border-blue-200/40 bg-blue-50/30 backdrop-blur-sm">
                                <div className="flex items-center gap-2.5 text-blue-900">
                                    <Users className="h-5 w-5" strokeWidth={1.8} />
                                    <h3 className="font-bold text-[17px] tracking-tight">Funcionario(s) Denunciado(s)</h3>
                                </div>
                                <SelectorFuncionarios seleccionados={denunciados} onChange={setDenunciados} />
                            </div>

                            <Separator className="bg-blue-300/30" />

                            {/* 11. Sección de Interfaz: Descripción y Relato */}
                            <div className="space-y-4 p-5 rounded-[18px] border border-purple-200/40 bg-purple-50/30 backdrop-blur-sm">
                                <div className="flex items-center gap-2.5 text-purple-900">
                                    <Scale className="h-5 w-5" strokeWidth={1.8} />
                                    <h3 className="font-bold text-[17px] tracking-tight">Descripción de la Denuncia</h3>
                                </div>
                                <div className="space-y-4">
                                    {!isAntigua && (
                                        <div className="space-y-2.5">
                                            <label className="text-[13px] font-semibold text-purple-800 tracking-wide uppercase opacity-70 pl-1">Relato de los Hechos</label>
                                            <Textarea
                                                name="relato_hechos"
                                                placeholder="Describe detalladamente los hechos, lugares y fechas..."
                                                required
                                                className="min-h-[150px] bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] placeholder:text-purple-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-purple-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-purple-400/50 resize-vertical"
                                            />
                                        </div>
                                    )}
                                    {isAntigua && (
                                        <p className="text-[13px] text-slate-600/70 p-4 border border-slate-200/40 rounded-[12px] bg-slate-50/60 backdrop-blur-sm">
                                            El relato de los hechos se adjuntará como documento escaneado en la página de detalles de la denuncia después de su creación.
                                        </p>
                                    )}
                                    <div className="space-y-2.5">
                                        <label className="text-[13px] font-semibold text-purple-800 tracking-wide uppercase opacity-70 pl-1">Presunta Comisión de Faltas</label>
                                        <Select name="falta" required>
                                            <SelectTrigger className="bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-purple-500/60 transition-all duration-300 border shadow-sm hover:border-purple-400/50">
                                                <SelectValue placeholder="Selecciona la gravedad de la falta" />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-[14px] border-purple-200/40 backdrop-blur-xl bg-white/95">
                                                <SelectItem value="leve" className="focus:bg-purple-50 rounded-[8px] text-[14px]">Leves</SelectItem>
                                                <SelectItem value="grave" className="focus:bg-purple-50 rounded-[8px] text-[14px]">Graves</SelectItem>
                                                <SelectItem value="gravisima" className="focus:bg-purple-50 rounded-[8px] text-[14px]">Gravísimas</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-purple-300/30" />

                            {/* 12. Documentos presentados con la denuncia */}
                            <div className="space-y-4 p-5 rounded-[18px] border border-sky-200/40 bg-sky-50/30 backdrop-blur-sm">
                                <div className="flex items-center gap-2.5 text-sky-900">
                                    <Paperclip className="h-5 w-5" strokeWidth={1.8} />
                                    <h3 className="font-bold text-[17px] tracking-tight">Documentos Presentados (opcional)</h3>
                                </div>
                                <p className="text-[13px] text-sky-700/70 px-1">
                                    Denuncia escrita, copia del CI, pruebas del denunciante, etc. PDF, imágenes o Word; hasta {MAX_DOCUMENTOS} archivos de 10 MB.
                                </p>
                                {documentos.length > 0 && (
                                    <ul className="space-y-2">
                                        {documentos.map((d, i) => (
                                            <li key={`${d.archivo.name}-${i}`} className="flex flex-col md:flex-row md:items-center gap-2 p-3 rounded-[12px] bg-white/80 border border-sky-200/60">
                                                <span className="text-[14px] font-semibold text-sky-900 break-all md:w-1/3">{d.archivo.name}</span>
                                                <Input
                                                    value={d.descripcion}
                                                    maxLength={300}
                                                    onChange={(e) => setDocumentos(documentos.map((x, j) => (j === i ? { ...x, descripcion: e.target.value } : x)))}
                                                    placeholder="Descripción (p. ej. Copia del CI)"
                                                    className="flex-1 bg-white/70 border-sky-300/40 h-[42px] rounded-[10px]"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setDocumentos(documentos.filter((_, j) => j !== i))}
                                                    className="self-end md:self-auto text-sky-600 hover:text-red-600 p-1"
                                                    aria-label={`Quitar ${d.archivo.name}`}
                                                >
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <Input
                                    type="file"
                                    multiple
                                    accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx"
                                    onChange={(e) => {
                                        agregarDocumentos(e.target.files);
                                        e.target.value = '';
                                    }}
                                    aria-label="Adjuntar documentos presentados con la denuncia"
                                    className="bg-white/70 backdrop-blur-sm border-sky-300/30 h-[48px] px-4 rounded-[12px]"
                                />
                            </div>

                            {/* Botón Submit - Estilo iOS Premium */}
                            <div className="flex justify-end pt-6">
                                <Button
                                    type="submit"
                                    size="lg"
                                    disabled={isLoading}
                                    className="bg-gradient-to-b from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white h-[52px] px-8 text-[16px] font-bold rounded-[14px] shadow-[0_4px_16px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_24px_rgba(16,185,129,0.4)] transition-all duration-300 transform active:scale-[0.98] disabled:scale-100 disabled:opacity-60 disabled:cursor-not-allowed border-0"
                                >
                                    {isLoading ? (
                                        <div className="flex items-center justify-center gap-2.5">
                                            <div className="w-[18px] h-[18px] border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            <span className="tracking-wide">Registrando...</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center gap-2.5">
                                            <FileText className="h-5 w-5" strokeWidth={2} />
                                            <span className="tracking-wide">Registrar Denuncia</span>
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
