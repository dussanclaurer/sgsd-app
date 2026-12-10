// app/dashboard/denuncia/[id]/page.tsx

"use client";

import { useState, useEffect, useRef, FormEvent, Dispatch, SetStateAction } from 'react';
import { usePolling } from '@/lib/usePolling';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { DIAS_ALERTA_VENCIMIENTO } from "@/lib/plazos";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { decodeEntities } from "@/lib/htmlEntities";
import HistorialDenuncia from "@/components/denuncia/HistorialDenuncia";
import DocumentosDenuncia from "@/components/denuncia/DocumentosDenuncia";
import AlertaVencimiento from "@/components/denuncia/AlertaVencimiento";
import EditorActividades from "@/components/cronograma/EditorActividades";
import ActividadesCronograma from "@/components/cronograma/ActividadesCronograma";
import { Actividad } from "@/components/cronograma/tipos";

import {
  Clock,
  CheckCircle,
  XCircle,
  FileText,
  RefreshCw,
  AlertCircle,
  Info,
  ArrowLeft,
  Shield,
  Users,
  Calendar,
  Upload,
  Download,
  User,
  AlertTriangle,
  FileCheck,
  TrendingUp
} from 'lucide-react';

interface DenunciaDetalle {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  relato_hechos: string;
  fecha_creacion: string;
  fecha_creacion_personalizada: string | null;
  fecha_limite_admision: string | null;
  motivo_rechazo: string | null;
  denunciantes: { nombre: string; ci?: string; contacto?: string }[];
  denunciados: { nombre: string; cargo?: string; dependencia?: string }[];
}

interface Evidencia {
  id: string;
  url_archivo: string;
  nombre_archivo: string;
  descripcion: string;
  fecha_subida: string;
  etapa?: 'REGISTRO' | 'FISCALIZACION';
}

// Las evidencias de la fiscalización se muestran en su pestaña; los documentos presentados
// con la denuncia (etapa REGISTRO) tienen su propia tarjeta.
const deFiscalizacion = (lista: Evidencia[]) => lista.filter((ev) => ev.etapa !== 'REGISTRO');

interface Cronograma {
  id: string;
  descripcion_actividades: string;
  estado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  fecha_creacion: string;
  fecha_aprobacion: string | null;
  fecha_limite_inicial: string | null;
  ampliacion_solicitada: boolean;
  estado_ampliacion: 'SOLICITADA' | 'APROBADA' | 'RECHAZADA' | null;
  justificacion_ampliacion: string | null;
  fecha_limite_final: string | null;
  actividades?: Actividad[];
}

/** Lee la lista de actividades que el editor deja en el campo oculto del formulario. */
const leerActividades = (formData: FormData) => {
  try {
    return JSON.parse((formData.get('actividades_json') as string) || '[]');
  } catch {
    return [];
  }
};

interface InformeFinal {
  id: string;
  fecha_creacion: string;
  antecedentes: string;
  marco_normativo: string;
  analisis_desarrollo: string;
  conclusiones: string;
  recomendaciones: string;
}

