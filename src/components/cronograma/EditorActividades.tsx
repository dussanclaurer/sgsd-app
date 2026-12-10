// src/components/cronograma/EditorActividades.tsx

'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { decodeEntities } from '@/lib/htmlEntities';
import { Actividad, diaEnBolivia } from './tipos';

interface Fila {
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
}

const filaVacia = (): Fila => ({ descripcion: '', fecha_inicio: '', fecha_fin: '' });

/**
 * Lista editable de actividades al elaborar o corregir el cronograma.
 * Se envía con el formulario en el campo oculto "actividades_json".
 */
export default function EditorActividades({ iniciales }: { iniciales?: Actividad[] }) {
  const [filas, setFilas] = useState<Fila[]>(
    iniciales && iniciales.length > 0
      ? iniciales.map((a) => ({
          descripcion: decodeEntities(a.descripcion),
          fecha_inicio: diaEnBolivia(a.fecha_inicio),
          fecha_fin: diaEnBolivia(a.fecha_fin),
        }))
      : [filaVacia()],
  );

  const cambiar = (i: number, campo: keyof Fila, valor: string) =>
    setFilas(filas.map((f, j) => (j === i ? { ...f, [campo]: valor } : f)));

  return (
    <div className="space-y-3">
      <input type="hidden" name="actividades_json" value={JSON.stringify(filas)} />
      <p className="text-[14px] font-bold text-blue-900">Actividades</p>
      {filas.map((f, i) => (
        <div
          key={i}
          className="grid grid-cols-1 md:grid-cols-[1fr_150px_150px_auto] gap-2 items-end p-3 rounded-[12px] bg-white/60 border border-blue-200/50"
        >
          <label className="text-[12px] font-semibold text-blue-700">
            {i + 1}. Actividad
            <Input
              value={f.descripcion}
              onChange={(e) => cambiar(i, 'descripcion', e.target.value)}
              required
              minLength={3}
              maxLength={500}
              placeholder="p. ej. Revisión de expedientes del juzgado"
              className="mt-1 bg-white/80 border-blue-300/40 h-[42px] rounded-[10px]"
            />
          </label>
          <label className="text-[12px] font-semibold text-blue-700">
            Inicio
            <Input
              type="date"
              value={f.fecha_inicio}
              onChange={(e) => cambiar(i, 'fecha_inicio', e.target.value)}
              required
              className="mt-1 bg-white/80 border-blue-300/40 h-[42px] rounded-[10px]"
            />
          </label>
          <label className="text-[12px] font-semibold text-blue-700">
            Fin
            <Input
              type="date"
              value={f.fecha_fin}
              min={f.fecha_inicio || undefined}
              onChange={(e) => cambiar(i, 'fecha_fin', e.target.value)}
              required
              className="mt-1 bg-white/80 border-blue-300/40 h-[42px] rounded-[10px]"
            />
          </label>
          <Button
            type="button"
            variant="ghost"
            disabled={filas.length === 1}
            onClick={() => setFilas(filas.filter((_, j) => j !== i))}
            aria-label={`Quitar actividad ${i + 1}`}
            className="text-blue-600 hover:text-red-600 h-[42px]"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() => setFilas([...filas, filaVacia()])}
        disabled={filas.length >= 30}
        className="border-blue-300/50 text-blue-700 rounded-[10px]"
      >
        <Plus className="h-4 w-4 mr-1.5" /> Agregar actividad
      </Button>
    </div>
  );
}
