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

import { Clock, CheckCircle, XCircle, FileText, RefreshCw, AlertCircle, Info } from 'lucide-react';

interface DenunciaDetalle {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  relato_hechos: string;
  fecha_creacion: string;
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
  const [error, setError] = useState<string | null>(null);
  const [isExtensionDialogOpen, setIsExtensionDialogOpen] = useState(false);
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

        if (denunciaData.estado === 'admitida') {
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
      case 'admitida':
        return 'default';
      case 'rechazada':
        return 'destructive';
      case 'observacion':
      default:
        return 'secondary';
    }
  };

  if (isLoading || isAuthLoading) return <div className="flex justify-center items-center h-screen"><p>Cargando...</p></div>;
  if (!denuncia) return <p className="text-center py-10">Denuncia no encontrada.</p>;

  const isCronogramaApproved = cronograma?.estado === 'APROBADO';
  const userIsTecnico = user?.rol === 'tecnico_control';
  const userIsEncargado = user?.rol === 'encargado_fiscalizacion';


  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <Button variant="outline" asChild>
            <Link href="/dashboard">← Volver al Dashboard</Link>
          </Button>
          <h1 className="text-xl font-bold text-center">{denuncia.codigo_denuncia}</h1>
          <Badge variant={getStatusVariant(denuncia.estado) as "default" | "destructive" | "secondary" | "outline" | null | undefined} className="text-sm">
            {denuncia.estado.replace('_', ' ')}
          </Badge>
        </div>
      </header>

      <main className="container grid md:grid-cols-3 gap-8 p-4 md:p-6">
        {/* Columna Izquierda: Pestañas de Proceso */}
        <div className="md:col-span-2 space-y-8">
          {/* Tarjeta de Información del Caso */}
          <Card>
            <CardHeader><CardTitle>Información del Caso</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold">Relato de los Hechos</h3>
                <p className="whitespace-pre-wrap break-words">{denuncia.relato_hechos}</p>
              </div>
              <Separator />
              <div>
                <h3 className="font-semibold">Tipo de Falta</h3>
                <p className="text-sm capitalize text-muted-foreground">{denuncia.falta}</p>
              </div>
            </CardContent>
          </Card>
          {/* Tarjeta de Acciones Iniciales */}
          {denuncia.estado === 'observacion' && userIsTecnico && (
            <Card>
              <CardHeader><CardTitle>Acciones Pendientes</CardTitle></CardHeader>
              <CardContent className="flex gap-4">
                <Button onClick={() => handleUpdateState('admitida')}>Admitir Denuncia</Button>
                <Button variant="destructive" onClick={() => handleUpdateState('rechazada')}>Rechazar Denuncia</Button>
              </CardContent>
            </Card>
          )}

          {/* Sistema de Pestañas para denuncias admitidas */}
          {denuncia.estado === 'admitida' && (
            <Tabs defaultValue="planificacion" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="planificacion">1. Planificación</TabsTrigger>
                <TabsTrigger value="evidencias" disabled={!isCronogramaApproved}>2. Gestión de Evidencias</TabsTrigger>
              </TabsList>

              {/* Contenido Pestaña 1: Planificación */}
              <TabsContent value="planificacion">
                <Card>
                  <CardHeader>
                    <CardTitle>Planificación y Cronograma</CardTitle>
                    <CardDescription>Pasos a seguir según el Art. 27 del procedimiento.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* Estado: Sin cronograma - Técnico puede crear */}
                    {!cronograma && userIsTecnico && (
                      <form onSubmit={handleCreateCronograma} className="space-y-4">
                        <div className="space-y-2">
                          <p className="text-sm text-muted-foreground">
                            La denuncia ha sido admitida. Elabora el cronograma de trabajo para la aprobación del Encargado.
                          </p>
                          <Textarea
                            name="descripcion_actividades"
                            placeholder="Detalla las actividades a realizar, plazos y responsables..."
                            required
                            className="min-h-[120px]"
                          />
                          <Button type="submit" className="mt-2">
                            <FileText className="mr-2 h-4 w-4" />
                            Enviar Cronograma para Aprobación
                          </Button>
                        </div>
                      </form>
                    )}

                    {/* Estado: Sin cronograma - Encargado espera */}
                    {!cronograma && userIsEncargado && (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <Clock className="h-12 w-12 text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">Esperando elaboración del cronograma por el técnico...</p>
                      </div>
                    )}

                    {/* Estado: Cronograma PENDIENTE de aprobación */}
                    {cronograma?.estado === 'PENDIENTE' && (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="font-semibold">Cronograma en Revisión</h3>
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
                            <Clock className="mr-1 h-3 w-3" />
                            Pendiente
                          </Badge>
                        </div>

                        <div className="p-4 border rounded-md bg-muted/50">
                          <p className="text-sm text-muted-foreground mt-2 whitespace-pre-wrap break-words">{cronograma.descripcion_actividades}</p>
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
                          <p className="text-sm text-muted-foreground">
                            El cronograma está en revisión por el encargado. Serás notificado una vez se tome una decisión.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Estado: Cronograma APROBADO */}
                    {cronograma?.estado === 'APROBADO' && (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="font-semibold">Cronograma Aprobado</h3>
                          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
                            <CheckCircle className="mr-1 h-3 w-3" />
                            Aprobado
                          </Badge>
                        </div>

                        <div className="p-4 border rounded-md bg-green-50">
                          <p className="text-sm p-4 border rounded-md bg-slate-50 whitespace-pre-wrap break-words">{cronograma.descripcion_actividades}</p>
                        </div>

                        <div className="bg-blue-50 p-4 rounded-md border border-blue-200">
                          <div className="flex items-start">
                            <Info className="h-5 w-5 text-blue-600 mr-3 mt-0.5 flex-shrink-0" />
                            <div>
                              <h4 className="font-medium text-blue-800">Próximos pasos</h4>
                              <p className="text-sm text-blue-600 mt-1">
                                El cronograma ha sido aprobado. Procede con la ejecución de las actividades según lo planificado.
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Mostrar fecha de aprobación si existe */}
                        {cronograma.fecha_aprobacion && (
                          <p className="text-sm text-muted-foreground">
                            Aprobado el: {new Date(cronograma.fecha_aprobacion).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Estado: Cronograma RECHAZADO */}
                    {cronograma?.estado === 'RECHAZADO' && (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="font-semibold">Cronograma Observado</h3>
                          <Badge variant="destructive">
                            <XCircle className="mr-1 h-3 w-3" />
                            Rechazado
                          </Badge>
                        </div>

                        {userIsTecnico ? (
                          <form onSubmit={handleResubmitCronograma} className="space-y-4 pt-2">
                            <div className="bg-amber-50 p-4 rounded-md border border-amber-200">
                              <div className="flex items-start">
                                <AlertCircle className="h-5 w-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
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
                              className="min-h-[120px]"
                            />
                            <Button type="submit">
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Reenviar Cronograma
                            </Button>
                          </form>
                        ) : (
                          <div className="space-y-3">
                            <div className="p-4 border rounded-md bg-muted/50">
                              <p className="text-sm p-4 border rounded-md bg-slate-50 whitespace-pre-wrap break-words">{cronograma.descripcion_actividades}</p>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              El técnico debe realizar las correcciones y reenviar el cronograma.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Contenido Pestaña 2: Evidencias */}
              <TabsContent value="evidencias">
                <Card>
                  <CardHeader><CardTitle>Gestión de Evidencias</CardTitle></CardHeader>
                  <CardContent>
                    <form onSubmit={handleEvidenceSubmit} className="flex flex-col gap-4 p-4 border rounded-lg mb-6">
                      <Input type="file" onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)} required />
                      <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Breve descripción de la evidencia" />
                      <Button type="submit" className="self-end">Subir Evidencia</Button>
                    </form>
                    <Separator />
                    <ul className="mt-4 space-y-4">
                      {evidencias.length > 0 ? evidencias.map((ev) => (
                        <li key={ev.id} className="border-b pb-2">
                          <a href={ev.url_archivo} target="_blank" rel="noopener noreferrer" className="text-primary font-semibold hover:underline">{ev.nombre_archivo}</a>
                          <p className="text-sm text-muted-foreground">{ev.descripcion}</p>
                        </li>
                      )) : <p className="text-sm text-muted-foreground">Aún no se han cargado evidencias.</p>}
                    </ul>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </div>

        {/* Columna Derecha: Información y Acciones Finales */}
        <div className="space-y-8">
          {/* Tarjeta de Plazos */}
          {isCronogramaApproved && (
            <Card>
              <CardHeader><CardTitle>Plazos Clave</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {/* Muestra la fecha límite final si existe, si no, la inicial asdfa*/}
                <div>
                  <h4 className="font-semibold">Fecha Límite para Informe</h4>
                  <p className={`text-lg font-bold ${cronograma.fecha_limite_final ? 'text-green-600' : ''}`}>
                    {new Date(cronograma.fecha_limite_final ?? cronograma.fecha_limite_inicial ?? '').toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                  {cronograma.fecha_limite_final && <Badge variant="default">Plazo Ampliado</Badge>}
                </div>

                <Separator />

                {/* Lógica para el Técnico */}
                {userIsTecnico && (
                  <div>
                    {(() => {
                      if (!cronograma.ampliacion_solicitada && cronograma.fecha_limite_inicial) {
                        const hoy = new Date();
                        hoy.setHours(0, 0, 0, 0);

                        const fechaLimite = new Date(cronograma.fecha_limite_inicial);
                        fechaLimite.setHours(0, 0, 0, 0);

                        if (hoy <= fechaLimite) {
                          return (
                            <Button onClick={() => setIsExtensionDialogOpen(true)}>
                              Solicitar Ampliación de Plazo
                            </Button>
                          );
                        }
                      }
                      return null;
                    })()}
                    {cronograma.estado_ampliacion === 'SOLICITADA' && <Badge variant="secondary">Solicitud de Ampliación Enviada</Badge>}
                    {cronograma.estado_ampliacion === 'APROBADA' && <Badge variant="default">Ampliación Aprobada</Badge>}
                    {cronograma.estado_ampliacion === 'RECHAZADA' && <Badge variant="destructive">Ampliación Rechazada</Badge>}
                  </div>
                )}

                {/* Lógica para el Encargado */}
                {userIsEncargado && cronograma.estado_ampliacion === 'SOLICITADA' && (
                  <div className="p-4 bg-slate-100 rounded-lg space-y-4">
                    <h4 className="font-semibold">Solicitud de Ampliación Pendiente</h4>
                    <blockquote className="text-sm border-l-4 pl-3 italic">{cronograma.justificacion_ampliacion}</blockquote>
                    <div className="flex gap-4">
                      <Button size="sm" onClick={() => handleApproveExtension('APROBADA')}>Aprobar</Button>
                      <Button size="sm" variant="destructive" onClick={() => handleApproveExtension('RECHAZADA')}>Rechazar</Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* NUEVO: Tarjeta para el Informe de Rechazo (solo si está rechazada) */}
          {denuncia.estado === 'rechazada' && (
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle className="text-destructive">Informe de Rechazo</CardTitle>
              </CardHeader>
              <CardContent>
                {denuncia.motivo_rechazo ? (
                  // Si ya hay un informe, lo mostramos
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {denuncia.motivo_rechazo}
                  </p>
                ) : (
                  // Si no hay informe, mostramos el botón para crearlo
                  <div className="text-center space-y-4">
                    <p className="text-sm text-muted-foreground mb-4">
                      La denuncia fue rechazada. Es necesario redactar el informe de justificación.
                    </p>
                    <Button className="w-full"
                    asChild>
                      <Link href={`/dashboard/denuncia/${denuncia.id}/rechazo`}>
                        Redactar Informe de Rechazo
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Tarjeta de Informe Final */}
          <Card>
            <CardHeader>
              <CardTitle>Informe Final</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Una vez completada la investigación, redacta el informe.
              </p>

              <Button
                className="w-full"
                disabled={
                  denuncia.estado !== 'rechazada' &&
                  !(denuncia.estado === 'admitida' && isCronogramaApproved)
                }
                onClick={() => {
                  router.push(
                    informe
                      ? `/dashboard/denuncia/${denuncia.id}/informe/ver`
                      : `/dashboard/denuncia/${denuncia.id}/informe`
                  );
                }}
              >
                {informe ? 'Ver Informe Final' : 'Redactar Informe'}
              </Button>
            </CardContent>
          </Card>

          {/* Tarjeta de Involucrados */}
          <Card>
            <CardHeader><CardTitle>Involucrados</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Denunciante</h3>
                {denuncia.denunciantes.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    {denuncia.denunciantes.map((persona, index) => (
                      <li key={index}>{persona.nombre}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">No se especificaron denunciantes.</p>
                )}
              </div>
              <Separator />
              <div>
                <h3 className="font-semibold mb-2">Denunciado(s)</h3>
                {denuncia.denunciados.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    {denuncia.denunciados.map((persona, index) => (
                      <li key={index}>{persona.nombre}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">No se especificaron denunciados.</p>
                )}
              </div>
            </CardContent>
          </Card>
          <Dialog open={isExtensionDialogOpen} onOpenChange={setIsExtensionDialogOpen}>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Solicitar Ampliación de Plazo</DialogTitle>
                <DialogDescription>
                  Justifica por qué necesitas una ampliación de 5 días hábiles. Esta acción solo se puede realizar una vez.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleRequestExtension} className="space-y-4 py-4">
                <Textarea
                  placeholder="Escribe tu justificación aquí..."
                  value={justificacionAmplacion}
                  onChange={(e) => setJustificacionAmplacion(e.target.value)}
                  required
                  className="min-h-[100px]"
                />
                <DialogFooter>
                  <Button type="submit">Enviar Solicitud</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </main>
    </div>
  );
}
