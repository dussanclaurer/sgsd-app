// app/dashboard/denuncia/[id]/page.tsx

"use client";

import { useState, useEffect, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  motivo_rechazo: string | null;
  denunciantes: { nombre: string }[];
  denunciados: { nombre: string }[];
}

interface Evidencia {
  id: string;
  url_archivo: string;
  nombre_archivo: string;
  descripcion: string;
  fecha_subida: string;
}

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
}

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
  const [denuncia, setDenuncia] = useState<DenunciaDetalle | null>(null);
  const [evidencias, setEvidencias] = useState<Evidencia[]>([]);
  const [informe, setInforme] = useState<InformeFinal | null>(null);
  const [cronograma, setCronograma] = useState<Cronograma | null>(null);
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExtensionDialogOpen, setIsExtensionDialogOpen] = useState(false);
  const [isRechazoDialogOpen, setIsRechazoDialogOpen] = useState(false);
  const [justificacionAmplacion, setJustificacionAmplacion] = useState('');

  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/login');
        return;
      }

      try {
        const response = await fetch(`/api/denuncias/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        const cronogramaRes = await fetch(`/api/denuncias/${id}/cronograma`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (cronogramaRes.ok) {
          const cronogramaData = await cronogramaRes.json();
          setCronograma(cronogramaData);
        }

        if (!response.ok) throw new Error('No se pudo cargar la denuncia.');
        const denunciaData = await response.json();
        setDenuncia(denunciaData);

        if (denunciaData.estado === 'admitida' || denunciaData.estado === 'rechazada') {
          const evidenciasRes = await fetch(`/api/denuncias/${id}/evidencias`, {
            headers: { 'Authorization': `Bearer ${token}` },
          });
          if (!evidenciasRes.ok) throw new Error('No se pudieron cargar las evidencias.');
          const evidenciasData = await evidenciasRes.json();
          setEvidencias(evidenciasData);

          const informeRes = await fetch(`/api/denuncias/${id}/informe`, {
            headers: { 'Authorization': `Bearer ${token}` },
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

  const handleUpdateState = async (newState: 'admitida' | 'rechazada') => {
    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/denuncias/${id}/estado`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ estado: newState }),
      });

      if (!response.ok) {
        throw new Error('No se pudo actualizar el estado.');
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

    const token = localStorage.getItem('authToken');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('description', description);

    try {
      const response = await fetch(`/api/denuncias/${id}/evidencias`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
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

  const handleCreateCronograma = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const descripcion = formData.get('descripcion_actividades') as string;

    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ descripcion_actividades: descripcion }),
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
    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma/estado`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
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

    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ descripcion_actividades: descripcion }),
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
    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma/solicitar-ampliacion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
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
    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/denuncias/${id}/cronograma/aprobar-ampliacion`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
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
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-green-50/30 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-green-700 font-medium">Cargando denuncia...</p>
        </div>
      </div>
    );
  }



  if (!denuncia) return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-green-50/30 flex items-center justify-center">
      <Card className="border-red-200 shadow-lg">
        <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 border-b border-red-200 text-center">
          <CardTitle className="text-red-900">Denuncia no encontrada</CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center">
          <p className="text-red-700 mb-4">La denuncia solicitada no existe o no tienes acceso.</p>
          <Button onClick={() => router.push('/dashboard')} className="bg-red-600 hover:bg-red-700">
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-green-50/30">
      {/* Header Mejorado */}
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <Button variant="outline" onClick={() => router.push('/dashboard')} className="border-green-300 text-green-700 hover:bg-green-50 flex items-center space-x-2">
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al Dashboard</span>
          </Button>

          <div className="flex items-center space-x-4">
            <div className="text-center">
              <h1 className="text-xl font-bold bg-gradient-to-r from-green-700 to-emerald-800 bg-clip-text text-transparent">
                {denuncia.codigo_denuncia}
              </h1>
              <p className="text-sm text-green-700/70">Detalle de Denuncia</p>
            </div>

            <Badge
              variant={getStatusVariant(denuncia.estado)}
              className="flex items-center space-x-1 px-3 py-1 text-sm"
            >
              {getStatusIcon(denuncia.estado)}
              <span className="capitalize">{denuncia.estado.replace('_', ' ')}</span>
            </Badge>
          </div>
        </div>
      </header>

      <main className="container grid md:grid-cols-3 gap-8 p-4 md:p-6">
        {/* Columna Izquierda: Pestañas de Proceso */}
        <div className="md:col-span-2 space-y-8">
          {/* Tarjeta de Información del Caso */}
          <Card className="border-green-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200">
              <CardTitle className="text-green-900 flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Información del Caso</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              <div className="space-y-3">
                <h3 className="font-semibold text-green-800">Relato de los Hechos</h3>
                <div className="p-4 border border-green-100 rounded-lg bg-green-50/30">
                  <p className="whitespace-pre-wrap break-words text-green-900/80">{denuncia.relato_hechos}</p>
                </div>
              </div>

              <Separator className="bg-green-200" />

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h3 className="font-semibold text-green-800">Tipo de Falta</h3>
                  <Badge variant="outline" className="border-green-300 text-green-700 capitalize">
                    {denuncia.falta}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <h3 className="font-semibold text-green-800">Fecha de Creación</h3>
                  <p className="text-sm text-green-700/80">
                    {new Date(
                      denuncia.fecha_creacion_personalizada || denuncia.fecha_creacion
                    ).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tarjeta de Acciones Iniciales */}
          {denuncia.estado === 'observacion' && userIsTecnico && (
            <Card className="border-amber-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200">
                <CardTitle className="text-amber-900 flex items-center space-x-2">
                  <AlertTriangle className="h-5 w-5" />
                  <span>Acciones Pendientes</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <Button
                    onClick={() => handleUpdateState('admitida')}
                    className="bg-green-600 hover:bg-green-700 flex-1"
                  >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Admitir Denuncia
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleUpdateState('rechazada')}
                    className="flex-1"
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Rechazar Denuncia
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sistema de Pestañas para denuncias admitidas */}
          {denuncia.estado === 'admitida' && (
            <Card className="border-blue-200 shadow-lg">
              <CardContent className="p-0">
                {!isDenunciaAntigua && denuncia.estado === 'admitida' && (
                  <Tabs defaultValue="planificacion" className="w-full">
                    <TabsList className="grid w-full grid-cols-2 bg-blue-50/50 p-2">
                      <TabsTrigger
                        value="planificacion"
                        className="flex items-center space-x-2 data-[state=active]:bg-blue-100 data-[state=active]:text-blue-900"
                      >
                        <Calendar className="h-4 w-4" />
                        <span>1. Planificación</span>
                      </TabsTrigger>
                      <TabsTrigger
                        value="evidencias"
                        disabled={!isCronogramaApproved}
                        className="flex items-center space-x-2 data-[state=active]:bg-blue-100 data-[state=active]:text-blue-900"
                      >
                        <FileCheck className="h-4 w-4" />
                        <span>2. Gestión de Evidencias</span>
                      </TabsTrigger>
                    </TabsList>

                    {/* Contenido Pestaña 1: Planificación */}
                    <TabsContent value="planificacion" className="p-6 space-y-6">
                      <div className="space-y-2">
                        <CardTitle className="text-blue-900">Planificación y Cronograma</CardTitle>
                        <CardDescription className="text-blue-700/80">
                          Pasos a seguir según el Art. 27 del procedimiento.
                        </CardDescription>
                      </div>

                      {/* Estado: Sin cronograma - Técnico puede crear */}
                      {!cronograma && userIsTecnico && (
                        <form onSubmit={handleCreateCronograma} className="space-y-4">
                          <div className="space-y-4">
                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                              <div className="flex items-start space-x-3">
                                <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                                <div>
                                  <h4 className="font-medium text-blue-800">Elaborar Cronograma</h4>
                                  <p className="text-sm text-blue-600 mt-1">
                                    La denuncia ha sido admitida. Elabora el cronograma de trabajo para la aprobación del Encargado.
                                  </p>
                                </div>
                              </div>
                            </div>

                            <Textarea
                              name="descripcion_actividades"
                              placeholder="Detalla las actividades a realizar, plazos y responsables..."
                              required
                              className="min-h-[120px] border-blue-200 focus:border-blue-500 focus:ring-blue-500"
                            />
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                              <FileText className="mr-2 h-4 w-4" />
                              Enviar Cronograma para Aprobación
                            </Button>
                          </div>
                        </form>
                      )}

                      {/* Estado: Sin cronograma - Encargado espera */}
                      {!cronograma && userIsEncargado && (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <Clock className="h-16 w-16 text-blue-400 mb-4" />
                          <p className="text-blue-700 font-medium">Esperando elaboración del cronograma</p>
                          <p className="text-blue-600/70 text-sm mt-2">
                            El técnico debe elaborar el cronograma de actividades para esta denuncia.
                          </p>
                        </div>
                      )}

                      {/* Estados del cronograma (PENDIENTE, APROBADO, RECHAZADO) */}
                      {cronograma && (
                        <div className="space-y-6">
                          {/* Estado: Cronograma PENDIENTE */}
                          {cronograma.estado === 'PENDIENTE' && (
                            <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                <h3 className="font-semibold text-blue-900">Cronograma en Revisión</h3>
                                <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-200">
                                  <Clock className="mr-1 h-3 w-3" />
                                  Pendiente
                                </Badge>
                              </div>

                              <div className="p-4 border border-amber-200 rounded-lg bg-amber-50/30">
                                <p className="text-sm whitespace-pre-wrap break-words text-amber-900">
                                  {cronograma.descripcion_actividades}
                                </p>
                              </div>

                              {userIsEncargado && (
                                <div className="flex gap-4 pt-4">
                                  <Button
                                    onClick={() => handleUpdateCronogramaStatus('APROBADO')}
                                    className="bg-green-600 hover:bg-green-700"
                                  >
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                    Aprobar
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    onClick={() => handleUpdateCronogramaStatus('RECHAZADO')}
                                  >
                                    <XCircle className="mr-2 h-4 w-4" />
                                    Rechazar
                                  </Button>
                                </div>
                              )}

                              {userIsTecnico && (
                                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                  <p className="text-sm text-blue-600">
                                    El cronograma está en revisión por el encargado. Serás notificado una vez se tome una decisión.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Estado: Cronograma APROBADO */}
                          {cronograma.estado === 'APROBADO' && (
                            <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                <h3 className="font-semibold text-green-900">Cronograma Aprobado</h3>
                                <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                                  <CheckCircle className="mr-1 h-3 w-3" />
                                  Aprobado
                                </Badge>
                              </div>

                              <div className="p-4 border border-green-200 rounded-lg bg-green-50/30">
                                <p className="text-sm whitespace-pre-wrap break-words text-green-900">
                                  {cronograma.descripcion_actividades}
                                </p>
                              </div>

                              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                                <div className="flex items-start space-x-3">
                                  <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                                  <div>
                                    <h4 className="font-medium text-green-800">Próximos pasos</h4>
                                    <p className="text-sm text-green-600 mt-1">
                                      El cronograma ha sido aprobado. Procede con la ejecución de las actividades según lo planificado.
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {cronograma.fecha_aprobacion && (
                                <p className="text-sm text-green-700/70">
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
                            <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                <h3 className="font-semibold text-red-900">Cronograma Observado</h3>
                                <Badge variant="destructive">
                                  <XCircle className="mr-1 h-3 w-3" />
                                  Rechazado
                                </Badge>
                              </div>

                              {userIsTecnico ? (
                                <form onSubmit={handleResubmitCronograma} className="space-y-4">
                                  <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                                    <div className="flex items-start space-x-3">
                                      <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                                      <div>
                                        <h4 className="font-medium text-amber-800">Correcciones requeridas</h4>
                                        <p className="text-sm text-amber-600 mt-1">
                                          El cronograma fue observado. Realiza las correcciones necesarias y reenvíalo para su aprobación.
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                  <Textarea
                                    name="descripcion_actividades"
                                    defaultValue={cronograma.descripcion_actividades}
                                    required
                                    className="min-h-[120px] border-amber-200 focus:border-amber-500 focus:ring-amber-500"
                                  />
                                  <Button type="submit" className="bg-amber-600 hover:bg-amber-700">
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    Reenviar Cronograma
                                  </Button>
                                </form>
                              ) : (
                                <div className="space-y-3">
                                  <div className="p-4 border border-amber-200 rounded-lg bg-amber-50/30">
                                    <p className="text-sm whitespace-pre-wrap break-words text-amber-900">
                                      {cronograma.descripcion_actividades}
                                    </p>
                                  </div>
                                  <p className="text-sm text-amber-700/70">
                                    El técnico debe realizar las correcciones y reenviar el cronograma.
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </TabsContent>

                    {/* Contenido Pestaña 2: Evidencias */}
                    <TabsContent value="evidencias" className="p-6 space-y-6">
                      <div className="space-y-2">
                        <CardTitle className="text-blue-900">Gestión de Evidencias</CardTitle>
                        <CardDescription className="text-blue-700/80">
                          Sube y gestiona las evidencias relacionadas con la investigación.
                        </CardDescription>
                      </div>

                      <form onSubmit={handleEvidenceSubmit} className="space-y-4 p-4 border border-blue-200 rounded-lg bg-blue-50/30">
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <Upload className="h-4 w-4 text-blue-600" />
                            <label className="text-sm font-medium text-blue-800">Subir Nueva Evidencia</label>
                          </div>
                          <Input
                            type="file"
                            onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                            required
                            className="border-blue-200 focus:border-blue-500 focus:ring-blue-500"
                          />
                          <Textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Breve descripción de la evidencia..."
                            className="border-blue-200 focus:border-blue-500 focus:ring-blue-500"
                          />
                          <Button type="submit" className="bg-blue-600 hover:bg-blue-700 self-end">
                            <Upload className="mr-2 h-4 w-4" />
                            Subir Evidencia
                          </Button>
                        </div>
                      </form>

                      <Separator className="bg-blue-200" />

                      <div className="space-y-4">
                        <h4 className="font-semibold text-blue-900">Evidencias Subidas</h4>
                        {evidencias.length > 0 ? (
                          <div className="space-y-3">
                            {evidencias.map((ev) => (
                              <Card key={ev.id} className="border-blue-100 hover:border-blue-300 transition-colors">
                                <CardContent className="p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-5 w-5 text-blue-600" />
                                      <div>
                                        <a
                                          href={ev.url_archivo}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-blue-700 hover:text-blue-900 hover:underline font-medium"
                                        >
                                          {ev.nombre_archivo}
                                        </a>
                                        <p className="text-sm text-blue-600/70">{ev.descripcion}</p>
                                      </div>
                                    </div>
                                    <Button variant="outline" size="sm" asChild className="border-blue-300">
                                      <a href={ev.url_archivo} download target="_blank" rel="noopener noreferrer">
                                        <Download className="h-4 w-4" />
                                      </a>
                                    </Button>
                                  </div>
                                  <p className="text-xs text-blue-500/60 mt-2">
                                    Subido el: {new Date(ev.fecha_subida).toLocaleDateString()}
                                  </p>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-blue-600/60">
                            <FileText className="h-12 w-12 mx-auto mb-4 opacity-40" />
                            <p className="font-medium">Aún no se han cargado evidencias</p>
                            <p className="text-sm">Sube la primera evidencia usando el formulario superior</p>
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
            <Card className="border-blue-200">
              <CardContent className="p-6 space-y-6">
                <div className="space-y-2">
                  <CardTitle className="text-blue-900">Gestión Documental</CardTitle>
                  <CardDescription className="text-blue-700/80">
                    Sube los archivos escaneados correspondientes a esta denuncia antigua.
                  </CardDescription>
                </div>

                <form onSubmit={handleEvidenceSubmit} className="space-y-4 p-4 border border-blue-200 rounded-lg bg-blue-50/30">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Upload className="h-4 w-4 text-blue-600" />
                      <label className="text-sm font-medium text-blue-800">Subir Nuevo Documento</label>
                    </div>
                    <Input
                      type="file"
                      onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                      required
                      className="border-blue-200 focus:border-blue-500 focus:ring-blue-500"
                    />
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe el documento (ej: Relato de Hechos, Evidencia, etc.)"
                      className="border-blue-200 focus:border-blue-500 focus:ring-blue-500"
                    />
                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700 self-end">
                      <Upload className="mr-2 h-4 w-4" />
                      Subir Documento
                    </Button>
                  </div>
                </form>

                <Separator className="bg-blue-200" />

                <div className="space-y-4">
                  <h4 className="font-semibold text-blue-900">Documentos Subidos</h4>
                  {evidencias.length > 0 ? (
                    <div className="space-y-3">
                      {evidencias.map((ev) => (
                        <Card key={ev.id} className="border-blue-100 hover:border-blue-300 transition-colors">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-5 w-5 text-blue-600" />
                                <div>
                                  <a href={ev.url_archivo} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:text-blue-900 hover:underline font-medium">
                                    {ev.nombre_archivo}
                                  </a>
                                  <p className="text-sm text-blue-600/70">{ev.descripcion}</p>
                                </div>
                              </div>
                              <Button variant="outline" size="sm" asChild className="border-blue-300">
                                <a href={ev.url_archivo} download target="_blank" rel="noopener noreferrer">
                                  <Download className="h-4 w-4" />
                                </a>
                              </Button>
                            </div>
                            <p className="text-xs text-blue-500/60 mt-2">
                              Subido el: {new Date(ev.fecha_subida).toLocaleDateString()}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-blue-600/60">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-40" />
                      <p className="font-medium">Aún no se han cargado documentos</p>
                      <p className="text-sm">Sube el primer documento usando el formulario superior</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Columna Derecha: Información y Acciones Finales */}
        <div className="space-y-8">
          {/* Tarjeta de Plazos */}
          {!isDenunciaAntigua && isCronogramaApproved && (
            <Card className="border-purple-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-violet-50 border-b border-purple-200">
                <CardTitle className="text-purple-900 flex items-center space-x-2">
                  <Calendar className="h-5 w-5" />
                  <span>Plazos Clave</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="text-center">
                  <h4 className="font-semibold text-purple-800 mb-2">Fecha Límite para Informe</h4>
                  <p className={`text-xl font-bold ${cronograma.fecha_limite_final ? 'text-purple-600' : 'text-green-600'}`}>
                    {new Date(cronograma.fecha_limite_final ?? cronograma.fecha_limite_inicial ?? '').toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                  {cronograma.fecha_limite_final && (
                    <Badge variant="outline" className="border-purple-300 text-purple-700 mt-2">
                      Plazo Ampliado
                    </Badge>
                  )}
                </div>

                <Separator className="bg-purple-200" />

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
                              className="w-full bg-purple-600 hover:bg-purple-700"
                            >
                              Solicitar Ampliación de Plazo
                            </Button>
                          );
                        }
                      }
                      return null;
                    })()}

                    {cronograma.estado_ampliacion === 'SOLICITADA' && (
                      <Badge variant="secondary" className="w-full justify-center bg-amber-100 text-amber-800 border-amber-200">
                        <Clock className="mr-1 h-3 w-3" />
                        Solicitud de Ampliación Enviada
                      </Badge>
                    )}
                    {cronograma.estado_ampliacion === 'APROBADA' && (
                      <Badge variant="outline" className="w-full justify-center bg-green-100 text-green-800 border-green-200">
                        <CheckCircle className="mr-1 h-3 w-3" />
                        Ampliación Aprobada
                      </Badge>
                    )}
                    {cronograma.estado_ampliacion === 'RECHAZADA' && (
                      <Badge variant="destructive" className="w-full justify-center">
                        <XCircle className="mr-1 h-3 w-3" />
                        Ampliación Rechazada
                      </Badge>
                    )}
                  </div>
                )}

                {/* Lógica para el Encargado */}
                {userIsEncargado && cronograma.estado_ampliacion === 'SOLICITADA' && (
                  <div className="p-4 bg-purple-50 rounded-lg border border-purple-200 space-y-4">
                    <h4 className="font-semibold text-purple-800">Solicitud de Ampliación Pendiente</h4>
                    <blockquote className="text-sm border-l-4 border-purple-400 pl-3 italic text-purple-700">
                      {cronograma.justificacion_ampliacion}
                    </blockquote>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleApproveExtension('APROBADA')}
                        className="bg-green-600 hover:bg-green-700 flex-1"
                      >
                        Aprobar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleApproveExtension('RECHAZADA')}
                        className="flex-1"
                      >
                        Rechazar
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Tarjeta para el Informe de Rechazo */}
          {denuncia.estado === 'rechazada' && (
            <Card className="border-red-200 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 border-b border-red-200">
                <CardTitle className="text-red-900 flex items-center space-x-2">
                  <XCircle className="h-5 w-5" />
                  <span>Informe de Rechazo</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {denuncia.motivo_rechazo ? (
                  <div className="text-center space-y-4">
                     <Button
                      onClick={() => setIsRechazoDialogOpen(true)}
                      className="w-full bg-red-600 hover:bg-red-700"
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      Ver justificación
                    </Button>
                    <p className="text-xs text-red-700/70">
                      La denuncia fue rechazada. Haz clic para ver la justificación.
                    </p>
                  </div>
                ) : (
                  <div className="text-center space-y-4">
                    <AlertCircle className="h-12 w-12 text-red-400 mx-auto" />
                    <div className="space-y-2">
                      <p className="text-red-800 font-medium">Informe Pendiente</p>
                      <p className="text-sm text-red-700/70">
                        La denuncia fue rechazada. Es necesario redactar el informe de justificación.
                      </p>
                    </div>
                    <Button className="w-full bg-red-600 hover:bg-red-700" asChild>
                      <Link href={`/dashboard/denuncia/${denuncia.id}/rechazo`}>
                        <FileText className="mr-2 h-4 w-4" />
                        Redactar Informe de Rechazo
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Tarjeta de Informe Final */}
          <Card className="border-emerald-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200">
              <CardTitle className="text-emerald-900 flex items-center space-x-2">
                <TrendingUp className="h-5 w-5" />
                <span>Informe Final</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-sm text-emerald-700/80">
                Una vez completada la investigación, redacta el informe final del caso.
              </p>

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                disabled={
                  denuncia.estado !== 'rechazada' &&
                  !(denuncia.estado === 'admitida' && isCronogramaApproved) &&
                  !(denuncia.estado === 'admitida' && isDenunciaAntigua)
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
                    <FileText className="mr-2 h-4 w-4" />
                    Ver Informe Final
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Redactar Informe
                  </>
                )}
              </Button>

              {informe && (
                <p className="text-xs text-emerald-600/70 text-center">
                  Creado el: {new Date(informe.fecha_creacion).toLocaleDateString()}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Tarjeta de Involucrados */}
          <Card className="border-slate-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-slate-50 to-gray-50 border-b border-slate-200">
              <CardTitle className="text-slate-900 flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>Involucrados</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div>
                <h3 className="font-semibold text-slate-800 mb-3 flex items-center space-x-2">
                  <User className="h-4 w-4" />
                  <span>Denunciante(s)</span>
                </h3>
                {denuncia.denunciantes.length > 0 ? (
                  <div className="space-y-2">
                    {denuncia.denunciantes.map((persona, index) => (
                      <div key={index} className="flex items-center space-x-2 p-2 rounded-lg bg-slate-50">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">{persona.nombre}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">No se especificaron denunciantes.</p>
                )}
              </div>

              <Separator className="bg-slate-200" />

              <div>
                <h3 className="font-semibold text-slate-800 mb-3 flex items-center space-x-2">
                  <Shield className="h-4 w-4" />
                  <span>Denunciado(s)</span>
                </h3>
                {denuncia.denunciados.length > 0 ? (
                  <div className="space-y-2">
                    {denuncia.denunciados.map((persona, index) => (
                      <div key={index} className="flex items-center space-x-2 p-2 rounded-lg bg-slate-50">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-sm text-slate-700">{persona.nombre}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">No se especificaron denunciados.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Dialog para Justificación de Rechazo */}
      <Dialog open={isRechazoDialogOpen} onOpenChange={setIsRechazoDialogOpen}>
        <DialogContent className="max-w-2xl border-red-200">
          <DialogHeader>
            <DialogTitle className="text-red-900 flex items-center space-x-2">
              <XCircle className="h-5 w-5" />
              <span>Justificación del Rechazo</span>
            </DialogTitle>
            <DialogDescription className="text-red-700/80">
              A continuación se detalla el motivo por el cual la denuncia fue rechazada.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-4 border border-red-200 rounded-lg bg-red-50/30 max-h-[60vh] overflow-y-auto">
              <p className="text-sm text-red-900 whitespace-pre-wrap break-all">
                {denuncia?.motivo_rechazo}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRechazoDialogOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog para Ampliación de Plazo */}
      <Dialog open={isExtensionDialogOpen} onOpenChange={setIsExtensionDialogOpen}>
        <DialogContent className="sm:max-w-[425px] border-purple-200">
          <DialogHeader>
            <DialogTitle className="text-purple-900 flex items-center space-x-2">
              <Calendar className="h-5 w-5" />
              <span>Solicitar Ampliación de Plazo</span>
            </DialogTitle>
            <DialogDescription className="text-purple-700/80">
              Justifica por qué necesitas una ampliación de 5 días hábiles. Esta acción solo se puede realizar una vez.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequestExtension} className="space-y-4 py-4">
            <Textarea
              placeholder="Escribe tu justificación aquí..."
              value={justificacionAmplacion}
              onChange={(e) => setJustificacionAmplacion(e.target.value)}
              required
              className="min-h-[100px] border-purple-200 focus:border-purple-500 focus:ring-purple-500"
            />
            <DialogFooter>
              <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
                Enviar Solicitud
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}