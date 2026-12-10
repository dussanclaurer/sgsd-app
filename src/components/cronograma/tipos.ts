// src/components/cronograma/tipos.ts

export type EstadoActividad = 'PENDIENTE' | 'EN_CURSO' | 'COMPLETADA';

export interface Actividad {
  id: string;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: EstadoActividad;
  orden: number;
  fecha_completada: string | null;
  agregada_tras_aprobacion: boolean;
}

/** Día calendario en Bolivia (UTC-4) de una fecha guardada, como "AAAA-MM-DD". */
export function diaEnBolivia(fecha: string | Date): string {
  return new Date(new Date(fecha).getTime() - 4 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** "AAAA-MM-DD" → "dd/mm/aaaa". */
export function formatoDia(dia: string): string {
  const [a, m, d] = dia.split('-');
  return `${d}/${m}/${a}`;
}