export default function DenunciaDetailPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  
  // 1. Estado Local: Datos principales (Denuncia, Evidencias, Informes)
  const [denuncia, setDenuncia] = useState<DenunciaDetalle | null>(null);
  const [evidencias, setEvidencias] = useState<Evidencia[]>([]);
  const [informe, setInforme] = useState<InformeFinal | null>(null);
  const [cronograma, setCronograma] = useState<Cronograma | null>(null);
  
  // 2. Estado Local: Control de UI y Formularios
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExtensionDialogOpen, setIsExtensionDialogOpen] = useState(false);
  const [isRechazoDialogOpen, setIsRechazoDialogOpen] = useState(false);
  const [justificacionAmplacion, setJustificacionAmplacion] = useState('');
  const [downloadingEvidenciaId, setDownloadingEvidenciaId] = useState<string | null>(null);

  // Función para descargar evidencias de forma segura (con cookies httpOnly)
  const handleDownloadEvidencia = async (ev: Evidencia) => {
    setDownloadingEvidenciaId(ev.id);
    try {
      const response = await fetch(ev.url_archivo, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('No se pudo descargar el archivo.');
      }

      // Extraer nombre del archivo desde Content-Disposition o usar el nombre original
      let filename = ev.nombre_archivo;
      const contentDisposition = response.headers.get('Content-Disposition');
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';\n]+)/i);
        if (filenameMatch?.[1]) {
          filename = decodeURIComponent(filenameMatch[1]);
        }
      }

      // Usar arrayBuffer para obtener los bytes crudos sin interpretación del navegador
      const contentType = response.headers.get('Content-Type') || 'application/octet-stream';
      const arrayBuffer = await response.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Archivo descargado correctamente.');
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error('Error al descargar el archivo.');
      }
    } finally {
      setDownloadingEvidenciaId(null);
    }
  };

  // 3. Efecto de Carga Inicial: Fetch de la denuncia y sus datos relacionados
  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      try {
        const response = await fetch(`/api/denuncias/${id}`, {
          credentials: 'include',
        });

        const cronogramaRes = await fetch(`/api/denuncias/${id}/cronograma`, {
          credentials: 'include',
        });

        if (cronogramaRes.ok) {
          const cronogramaData = await cronogramaRes.json();
          setCronograma(cronogramaData);
        }

        if (response.status === 401) {
          router.push('/login');
          return;
        }

        if (!response.ok) throw new Error('No se pudo cargar la denuncia.');
        const denunciaData = await response.json();
        setDenuncia(denunciaData);

        if (denunciaData.estado === 'admitida' || denunciaData.estado === 'rechazada') {
          const evidenciasRes = await fetch(`/api/denuncias/${id}/evidencias`, {
            credentials: 'include',
          });
          if (!evidenciasRes.ok) throw new Error('No se pudieron cargar las evidencias.');
          const evidenciasData = await evidenciasRes.json();
          setEvidencias(deFiscalizacion(evidenciasData));

          const informeRes = await fetch(`/api/denuncias/${id}/informe`, {
            credentials: 'include',
          });
          if (informeRes.status === 200) {
            const informeData = await informeRes.json();
            setInforme(informeData);
          }
        }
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

    fetchData();
  }, [id, router]);

  // 3.1 Actualización automática: refresca en segundo plano los datos que otro usuario
  //     puede cambiar (p. ej. el Encargado aprueba el cronograma) sin recargar la página.
  const cronogramaPrevioRef = useRef<Cronograma | null>(null);
  useEffect(() => {
    cronogramaPrevioRef.current = cronograma;
  }, [cronograma]);

  const actualizarSiCambio = <S, T extends S>(setter: Dispatch<SetStateAction<S>>, nuevo: T) =>
    setter((previo) => (JSON.stringify(previo) === JSON.stringify(nuevo) ? previo : nuevo));

  const refrescarSilencioso = async () => {
    if (!id) return;
    try {
      const [denunciaRes, cronogramaRes] = await Promise.all([
        fetch(`/api/denuncias/${id}`, { credentials: 'include' }),
        fetch(`/api/denuncias/${id}/cronograma`, { credentials: 'include' }),
      ]);

      if (denunciaRes.status === 401) {
        router.push('/login');
        return;
      }

      if (cronogramaRes.ok) {
        const nuevoCronograma: Cronograma = await cronogramaRes.json();
        const previo = cronogramaPrevioRef.current;
        if (previo && previo.estado !== nuevoCronograma.estado) {
          if (nuevoCronograma.estado === 'APROBADO') toast.success('El Encargado aprobó el cronograma.');
          else if (nuevoCronograma.estado === 'RECHAZADO') toast.warning('El Encargado rechazó el cronograma.');
        }
        if (
          previo &&
          previo.estado_ampliacion !== nuevoCronograma.estado_ampliacion &&
          nuevoCronograma.estado_ampliacion
        ) {
          if (nuevoCronograma.estado_ampliacion === 'APROBADA') toast.success('La ampliación de plazo fue aprobada.');
          else if (nuevoCronograma.estado_ampliacion === 'RECHAZADA') toast.warning('La ampliación de plazo fue rechazada.');
        }
        actualizarSiCambio(setCronograma, nuevoCronograma);
      }

      if (denunciaRes.ok) {
        const nuevaDenuncia = await denunciaRes.json();
        actualizarSiCambio(setDenuncia, nuevaDenuncia);

        if (nuevaDenuncia.estado === 'admitida' || nuevaDenuncia.estado === 'rechazada') {
          const [evidenciasRes, informeRes] = await Promise.all([
            fetch(`/api/denuncias/${id}/evidencias`, { credentials: 'include' }),
            fetch(`/api/denuncias/${id}/informe`, { credentials: 'include' }),
          ]);
          if (evidenciasRes.ok) actualizarSiCambio(setEvidencias, deFiscalizacion(await evidenciasRes.json()));
          if (informeRes.status === 200) actualizarSiCambio(setInforme, await informeRes.json());
        }
      }
    } catch {
      // Actualización silenciosa: un fallo de red momentáneo no debe molestar al usuario.
    }
  };

  usePolling(refrescarSilencioso, 5000, !!id && !isLoading);

  // 4. Manejador de Acción: Actualizar el estado de la denuncia (Admitir/Rechazar)
  const handleUpdateState = async (newState: 'admitida' | 'rechazada') => {
    try {
      const response = await fetch(`/api/denuncias/${id}/estado`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ estado: newState }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || 'No se pudo actualizar el estado.');
      }

      const updatedDenuncia = await response.json();
      setDenuncia(updatedDenuncia);
      toast.success(`Denuncia ${newState} correctamente.`);

    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const handleEvidenceSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      toast.error('Por favor, selecciona un archivo.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('description', description);

    try {
      const response = await fetch(`/api/denuncias/${id}/evidencias`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al subir el archivo.');
      }

      const newEvidence = await response.json();
      setEvidencias([newEvidence, ...evidencias]);
      setFile(null);
      setDescription('');
      toast.success('Evidencia subida correctamente.');

    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const recargarCronograma = async () => {
    const res = await fetch(`/api/denuncias/${id}/cronograma`, { credentials: 'include' });
    if (res.ok) setCronograma(await res.json());
  };

  const handleCreateCronograma = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const descripcion = formData.get('descripcion_actividades') as string;

    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ descripcion_actividades: descripcion, actividades: leerActividades(formData) }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al crear el cronograma.');
      }
      const nuevoCronograma = await response.json();
      setCronograma(nuevoCronograma);
      toast.success('Cronograma creado correctamente.');
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const handleUpdateCronogramaStatus = async (newStatus: 'APROBADO' | 'RECHAZADO') => {
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma/estado`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ estado: newStatus }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al actualizar el estado del cronograma.');
      }
      const cronogramaActualizado = await response.json();
      setCronograma(cronogramaActualizado);
      toast.success(`Cronograma ${newStatus === 'APROBADO' ? 'aprobado' : 'rechazado'} correctamente.`);
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const handleResubmitCronograma = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const descripcion = formData.get('descripcion_actividades') as string;

    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ descripcion_actividades: descripcion, actividades: leerActividades(formData) }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al reenviar el cronograma.');
      }
      const cronogramaActualizado = await response.json();
      setCronograma(cronogramaActualizado);
      toast.success('Cronograma reenviado para aprobación.');
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const handleRequestExtension = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma/solicitar-ampliacion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ justificacion: justificacionAmplacion }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al solicitar la ampliación.');
      }
      const cronogramaActualizado = await response.json();
      setCronograma(cronogramaActualizado);
      setIsExtensionDialogOpen(false);
      setJustificacionAmplacion('');
      toast.success('Solicitud de ampliación enviada.');
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const handleApproveExtension = async (decision: 'APROBADA' | 'RECHAZADA') => {
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma/aprobar-ampliacion`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ estado: decision }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al procesar la solicitud.');
      }
      const cronogramaActualizado = await response.json();
      setCronograma(cronogramaActualizado);
      toast.success(`Ampliación ${decision === 'APROBADA' ? 'aprobada' : 'rechazada'}.`);
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'admitida': return 'default';
      case 'rechazada': return 'destructive';
      case 'observacion': return 'secondary';
      default: return 'outline';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'admitida': return <CheckCircle className="h-3 w-3" />;
      case 'rechazada': return <XCircle className="h-3 w-3" />;
      case 'observacion': return <Clock className="h-3 w-3" />;
      default: return <AlertTriangle className="h-3 w-3" />;
    }
  };

  if (isLoading || isAuthLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-green-50 flex items-center justify-center">
        <div className="text-center space-y-5">
          <div className="relative w-14 h-14 mx-auto">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-green-600 to-emerald-700 opacity-20 blur-md"></div>
            <div className="relative w-14 h-14 border-[3px] border-green-200/30 border-t-green-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-green-700 font-semibold text-[15px] tracking-wide">Cargando denuncia...</p>
        </div>
      </div>
    );
  }



  if (!denuncia) return (
    <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-green-50 flex items-center justify-center p-4">
      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(239,68,68,0.15)] rounded-[24px] overflow-hidden max-w-md">
        <CardHeader className="bg-gradient-to-br from-red-50/60 via-orange-50/40 to-red-50/60 backdrop-blur-xl border-b border-red-200/30 text-center py-8">
          <div className="relative mx-auto mb-4">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-orange-600 rounded-[20px] blur-xl opacity-30 scale-110"></div>
            <div className="relative bg-gradient-to-br from-red-600 to-orange-700 p-4 rounded-[20px] shadow-[0_4px_20px_rgba(239,68,68,0.3)]">
              <XCircle className="h-8 w-8 text-white drop-shadow-sm" strokeWidth={1.5} />
            </div>
          </div>
          <CardTitle className="text-[22px] font-bold text-red-900 tracking-tight">Denuncia no encontrada</CardTitle>
        </CardHeader>
        <CardContent className="p-7 text-center space-y-4">
          <p className="text-red-700/80 text-[14px] leading-relaxed">La denuncia solicitada no existe o no tienes acceso.</p>
          <Button 
            onClick={() => router.push('/dashboard')} 
            className="w-full bg-gradient-to-b from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 h-[48px] rounded-[12px] shadow-sm text-[15px] font-semibold"
          >
            Volver al Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const isDenunciaAntigua = !!denuncia.fecha_creacion_personalizada;
  const isCronogramaApproved = cronograma?.estado === 'APROBADO';
  const userIsTecnico = user?.rol === 'tecnico_control';
  const userIsEncargado = user?.rol === 'encargado_fiscalizacion';

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-green-50">
      {/* 5. Interfaz: Barra Superior (Header) con Código de Denuncia y Estado */}
      <header className="sticky top-0 z-10 border-b bg-white/70 backdrop-blur-2xl supports-[backdrop-filter]:bg-white/60 shadow-[0_1px_3px_rgba(16,185,129,0.08)] border-white/40">
        <div className="container flex h-[72px] items-center justify-between px-5 md:px-8">
          <Button 
            variant="outline" 
            onClick={() => router.push('/dashboard')} 
            className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 hover:border-green-400/60 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4 flex items-center gap-2.5"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            <span className="tracking-wide">Volver al Dashboard</span>
          </Button>

          <div className="flex items-center gap-4">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <h1 className="text-[20px] font-bold text-green-900 tracking-tight">
                {denuncia.codigo_denuncia}
              </h1>
              <p className="text-[13px] text-green-600/70 font-medium">Detalle de Denuncia</p>
            </div>

            <Badge
              variant={getStatusVariant(denuncia.estado)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[13px] rounded-[10px] shadow-sm"
            >
              {getStatusIcon(denuncia.estado)}
              <span className="capitalize tracking-wide font-medium">{denuncia.estado.replace('_', ' ')}</span>
            </Badge>
          </div>
        </div>
      </header>

      <main className="container grid md:grid-cols-3 gap-6 p-5 md:p-8">
        {/* Columna Izquierda: Proces */}
        <div className="md:col-span-2 space-y-6">
          {/* Card de Información del Caso - Estilo iOS */}
          <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
            <CardHeader className="bg-gradient-to-br from-green-50/60 via-emerald-50/40 to-green-50/60 backdrop-blur-xl border-b border-green-200/30 py-6 px-7">
              <CardTitle className="text-green-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
                <FileText className="h-5 w-5" strokeWidth={1.8} />
                <span>Información del Caso</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 p-7">
              <div className="space-y-3">
                <h3 className="font-bold text-green-900 text-[15px] tracking-tight">Relato de los Hechos</h3>
                <div className="p-4 border border-green-200/40 rounded-[14px] bg-green-50/30 backdrop-blur-sm">
                  <p className="whitespace-pre-wrap break-words text-green-900/80 text-[14px] leading-relaxed">{decodeEntities(denuncia.relato_hechos)}</p>
                </div>
              </div>

              <Separator className="bg-green-300/30" />

              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <h3 className="font-bold text-green-900 text-[15px] tracking-tight">Tipo de Falta</h3>
                  <Badge variant="outline" className="border-green-300/40 bg-green-100/60 text-green-700 capitalize rounded-[10px] px-3 py-1.5 text-[13px] shadow-sm">
                    {denuncia.falta}
                  </Badge>
                </div>
                <div className="space-y-2.5">
                  <h3 className="font-bold text-green-900 text-[15px] tracking-tight">
                    {isDenunciaAntigua ? 'Fecha Original de la Denuncia' : 'Fecha de Creación'}
                  </h3>
                  <p className="text-[14px] text-green-700/80 font-medium">
                    {new Date(
                      denuncia.fecha_creacion_personalizada || denuncia.fecha_creacion
                    ).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </p>
                  {isDenunciaAntigua && (
                    <p className="text-[12px] text-green-600/70">
                      Ingresada al sistema el{' '}
                      {new Date(denuncia.fecha_creacion).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Documentos presentados con la denuncia (etapa de registro) */}
          <DocumentosDenuncia
            denunciaId={denuncia.id}
            puedeSubir={denuncia.estado === 'observacion' && userIsTecnico}
          />

          {/* Card de Acciones Pendientes - Estilo iOS Amber */}
          {denuncia.estado === 'observacion' && userIsTecnico && (
            <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(251,191,36,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
              <CardHeader className="bg-gradient-to-br from-amber-50/60 via-orange-50/40 to-amber-50/60 backdrop-blur-xl border-b border-amber-200/30 py-6 px-7">
                <CardTitle className="text-amber-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
                  <AlertTriangle className="h-5 w-5" strokeWidth={1.8} />
                  <span>Acciones Pendientes</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-7">
                <div className="flex gap-4">
                  <Button
                    onClick={() => handleUpdateState('admitida')}
                    className="bg-gradient-to-b from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 h-[48px] rounded-[12px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" strokeWidth={2} />
                    Admitir Denuncia
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleUpdateState('rechazada')}
                    className="h-[48px] rounded-[12px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                  >
                    <XCircle className="mr-2 h-4 w-4" strokeWidth={2} />
                    Rechazar Denuncia
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sistema de Tabs - Estilo iOS */}
          {denuncia.estado === 'admitida' && (
            <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(59,130,246,0.08)] rounded-[24px] overflow-hidden">
              <CardContent className="p-0">
                {!isDenunciaAntigua && denuncia.estado === 'admitida' && (
                  <Tabs defaultValue="planificacion" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-blue-50/40 backdrop-blur-sm p-2 border-b border-blue-200/30">
                      <TabsTrigger
                        value="planificacion"
                        className="flex items-center gap-2 data-[state=active]:bg-white/80 data-[state=active]:backdrop-blur-sm data-[state=active]:text-blue-900 data-[state=active]:shadow-sm rounded-[10px] h-[42px] text-[14px] font-semibold transition-all"
                      >
                        <Calendar className="h-4 w-4" strokeWidth={2} />
                        <span>1. Planificación</span>
                      </TabsTrigger>
                      <TabsTrigger
                        value="evidencias"
                        disabled={!isCronogramaApproved}
                        className="flex items-center gap-2 data-[state=active]:bg-white/80 data-[state=active]:backdrop-blur-sm data-[state=active]:text-blue-900 data-[state=active]:shadow-sm rounded-[10px] h-[42px] text-[14px] font-semibold transition-all"
                      >
                        <FileCheck className="h-4 w-4" strokeWidth={2} />
                        <span>2. Gestión de Evidencias</span>
                      </TabsTrigger>
                    </TabsList>

                    {/* Contenido Pestaña 1: Planificación - Estilo iOS */}
                    <TabsContent value="planificacion" className="p-7 space-y-6">
                      <div className="space-y-2">
                        <CardTitle className="text-blue-900 text-[20px] font-bold tracking-tight">Planificación y Cronograma</CardTitle>
                        <CardDescription className="text-blue-600/70 text-[14px]">
                          Pasos a seguir según el Art. 27 del procedimiento.
                        </CardDescription>
                      </div>

                      {/* Estado: Sin cronograma - Técnico puede crear */}
                      {!cronograma && userIsTecnico && (
                        <form onSubmit={handleCreateCronograma} className="space-y-5">
                          <div className="space-y-5">
                            <div className="bg-blue-50/60 backdrop-blur-sm p-5 rounded-[14px] border border-blue-200/40">
                              <div className="flex items-start gap-3">
                                <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" strokeWidth={1.8} />
                                <div>
                                  <h4 className="font-bold text-blue-900 text-[15px]">Elaborar Cronograma</h4>
                                  <p className="text-[13px] text-blue-600/80 mt-1.5 leading-relaxed">
                                    La denuncia ha sido admitida. Elabora el cronograma de trabajo para la aprobación del Encargado.
                                  </p>
                                </div>
                              </div>
                            </div>

                            <Textarea
                              name="descripcion_actividades"
                              placeholder="Objetivo y alcance de la fiscalización, responsables..."
                              required
                              className="min-h-[120px] bg-white/70 backdrop-blur-sm border-blue-300/30 text-blue-900 text-[15px] placeholder:text-blue-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-blue-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-blue-400/50 resize-vertical"
                            />
                            <EditorActividades />
                            <Button type="submit" className="bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold">
                              <FileText className="mr-2 h-4 w-4" strokeWidth={2} />
                              Enviar Cronograma para Aprobación
                            </Button>
                          </div>
                        </form>
                      )}

                      {/* Estado: Sin cronograma - Encargado espera */}
                      {!cronograma && userIsEncargado && (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                          <div className="p-5 bg-blue-100/50 backdrop-blur-sm rounded-[18px] mb-5">
                            <Clock className="h-16 w-16 text-blue-500" strokeWidth={1.5} />
                          </div>
                          <p className="text-blue-800 font-bold text-[17px]">Esperando elaboración del cronograma</p>
                          <p className="text-blue-600/70 text-[14px] mt-2 max-w-sm">
                            El técnico debe elaborar el cronograma de actividades para esta denuncia.
                          </p>
                        </div>
                      )}

                      {/* Estados del cronograma */}
                      {cronograma && (
                        <div className="space-y-6">
                          {/* Estado: Cronograma PENDIENTE */}
                          {cronograma.estado === 'PENDIENTE' && (
                            <div className="space-y-5">
                              <div className="flex justify-between items-center">
                                <h3 className="font-bold text-blue-900 text-[17px]">Cronograma en Revisión</h3>
                                <Badge variant="outline" className="bg-amber-100/80 backdrop-blur-sm text-amber-800 border-amber-300/50 rounded-[10px] px-3 py-1.5 shadow-sm">
                                  <Clock className="mr-1.5 h-3 w-3" strokeWidth={2} />
                                  Pendiente
                                </Badge>
                              </div>

                              <div className="p-5 border border-amber-200/40 rounded-[14px] bg-amber-50/40 backdrop-blur-sm">
                                <p className="text-[14px] whitespace-pre-wrap break-words text-amber-900 leading-relaxed">
                                  {decodeEntities(cronograma.descripcion_actividades)}
                                </p>
                              </div>

                              <ActividadesCronograma
                                denunciaId={denuncia.id}
                                actividades={cronograma.actividades ?? []}
                                fechaLimite={null}
                                editable={false}
                                onCambio={recargarCronograma}
                              />
                              {userIsEncargado && (
                                <div className="flex gap-4 pt-2">
                                  <Button
                                    onClick={() => handleUpdateCronogramaStatus('APROBADO')}
                                    className="bg-gradient-to-b from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 h-[48px] rounded-[12px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                                  >
                                    <CheckCircle className="mr-2 h-4 w-4" strokeWidth={2} />
                                    Aprobar
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    onClick={() => handleUpdateCronogramaStatus('RECHAZADO')}
                                    className="h-[48px] rounded-[12px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                                  >
                                    <XCircle className="mr-2 h-4 w-4" strokeWidth={2} />
                                    Rechazar
                                  </Button>
                                </div>
                              )}

                              {userIsTecnico && (
                                <div className="bg-blue-50/60 backdrop-blur-sm p-5 rounded-[14px] border border-blue-200/40">
                                  <p className="text-[13px] text-blue-700 leading-relaxed">
                                    El cronograma está en revisión por el encargado. Serás notificado una vez se tome una decisión.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Estado: Cronograma APROBADO */}
                          {cronograma.estado === 'APROBADO' && (
                            <div className="space-y-5">
                              <div className="flex justify-between items-center">
                                <h3 className="font-bold text-green-900 text-[17px]">Cronograma Aprobado</h3>
                                <Badge variant="outline" className="bg-green-100/80 backdrop-blur-sm text-green-800 border-green-300/50 rounded-[10px] px-3 py-1.5 shadow-sm">
                                  <CheckCircle className="mr-1.5 h-3 w-3" strokeWidth={2} />
                                  Aprobado
                                </Badge>
                              </div>

                              <div className="p-5 border border-green-200/40 rounded-[14px] bg-green-50/40 backdrop-blur-sm">
                                <p className="text-[14px] whitespace-pre-wrap break-words text-green-900 leading-relaxed">
                                  {decodeEntities(cronograma.descripcion_actividades)}
                                </p>
                              </div>

                              <ActividadesCronograma
                                denunciaId={denuncia.id}
                                actividades={cronograma.actividades ?? []}
                                fechaLimite={cronograma.fecha_limite_final ?? cronograma.fecha_limite_inicial}
                                editable={userIsTecnico && !informe}
                                onCambio={recargarCronograma}
                              />
                              {cronograma.fecha_aprobacion && (
                                <p className="text-[13px] text-green-700/70 font-medium">
                                  Aprobado el: {new Date(cronograma.fecha_aprobacion).toLocaleDateString('es-ES', {
                                    day: '2-digit',
                                    month: 'long',
                                    year: 'numeric'
                                  })}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Estado: Cronograma RECHAZADO */}
                          {cronograma.estado === 'RECHAZADO' && (
                            <div className="space-y-5">
                              <div className="flex justify-between items-center">
                                <h3 className="font-bold text-red-900 text-[17px]">Cronograma Observado</h3>
                                <Badge variant="destructive" className="rounded-[10px] px-3 py-1.5 shadow-sm">
                                  <XCircle className="mr-1.5 h-3 w-3" strokeWidth={2} />
                                  Rechazado
                                </Badge>
                              </div>

                              {userIsTecnico ? (
                                <form onSubmit={handleResubmitCronograma} className="space-y-5">
                                  <div className="bg-amber-50/60 backdrop-blur-sm p-5 rounded-[14px] border border-amber-200/40">
                                    <div className="flex items-start gap-3">
                                      <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" strokeWidth={1.8} />
                                      <div>
                                        <h4 className="font-bold text-amber-900 text-[15px]">Correcciones requeridas</h4>
                                        <p className="text-[13px] text-amber-700 mt-1.5 leading-relaxed">
                                          El cronograma fue observado. Realiza las correcciones necesarias y reenvíalo para su aprobación.
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                  <Textarea
                                    name="descripcion_actividades"
                                    defaultValue={decodeEntities(cronograma.descripcion_actividades)}
                                    required
                                    className="min-h-[120px] bg-white/70 backdrop-blur-sm border-amber-300/30 text-amber-900 text-[15px] placeholder:text-amber-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-amber-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-amber-400/50 resize-vertical"
                                  />
                                  <EditorActividades iniciales={cronograma.actividades} />
                                  <Button type="submit" className="bg-gradient-to-b from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold">
                                    <RefreshCw className="mr-2 h-4 w-4" strokeWidth={2} />
                                    Reenviar Cronograma
                                  </Button>
                                </form>
                              ) : (
                                <div className="space-y-4">
                                  <div className="p-5 border border-amber-200/40 rounded-[14px] bg-amber-50/40 backdrop-blur-sm">
                                    <p className="text-[14px] whitespace-pre-wrap break-words text-amber-900 leading-relaxed">
                                      {decodeEntities(cronograma.descripcion_actividades)}
                                    </p>
                                  </div>
                                  <p className="text-[13px] text-amber-700/70">
                                    El técnico debe realizar las correcciones y reenviar el cronograma.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </TabsContent>

                    {/* Contenido Pestaña 2: Evidencias - Estilo iOS */}
                    <TabsContent value="evidencias" className="p-7 space-y-6">
                      <div className="space-y-2">
                        <CardTitle className="text-blue-900 text-[20px] font-bold tracking-tight">Gestión de Evidencias</CardTitle>
                        <CardDescription className="text-blue-600/70 text-[14px]">
                          Sube y gestiona las evidencias relacionadas con la investigación.
                        </CardDescription>
                      </div>

                      {userIsTecnico && (
                      <form onSubmit={handleEvidenceSubmit} className="space-y-5 p-5 border border-blue-200/40 rounded-[18px] bg-blue-50/40 backdrop-blur-sm">
                        <div className="space-y-4">
                          <div className="flex items-center gap-2.5">
                            <Upload className="h-4 w-4 text-blue-600" strokeWidth={2} />
                            <label className="text-[14px] font-bold text-blue-900">Subir Nueva Evidencia</label>
                          </div>
                          <Input
                            type="file"
                            onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                            required
                            className="bg-white/70 backdrop-blur-sm border-blue-300/30 text-blue-900 text-[15px] h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-blue-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-blue-400/50"
                          />
                          <Textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Breve descripción de la evidencia..."
                            className="bg-white/70 backdrop-blur-sm border-blue-300/30 text-blue-900 text-[15px] placeholder:text-blue-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-blue-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-blue-400/50 resize-vertical"
                          />
                          <Button type="submit" className="bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 h-[48px] rounded-[12px] self-end shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold">
                            <Upload className="mr-2 h-4 w-4" strokeWidth={2} />
                            Subir Evidencia
                          </Button>
                        </div>
                      </form>
                      )}

                      <Separator className="bg-blue-300/30" />

                      <div className="space-y-5">
                        <h4 className="font-bold text-blue-900 text-[17px]">Evidencias Subidas</h4>
                        {evidencias.length > 0 ? (
                          <div className="space-y-3">
                            {evidencias.map((ev) => (
                              <Card key={ev.id} className="border-blue-200/30 bg-white/60 backdrop-blur-sm hover:border-blue-300/50 transition-all duration-300 rounded-[16px] shadow-sm hover:shadow-md">
                                <CardContent className="p-5">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <FileText className="h-5 w-5 text-blue-600" strokeWidth={1.8} />
                                      <div>
                                        <button
                                          type="button"
                                          onClick={() => handleDownloadEvidencia(ev)}
                                          className="text-blue-700 hover:text-blue-900 hover:underline font-semibold text-[14px] text-left"
                                        >
                                          {ev.nombre_archivo}
                                        </button>
                                        <p className="text-[13px] text-blue-600/70 mt-1">{decodeEntities(ev.descripcion)}</p>
                                      </div>
                                    </div>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="border-blue-300/40 bg-white/60 backdrop-blur-sm hover:bg-blue-50/80 rounded-[10px] h-[36px]"
                                      onClick={() => handleDownloadEvidencia(ev)}
                                      disabled={downloadingEvidenciaId === ev.id}
                                    >
                                      {downloadingEvidenciaId === ev.id ? (
                                        <div className="h-4 w-4 border-2 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
                                      ) : (
                                        <Download className="h-4 w-4" strokeWidth={2} />
                                      )}
                                    </Button>
                                  </div>
                                  <p className="text-[12px] text-blue-500/60 mt-3">
                                    Subido el: {new Date(ev.fecha_subida).toLocaleDateString()}
                                  </p>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-12 text-blue-600/60">
                            <div className="p-5 bg-blue-100/40 backdrop-blur-sm rounded-[18px] mx-auto inline-block mb-4">
              <FileText className="h-12 w-12 opacity-50" strokeWidth={1.5} />
                            </div>
                            <p className="font-semibold text-[15px]">Aún no se han cargado evidencias</p>
                            <p className="text-[13px] mt-1">Sube la primera evidencia usando el formulario superior</p>
                          </div>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                )}
              </CardContent>
            </Card>
          )}
          {isDenunciaAntigua && denuncia.estado === 'admitida' && (
            <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(59,130,246,0.08)] rounded-[24px] overflow-hidden">
              <CardContent className="p-7 space-y-6">
                <div className="space-y-2">
                  <CardTitle className="text-blue-900 text-[20px] font-bold tracking-tight">Gestión Documental</CardTitle>
                  <CardDescription className="text-blue-600/70 text-[14px]">
                    Sube los archivos escaneados correspondientes a esta denuncia antigua.
                  </CardDescription>
                </div>

                {userIsTecnico && (
                <form onSubmit={handleEvidenceSubmit} className="space-y-5 p-5 border border-blue-200/40 rounded-[18px] bg-blue-50/40 backdrop-blur-sm">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Upload className="h-4 w-4 text-blue-600" strokeWidth={2} />
                      <label className="text-[14px] font-bold text-blue-900">Subir Nuevo Documento</label>
                    </div>
                    <Input
                      type="file"
                      onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                      required
                      className="bg-white/70 backdrop-blur-sm border-blue-300/30 text-blue-900 text-[15px] h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-blue-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-blue-400/50"
                    />
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe el documento (ej: Relato de Hechos, Evidencia, etc.)"
                      className="bg-white/70 backdrop-blur-sm border-blue-300/30 text-blue-900 text-[15px] placeholder:text-blue-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-blue-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-blue-400/50 resize-vertical"
                    />
                    <Button type="submit" className="bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 h-[48px] rounded-[12px] self-end shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold">
                      <Upload className="mr-2 h-4 w-4" strokeWidth={2} />
                      Subir Documento
                    </Button>
                  </div>
                </form>
                )}

                <Separator className="bg-blue-300/30" />

                <div className="space-y-5">
                  <h4 className="font-bold text-blue-900 text-[17px]">Documentos Subidos</h4>
                  {evidencias.length > 0 ? (
                    <div className="space-y-3">
                      {evidencias.map((ev) => (
                        <Card key={ev.id} className="border-blue-200/30 bg-white/60 backdrop-blur-sm hover:border-blue-300/50 transition-all duration-300 rounded-[16px] shadow-sm hover:shadow-md">
                          <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <FileText className="h-5 w-5 text-blue-600" strokeWidth={1.8} />
                                <div>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadEvidencia(ev)}
                                    className="text-blue-700 hover:text-blue-900 hover:underline font-semibold text-[14px] text-left"
                                  >
                                    {ev.nombre_archivo}
                                  </button>
                                  <p className="text-[13px] text-blue-600/70 mt-1">{decodeEntities(ev.descripcion)}</p>
                                </div>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-blue-300/40 bg-white/60 backdrop-blur-sm hover:bg-blue-50/80 rounded-[10px] h-[36px]"
                                onClick={() => handleDownloadEvidencia(ev)}
                                disabled={downloadingEvidenciaId === ev.id}
                              >
                                {downloadingEvidenciaId === ev.id ? (
                                  <div className="h-4 w-4 border-2 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
                                ) : (
                                  <Download className="h-4 w-4" strokeWidth={2} />
                                )}
                              </Button>
                            </div>
                            <p className="text-[12px] text-blue-500/60 mt-3">
                              Subido el: {new Date(ev.fecha_subida).toLocaleDateString()}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-blue-600/60">
                      <div className="p-5 bg-blue-100/40 backdrop-blur-sm rounded-[18px] mx-auto inline-block mb-4">
                        <FileText className="h-12 w-12 opacity-50" strokeWidth={1.5} />
                      </div>
                      <p className="font-semibold text-[15px]">Aún no se han cargado documentos</p>
                      <p className="text-[13px] mt-1">Sube el primer documento usando el formulario superior</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Historial de acciones (bitácora) */}
          <HistorialDenuncia denunciaId={denuncia.id} />
        </div>

        {/* Columna Derecha: Cards de Información y Acciones - Estilo iOS */}
        <div className="space-y-6">
          {/* Plazo de admisión: 2 días hábiles desde el registro para admitir o rechazar */}
          {denuncia.estado === 'observacion' && denuncia.fecha_limite_admision && (
            <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(251,191,36,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-right-2 duration-500">
              <CardHeader className="bg-gradient-to-br from-amber-50/60 via-orange-50/40 to-amber-50/60 backdrop-blur-xl border-b border-amber-200/30 py-6 px-7">
                <CardTitle className="text-amber-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
                  <Clock className="h-5 w-5" strokeWidth={1.8} />
                  <span>Plazo de Admisión</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-7 text-center">
                <h4 className="font-bold text-amber-800 mb-3 text-[15px]">Admitir o rechazar hasta</h4>
                <p className="text-[20px] font-bold text-amber-700">
                  {new Date(denuncia.fecha_limite_admision).toLocaleDateString('es-ES', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
                <AlertaVencimiento fechaLimite={denuncia.fecha_limite_admision} />
                <p className="mt-3 text-[12px] text-amber-700/70">2 días hábiles desde el registro (Protocolo).</p>
              </CardContent>
            </Card>
          )}

          {/* Card de Plazos - Estilo iOS Purple */}
          {!isDenunciaAntigua && isCronogramaApproved && (
            <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(147,51,234,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-right-2 duration-500">
              <CardHeader className="bg-gradient-to-br from-purple-50/60 via-violet-50/40 to-purple-50/60 backdrop-blur-xl border-b border-purple-200/30 py-6 px-7">
                <CardTitle className="text-purple-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
                  <Calendar className="h-5 w-5" strokeWidth={1.8} />
                  <span>Plazos Clave</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-7 space-y-5">
                <div className="text-center">
                  <h4 className="font-bold text-purple-800 mb-3 text-[15px]">Fecha Límite para Informe</h4>
                  <p className={`text-[20px] font-bold ${cronograma.fecha_limite_final ? 'text-purple-600' : 'text-green-600'}`}>
                    {new Date(cronograma.fecha_limite_final ?? cronograma.fecha_limite_inicial ?? '').toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                  {cronograma.fecha_limite_final && (
                    <Badge variant="outline" className="border-purple-300/40 bg-purple-100/60 text-purple-700 mt-3 rounded-[10px] px-3 py-1.5 shadow-sm">
                      Plazo Ampliado
                    </Badge>
                  )}
                  {(() => {
                    // Alerta de vencimiento: compara la fecha actual con la fecha límite vigente
                    const vigente = cronograma.fecha_limite_final ?? cronograma.fecha_limite_inicial;
                    if (!vigente || informe) return null;
                    const hoy = new Date();
                    hoy.setHours(0, 0, 0, 0);
                    const limite = new Date(vigente);
                    limite.setHours(0, 0, 0, 0);
                    const diasRestantes = Math.round((limite.getTime() - hoy.getTime()) / 86400000);
                    if (diasRestantes < 0) {
                      return (
                        <div className="mt-3 flex items-center justify-center gap-1.5 rounded-[10px] bg-red-100/80 border border-red-300/50 px-3 py-2 text-[13px] font-semibold text-red-800">
                          <AlertTriangle className="h-4 w-4" strokeWidth={2} />
                          Plazo vencido hace {Math.abs(diasRestantes)} día(s)
                        </div>
                      );
                    }
                    if (diasRestantes <= DIAS_ALERTA_VENCIMIENTO) {
                      return (
                        <div className="mt-3 flex items-center justify-center gap-1.5 rounded-[10px] bg-amber-100/80 border border-amber-300/50 px-3 py-2 text-[13px] font-semibold text-amber-800">
                          <Clock className="h-4 w-4" strokeWidth={2} />
                          {diasRestantes === 0 ? 'El plazo vence hoy' : `El plazo vence en ${diasRestantes} día(s)`}
                        </div>
                      );
                    }
                    return (
                      <p className="mt-3 text-[12px] text-green-700/80 font-medium">
                        Quedan {diasRestantes} días para el vencimiento
                      </p>
                    );
                  })()}
                </div>

                <Separator className="bg-purple-300/30" />

                {/* Lógica para el Técnico */}
                {userIsTecnico && (
                  <div className="space-y-3">
                    {(() => {
                      if (!cronograma.ampliacion_solicitada && cronograma.fecha_limite_inicial) {
                        const hoy = new Date();
                        hoy.setHours(0, 0, 0, 0);

                        const fechaLimite = new Date(cronograma.fecha_limite_inicial);
                        fechaLimite.setHours(0, 0, 0, 0);

                        if (hoy <= fechaLimite) {
                          return (
                            <Button
                              onClick={() => setIsExtensionDialogOpen(true)}
                              className="w-full bg-gradient-to-b from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                            >
                              Solicitar Ampliación de Plazo
                            </Button>
                          );
                        }
                      }
                      return null;
                    })()}

                    {cronograma.estado_ampliacion === 'SOLICITADA' && (
                      <Badge variant="secondary" className="w-full justify-center bg-amber-100/80 text-amber-800 border-amber-300/50 rounded-[10px] px-3 py-2 shadow-sm">
                        <Clock className="mr-1.5 h-3 w-3" strokeWidth={2} />
                        Solicitud de Ampliación Enviada
                      </Badge>
                    )}
                    {cronograma.estado_ampliacion === 'APROBADA' && (
                      <Badge variant="outline" className="w-full justify-center bg-green-100/80 backdrop-blur-sm text-green-800 border-green-300/50 rounded-[10px] px-3 py-2 shadow-sm">
                        <CheckCircle className="mr-1.5 h-3 w-3" strokeWidth={2} />
                        Ampliación Aprobada
                      </Badge>
                    )}
                    {cronograma.estado_ampliacion === 'RECHAZADA' && (
                      <Badge variant="destructive" className="w-full justify-center rounded-[10px] px-3 py-2 shadow-sm">
                        <XCircle className="mr-1.5 h-3 w-3" strokeWidth={2} />
                        Ampliación Rechazada
                      </Badge>
                    )}
                  </div>
                )}

                {/* Lógica para el Encargado */}
                {userIsEncargado && cronograma.estado_ampliacion === 'SOLICITADA' && (
                  <div className="p-5 bg-purple-50/60 backdrop-blur-sm rounded-[14px] border border-purple-200/40 space-y-4">
                    <h4 className="font-bold text-purple-900 text-[15px]">Solicitud de Ampliación Pendiente</h4>
                    <blockquote className="text-[13px] border-l-[3px] border-purple-400 pl-3.5 italic text-purple-700 leading-relaxed">
                      {decodeEntities(cronograma.justificacion_ampliacion)}
                    </blockquote>
                    <div className="flex gap-3">
                      <Button
                        size="sm"
                        onClick={() => handleApproveExtension('APROBADA')}
                        className="bg-gradient-to-b from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 h-[40px] rounded-[10px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold"
                      >
                        Aprobar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleApproveExtension('RECHAZADA')}
                        className="h-[40px] rounded-[10px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold"
                      >
                        Rechazar
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Card Informe de Rechazo - Estilo iOS Red */}
          {denuncia.estado === 'rechazada' && (
            <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(239,68,68,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-right-2 duration-500">
              <CardHeader className="bg-gradient-to-br from-red-50/60 via-orange-50/40 to-red-50/60 backdrop-blur-xl border-b border-red-200/30 py-6 px-7">
                <CardTitle className="text-red-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
                  <XCircle className="h-5 w-5" strokeWidth={1.8} />
                  <span>Informe de Rechazo</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-7">
                {denuncia.motivo_rechazo ? (
                  <div className="text-center space-y-4">
                     <Button
                      onClick={() => setIsRechazoDialogOpen(true)}
                      className="w-full bg-gradient-to-b from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                    >
                      <FileText className="mr-2 h-4 w-4" strokeWidth={2} />
                      Ver justificación
                    </Button>
                    <p className="text-[12px] text-red-700/70">
                      La denuncia fue rechazada. Haz clic para ver la justificación.
                    </p>
                  </div>
                ) : (
                  <div className="text-center space-y-4">
                    <div className="p-5 bg-red-100/40 backdrop-blur-sm rounded-[18px] mx-auto inline-block">
                      <AlertCircle className="h-12 w-12 text-red-500" strokeWidth={1.5} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-red-900 font-bold text-[15px]">Informe Pendiente</p>
                      <p className="text-[13px] text-red-700/70 leading-relaxed">
                        La denuncia fue rechazada. Es necesario redactar el informe de justificación.
                      </p>
                    </div>
                    {userIsTecnico && (
                      <Button className="w-full bg-gradient-to-b from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold" asChild>
                        <Link href={`/dashboard/denuncia/${denuncia.id}/rechazo`}>
                          <FileText className="mr-2 h-4 w-4" strokeWidth={2} />
                          Redactar Informe de Rechazo
                        </Link>
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Card Informe Final - Estilo iOS Emerald */}
          <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-right-2 duration-500">
            <CardHeader className="bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-emerald-50/60 backdrop-blur-xl border-b border-emerald-200/30 py-6 px-7">
              <CardTitle className="text-emerald-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
                <TrendingUp className="h-5 w-5" strokeWidth={1.8} />
                <span>Informe Final</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-7 space-y-4">
              <p className="text-[14px] text-emerald-700/80 leading-relaxed">
                Una vez completada la investigación, redacta el informe final del caso.
              </p>

              <Button
                className="w-full bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                disabled={
                  (!informe && !userIsTecnico) ||
                  (denuncia.estado !== 'rechazada' &&
                  !(denuncia.estado === 'admitida' && isCronogramaApproved) &&
                  !(denuncia.estado === 'admitida' && isDenunciaAntigua))
                }
                onClick={() => {
                  router.push(
                    informe
                      ? `/dashboard/denuncia/${denuncia.id}/informe/ver`
                      : `/dashboard/denuncia/${denuncia.id}/informe`
                  );
                }}
              >
                {informe ? (
                  <>
                    <FileText className="mr-2 h-4 w-4" strokeWidth={2} />
                    Ver Informe Final
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" strokeWidth={2} />
                    Redactar Informe
                  </>
                )}
              </Button>

              {informe && (
                <p className="text-[12px] text-emerald-600/70 text-center font-medium">
                  Creado el: {new Date(informe.fecha_creacion).toLocaleDateString()}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Card Involucrados - Estilo iOS Slate */}
          <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(100,116,139,0.06)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-right-2 duration-500">
            <CardHeader className="bg-gradient-to-br from-slate-50/60 via-gray-50/40 to-slate-50/60 backdrop-blur-xl border-b border-slate-200/30 py-6 px-7">
              <CardTitle className="text-slate-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
                <Users className="h-5 w-5" strokeWidth={1.8} />
                <span>Involucrados</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-7 space-y-6">
              <div>
                <h3 className="font-bold text-slate-800 mb-3.5 flex items-center gap-2 text-[15px]">
                  <User className="h-4 w-4" strokeWidth={2} />
                  <span>Denunciante(s)</span>
                </h3>
                {denuncia.denunciantes.length > 0 ? (
                  <div className="space-y-2.5">
                    {denuncia.denunciantes.map((persona, index) => (
                      <div key={index} className="flex items-center gap-2.5 p-3 rounded-[12px] bg-slate-50/60 backdrop-blur-sm border border-slate-200/30">
                        <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm shrink-0"></div>
                        <div className="min-w-0">
                          <span className="block text-[14px] text-slate-700 font-medium">{decodeEntities(persona.nombre)}</span>
                          {persona.ci && (
                            <span className="block text-[12px] text-slate-500">CI: {decodeEntities(persona.ci)}</span>
                          )}
                          {persona.contacto && (
                            <span className="block text-[12px] text-slate-500">Contacto: {decodeEntities(persona.contacto)}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[13px] text-slate-500 italic pl-1">No se especificaron denunciantes.</p>
                )}
              </div>

              <Separator className="bg-slate-300/30" />

              <div>
                <h3 className="font-bold text-slate-800 mb-3.5 flex items-center gap-2 text-[15px]">
                  <Shield className="h-4 w-4" strokeWidth={2} />
                  <span>Denunciado(s)</span>
                </h3>
                {denuncia.denunciados.length > 0 ? (
                  <div className="space-y-2.5">
                    {denuncia.denunciados.map((persona, index) => (
                      <div key={index} className="flex items-center gap-2.5 p-3 rounded-[12px] bg-slate-50/60 backdrop-blur-sm border border-slate-200/30">
                        <div className="w-2 h-2 bg-red-500 rounded-full shadow-sm shrink-0"></div>
                        <div className="min-w-0">
                          <span className="block text-[14px] text-slate-700 font-medium">{decodeEntities(persona.nombre)}</span>
                          {persona.cargo && (
                            <span className="block text-[12px] text-slate-500">Cargo: {decodeEntities(persona.cargo)}</span>
                          )}
                          {persona.dependencia && (
                            <span className="block text-[12px] text-slate-500">Dependencia: {decodeEntities(persona.dependencia)}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[13px] text-slate-500 italic pl-1">No se especificaron denunciados.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Dialog Rechazo - Estilo iOS */}
      <Dialog open={isRechazoDialogOpen} onOpenChange={setIsRechazoDialogOpen}>
        <DialogContent className="max-w-2xl border-white/40 bg-white/95 backdrop-blur-2xl rounded-[20px] shadow-[0_8px_32px_rgba(239,68,68,0.15)]">
          <DialogHeader>
            <DialogTitle className="text-red-900 flex items-center gap-2.5 text-[20px] font-bold">
              <XCircle className="h-5 w-5" strokeWidth={1.8} />
              <span>Justificación del Rechazo</span>
            </DialogTitle>
            <DialogDescription className="text-red-700/70 text-[14px] mt-2">
              A continuación se detalla el motivo por el cual la denuncia fue rechazada.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-5 border border-red-200/40 rounded-[14px] bg-red-50/40 backdrop-blur-sm max-h-[60vh] overflow-y-auto">
              <p className="text-[14px] text-red-900 whitespace-pre-wrap break-all leading-relaxed">
                {decodeEntities(denuncia?.motivo_rechazo)}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRechazoDialogOpen(false)} className="h-[42px] rounded-[10px] px-5 text-[14px] font-semibold">
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Ampliación - Estilo iOS */}
      <Dialog open={isExtensionDialogOpen} onOpenChange={setIsExtensionDialogOpen}>
        <DialogContent className="sm:max-w-[425px] border-white/40 bg-white/95 backdrop-blur-2xl rounded-[20px] shadow-[0_8px_32px_rgba(147,51,234,0.15)]">
          <DialogHeader>
            <DialogTitle className="text-purple-900 flex items-center gap-2.5 text-[20px] font-bold">
              <Calendar className="h-5 w-5" strokeWidth={1.8} />
              <span>Solicitar Ampliación de Plazo</span>
            </DialogTitle>
            <DialogDescription className="text-purple-700/70 text-[14px] mt-2">
              Justifica por qué necesitas una ampliación de 5 días hábiles. Esta acción solo se puede realizar una vez.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequestExtension} className="space-y-5 py-4">
            <Textarea
              placeholder="Escribe tu justificación aquí..."
              value={justificacionAmplacion}
              onChange={(e) => setJustificacionAmplacion(e.target.value)}
              required
              className="min-h-[100px] bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] placeholder:text-purple-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-purple-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-purple-400/50 resize-vertical"
            />
            <DialogFooter>
              <Button type="submit" className="bg-gradient-to-b from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 h-[48px] rounded-[12px] px-6 shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold">
                Enviar Solicitud
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}