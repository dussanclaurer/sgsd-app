// app/dashboard/denuncia/[id]/page.tsx

"use client";

import { useState, useEffect, FormEvent } from 'react';
import { FileDown } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { toast } from "sonner";


interface DenunciaDetalle {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  relato_hechos: string;
  fecha_creacion: string;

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
  const [denuncia, setDenuncia] = useState<DenunciaDetalle | null>(null);
  const [evidencias, setEvidencias] = useState<Evidencia[]>([]);
  const [informe, setInforme] = useState<InformeFinal | null>(null);
  const [cronograma, setCronograma] = useState<Cronograma | null>(null);
  const [userRole, setUserRole] = useState('Tecnico'); 

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');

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
      } catch (err: any) {
        setError(err.message);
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

    } catch (err: any) {
      toast.error(err.message);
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

    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleReportSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const token = localStorage.getItem('authToken');
    const formData = new FormData(event.currentTarget as HTMLFormElement);

    const informeData = {
      antecedentes: formData.get('antecedentes'),
      marco_normativo: formData.get('marco_normativo'),
      analisis_desarrollo: formData.get('analisis_desarrollo'),
      conclusiones: formData.get('conclusiones'),
      recomendaciones: formData.get('recomendaciones'),
    };

    try {
      const response = await fetch(`/api/denuncias/${id}/informe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(informeData),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al guardar el informe.');
      }

      const nuevoInforme = await response.json();
      setInforme(nuevoInforme);
      toast.success('Informe final guardado correctamente.');

    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleExportPDF = async () => {
    const token = localStorage.getItem('authToken');
    toast.info("Generando PDF... por favor, espera.");

    try {
      const response = await fetch(`/api/denuncias/${denuncia!.id}/informe/export`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('No se pudo generar el PDF.');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `Informe-${denuncia!.codigo_denuncia}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

    } catch (error: any) {
      toast.error(error.message);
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
    } catch (err: any) {
      toast.error(err.message);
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
    } catch (err: any) {
      toast.error(err.message);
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

  if (isLoading) return <div className="flex justify-center items-center h-screen"><p>Cargando...</p></div>;
  if (error) return <p className="text-destructive text-center py-10">{error}</p>;
  if (!denuncia) return <p className="text-center py-10">Denuncia no encontrada.</p>;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-10">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <Button variant="outline" asChild>
            <Link href="/dashboard">← Volver al Dashboard</Link>
          </Button>
          <h1 className="text-xl font-bold text-center">{denuncia.codigo_denuncia}</h1>
          <Badge variant={getStatusVariant(denuncia.estado) as any} className="text-sm">
            {denuncia.estado.replace('_', ' ')}
          </Badge>
        </div>
      </header>

      <main className="container grid md:grid-cols-3 gap-8 p-4 md:p-6">
        {/* Columna Izquierda: Información Principal */}
        <div className="md:col-span-2 space-y-8">
          {/* Tarjeta de Acciones */}
          {denuncia.estado === 'observacion' && (
            <Card>
              <CardHeader>
                <CardTitle>Acciones Pendientes</CardTitle>
                <CardDescription>La denuncia está en observación. Puede admitirla para continuar o rechazarla.</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-4">
                <Button onClick={() => handleUpdateState('admitida')}>Admitir Denuncia</Button>
                <Button variant="destructive" onClick={() => handleUpdateState('rechazada')}>Rechazar Denuncia</Button>
              </CardContent>
            </Card>
          )}

          {/* Tarjeta de Información del Caso */}
          <Card>
            <CardHeader><CardTitle>Información del Caso</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold">Relato de los Hechos</h3>
                <p className="text-muted-foreground">{denuncia.relato_hechos}</p>
              </div>
              <Separator />
              <div>
                <h3 className="font-semibold">Tipo de Falta</h3>
                <p className="capitalize text-muted-foreground">{denuncia.falta}</p>
              </div>
            </CardContent>
          </Card>

          {/* NUEVO: Tarjeta de Planificación y Plazos (solo si está admitida) */}
          {denuncia.estado === 'admitida' && (
            <Card>
              <CardHeader>
                <CardTitle>Planificación y Plazos</CardTitle>
                <CardDescription>Gestión del cronograma de trabajo según Art. 27 del procedimiento.</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Escenario 1: No se ha creado un cronograma */}
                {!cronograma && userRole === 'Tecnico' && (
                  <form onSubmit={handleCreateCronograma} className="space-y-4">
                    <p className="text-sm text-muted-foreground">La denuncia ha sido admitida. Elabora el cronograma de trabajo para la aprobación del Encargado.</p>
                    <Textarea name="descripcion_actividades" placeholder="Detalla las actividades a realizar..." required className="min-h-[120px]" />
                    <Button type="submit">Enviar Cronograma para Aprobación</Button>
                  </form>
                )}
                {!cronograma && userRole === 'Encargado' && (
                  <p className="text-sm text-muted-foreground">Esperando que el Técnico elabore el cronograma de trabajo.</p>
                )}

                {/* Escenario 2: El cronograma está PENDIENTE de aprobación */}
                {cronograma && cronograma.estado === 'PENDIENTE' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold">Cronograma Pendiente</h3>
                      <Badge variant="secondary">Pendiente de Aprobación</Badge>
                    </div>
                    <p className="text-sm p-4 border rounded-md bg-slate-50">{cronograma.descripcion_actividades}</p>
                    {userRole === 'Encargado' && (
                      <div className="flex gap-4 pt-2">
                        <Button onClick={() => handleUpdateCronogramaStatus('APROBADO')}>Aprobar</Button>
                        <Button variant="destructive" onClick={() => handleUpdateCronogramaStatus('RECHAZADO')}>Rechazar</Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Escenario 3: El cronograma está APROBADO */}
                {cronograma && cronograma.estado === 'APROBADO' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold">Cronograma Aprobado</h3>
                      <Badge variant="default">Aprobado</Badge>
                    </div>
                    <p className="text-sm p-4 border rounded-md bg-slate-50">{cronograma.descripcion_actividades}</p>
                    {cronograma.fecha_limite_inicial && (
                      <div className="p-4 border-l-4 border-primary bg-primary/10 rounded-r-lg">
                        <h4 className="font-bold">Plazo para Informe Final</h4>
                        <p className="text-lg">
                          {new Date(cronograma.fecha_limite_inicial).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Escenario 4: El cronograma fue RECHAZADO */}
                {cronograma && cronograma.estado === 'RECHAZADO' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold">Cronograma Observado</h3>
                      <Badge variant="destructive">Rechazado</Badge>
                    </div>
                    <p className="text-sm p-4 border rounded-md bg-slate-50">{cronograma.descripcion_actividades}</p>
                    {/* Aquí podríamos añadir lógica para que el técnico lo edite y re-envíe */}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Tarjeta de Evidencias (si está admitida) */}
          {denuncia.estado === 'admitida' && (
            <Card>
              <CardHeader>
                <CardTitle>Evidencias del Caso</CardTitle>
                <CardDescription>Adjunta y revisa los documentos de prueba.</CardDescription>
              </CardHeader>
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
          )}

          {/* Tarjeta de Informe Final (si está admitida) */}
          {denuncia.estado === 'admitida' && (
            <Card>
              <CardHeader>
                <CardTitle>Informe Final</CardTitle>
                <CardDescription>Redacta las 5 secciones del informe. Una vez guardado, no podrá ser modificado.</CardDescription>
              </CardHeader>
              <CardContent>
                {informe ? (
                  <div className="space-y-6">
                    {/* NUEVO: Botón de Exportación */}
                    <div className="flex justify-between items-center mb-4">
                      <p className="text-sm text-muted-foreground">Creado el: {new Date(informe.fecha_creacion).toLocaleString()}</p>
                      <Button variant="outline" size="sm" onClick={handleExportPDF}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Exportar a PDF
                      </Button>
                    </div>
                    <Separator className="mb-4" />
                    <section>
                      <h3 className="font-semibold border-b pb-2 mb-2">1. Antecedentes</h3>
                      <p className="prose dark:prose-invert max-w-none text-sm text-muted-foreground">{informe.antecedentes}</p>
                    </section>
                    <section>
                      <h3 className="font-semibold border-b pb-2 mb-2">2. Marco Normativo</h3>
                      <p className="prose dark:prose-invert max-w-none text-sm text-muted-foreground">{informe.marco_normativo}</p>
                    </section>
                    <section>
                      <h3 className="font-semibold border-b pb-2 mb-2">3. Análisis y Desarrollo del Caso</h3>
                      <p className="prose dark:prose-invert max-w-none text-sm text-muted-foreground">{informe.analisis_desarrollo}</p>
                    </section>
                    <section>
                      <h3 className="font-semibold border-b pb-2 mb-2">4. Conclusiones</h3>
                      <p className="prose dark:prose-invert max-w-none text-sm text-muted-foreground">{informe.conclusiones}</p>
                    </section>
                    <section>
                      <h3 className="font-semibold border-b pb-2 mb-2">5. Recomendaciones</h3>
                      <p className="prose dark:prose-invert max-w-none text-sm text-muted-foreground">{informe.recomendaciones}</p>
                    </section>
                  </div>
                ) : (
                  // El formulario ahora tiene 5 textareas
                  <form onSubmit={handleReportSubmit} className="space-y-4">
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
                    <Button type="submit" className="w-full">Guardar Informe Final</Button>
                  </form>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Columna Derecha: Involucrados */}
        <div className="space-y-8">
          <Card>
            <CardHeader><CardTitle>Involucrados</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Denunciante</h3>
                {/* Usamos .map para renderizar cada nombre de forma legible */}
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
                {/* Hacemos lo mismo para los denunciados */}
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
        </div>
      </main>
    </div>
  );
}
