// src/components/cronograma/ActividadesCronograma.tsx

'use client';

import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Circle, ListChecks, Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { decodeEntities } from '@/lib/htmlEntities';
import { Actividad, EstadoActividad, diaEnBolivia, formatoDia } from './tipos';

interface Props {
  denunciaId: string;
  actividades: Actividad[];
  /** Fecha límite vigente (inicial o ampliada): ninguna actividad puede terminar después. */
  fechaLimite: string | null;
  /** El técnico registra el avance y agrega actividades mientras no haya informe final. */
  editable: boolean;
  /** Se llama tras un cambio para recargar el cronograma. */
  onCambio: () => void;
}

const ESTADOS: { valor: EstadoActividad; texto: string }[] = [
  { valor: 'PENDIENTE', texto: 'Pendiente' },
  { valor: 'EN_CURSO', texto: 'En curso' },
  { valor: 'COMPLETADA', texto: 'Completada' },
];

const estiloEstado: Record<EstadoActividad, string> = {
  PENDIENTE: 'bg-slate-100 text-slate-700 border-slate-300/60',
  EN_CURSO: 'bg-amber-100 text-amber-800 border-amber-300/60',
  COMPLETADA: 'bg-green-100 text-green-800 border-green-300/60',
};

/** Actividades del cronograma aprobado: avance y ampliación con nuevas actividades. */
export default function ActividadesCronograma({ denunciaId, actividades, fechaLimite, editable, onCambio }: Props) {
  const [guardandoId, setGuardandoId] = useState<string | null>(null);
  const [nueva, setNueva] = useState({ descripcion: '', fecha_inicio: '', fecha_fin: '' });
  const [agregando, setAgregando] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);

  const hoy = diaEnBolivia(new Date());
  const limite = fechaLimite ? diaEnBolivia(fechaLimite) : undefined;
  const completadas = actividades.filter((a) => a.estado === 'COMPLETADA').length;
  const avance = actividades.length ? Math.round((completadas / actividades.length) * 100) : 0;

  const cambiarEstado = async (actividad: Actividad, estado: EstadoActividad) => {
    setGuardandoId(actividad.id);
    try {
      const res = await fetch(`/api/denuncias/${denunciaId}/cronograma/actividades/${actividad.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ estado }),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'No se pudo actualizar la actividad.');
      onCambio();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar la actividad.');
    } finally {
      setGuardandoId(null);
    }
  };

  const agregar = async (event: FormEvent) => {
    event.preventDefault();
    setAgregando(true);
    try {
      const res = await fetch(`/api/denuncias/${denunciaId}/cronograma/actividades`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(nueva),
      });
      if (!res.ok) throw new Error((await res.json()).error || 'No se pudo agregar la actividad.');
      toast.success('Actividad agregada al cronograma.');
      setNueva({ descripcion: '', fecha_inicio: '', fecha_fin: '' });
      setMostrarForm(false);
      onCambio();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo agregar la actividad.');
    } finally {
      setAgregando(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-bold text-blue-900 text-[16px] flex items-center gap-2">
          <ListChecks className="h-5 w-5" strokeWidth={1.8} /> Actividades
        </h4>
        <span className="text-[13px] font-semibold text-blue-800">
          {completadas} de {actividades.length} completadas ({avance}%)
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-blue-100 overflow-hidden" role="progressbar" aria-valuenow={avance} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del cronograma">
        <div className="h-full bg-gradient-to-r from-green-500 to-emerald-600 transition-all duration-500" style={{ width: `${avance}%` }} />
      </div>

      {actividades.length === 0 ? (
        <p className="text-[14px] text-blue-700/70 italic">
          Este cronograma se registró antes de que existieran las actividades detalladas.
        </p>
      ) : (
        <ul className="space-y-2">
          {actividades.map((a) => {
            const fin = diaEnBolivia(a.fecha_fin);
            const atrasada = a.estado !== 'COMPLETADA' && fin < hoy;
            return (
              <li key={a.id} className="flex flex-col md:flex-row md:items-center gap-2 justify-between p-3.5 rounded-[14px] border border-blue-200/50 bg-white/60">
                <div className="flex items-start gap-2.5 min-w-0">
                  {a.estado === 'COMPLETADA' ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-blue-950 break-words">
                      {a.orden}. {decodeEntities(a.descripcion)}
                    </p>
                    <p className="text-[12px] text-slate-600">
                      {formatoDia(diaEnBolivia(a.fecha_inicio))} – {formatoDia(fin)}
                      {atrasada && <span className="ml-2 font-semibold text-red-700">Atrasada</span>}
                      {a.agregada_tras_aprobacion && (
                        <span className="ml-2 rounded-md bg-sky-100 px-1.5 py-0.5 text-sky-800">Agregada tras la aprobación</span>
                      )}
                    </p>
                  </div>
                </div>
                {editable ? (
                  <div className="flex items-center gap-2 shrink-0">
                    {guardandoId === a.id && <Loader2 className="h-4 w-4 animate-spin text-blue-600" />}
                    <select
                      value={a.estado}
                      disabled={guardandoId === a.id}
                      onChange={(e) => cambiarEstado(a, e.target.value as EstadoActividad)}
                      aria-label={`Estado de la actividad ${a.orden}`}
                      className={`h-9 rounded-[10px] border px-2 text-[13px] font-semibold ${estiloEstado[a.estado]}`}
                    >
                      {ESTADOS.map((e) => (
                        <option key={e.valor} value={e.valor}>{e.texto}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className={`shrink-0 rounded-[10px] border px-2.5 py-1 text-[12px] font-semibold ${estiloEstado[a.estado]}`}>
                    {ESTADOS.find((e) => e.valor === a.estado)?.texto}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {editable && !mostrarForm && (
        <Button type="button" variant="outline" onClick={() => setMostrarForm(true)} className="border-blue-300/50 text-blue-700 rounded-[10px]">
          <Plus className="h-4 w-4 mr-1.5" /> Agregar actividad
        </Button>
      )}
      {editable && mostrarForm && (
        <form onSubmit={agregar} className="space-y-3 p-4 rounded-[16px] border border-blue-200/50 bg-blue-50/40">
          <p className="text-[14px] font-bold text-blue-900">Nueva actividad</p>
          <p className="text-[12px] text-blue-700/80">
            No requiere nueva aprobación del Encargado; queda registrada en el historial de la denuncia.
            {limite && ` Debe terminar hasta el ${formatoDia(limite)} (fecha límite vigente).`}
          </p>
          <Input
            value={nueva.descripcion}
            onChange={(e) => setNueva({ ...nueva, descripcion: e.target.value })}
            required
            minLength={3}
            maxLength={500}
            placeholder="Descripción de la actividad"
            aria-label="Descripción de la nueva actividad"
            className="bg-white/80 border-blue-300/40 h-[42px] rounded-[10px]"
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[12px] font-semibold text-blue-700">
              Inicio
              <Input type="date" required value={nueva.fecha_inicio} max={limite}
                onChange={(e) => setNueva({ ...nueva, fecha_inicio: e.target.value })}
                className="mt-1 bg-white/80 border-blue-300/40 h-[42px] rounded-[10px]" />
            </label>
            <label className="text-[12px] font-semibold text-blue-700">
              Fin
              <Input type="date" required value={nueva.fecha_fin} min={nueva.fecha_inicio || undefined} max={limite}
                onChange={(e) => setNueva({ ...nueva, fecha_fin: e.target.value })}
                className="mt-1 bg-white/80 border-blue-300/40 h-[42px] rounded-[10px]" />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setMostrarForm(false)}>Cancelar</Button>
            <Button type="submit" disabled={agregando} className="bg-blue-700 hover:bg-blue-800 rounded-[10px]">
              {agregando ? 'Agregando...' : 'Agregar al cronograma'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
