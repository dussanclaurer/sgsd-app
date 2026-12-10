// src/lib/actividades.ts
/**
 * Validación de las actividades del cronograma de trabajo.
 *
 * Las fechas llegan del formulario como "AAAA-MM-DD" y se guardan a las 12:00 UTC,
 * para que en Bolivia (UTC-4) se muestren siempre en el mismo día calendario.
 */

import { sanitizeText } from "@/lib/sanitize";

export const MAX_ACTIVIDADES = 30;

/** Desfase horario de Bolivia (UTC-4, sin horario de verano), en milisegundos. */
const DESFASE_BOLIVIA_MS = -4 * 60 * 60 * 1000;

export interface ActividadValidada {
  descripcion: string;
  fecha_inicio: Date;
  fecha_fin: Date;
}

type Resultado<T> = { ok: true; datos: T } | { ok: false; error: string };

/** Convierte "AAAA-MM-DD" en una fecha a las 12:00 UTC, o null si no es válida. */
function fechaDeFormulario(valor: unknown): Date | null {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return null;
  const fecha = new Date(`${valor}T12:00:00.000Z`);
  return Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor ? null : fecha;
}

/** Día calendario en Bolivia ("AAAA-MM-DD") de una fecha guardada. */
export function diaEnBolivia(fecha: Date): string {
  return new Date(fecha.getTime() + DESFASE_BOLIVIA_MS).toISOString().slice(0, 10);
}

/** Valida y sanitiza una actividad. */
export function validarActividad(entrada: unknown, numero?: number): Resultado<ActividadValidada> {
  const prefijo = numero ? `Actividad ${numero}: ` : "";
  if (!entrada || typeof entrada !== "object") {
    return { ok: false, error: `${prefijo}datos no válidos.` };
  }
  const e = entrada as Record<string, unknown>;
  const descripcion = typeof e.descripcion === "string" ? e.descripcion.trim() : "";
  if (descripcion.length < 3 || descripcion.length > 500) {
    return { ok: false, error: `${prefijo}la descripción debe tener entre 3 y 500 caracteres.` };
  }
  const inicio = fechaDeFormulario(e.fecha_inicio);
  const fin = fechaDeFormulario(e.fecha_fin);
  if (!inicio || !fin) {
    return { ok: false, error: `${prefijo}las fechas de inicio y fin son obligatorias.` };
  }
  if (fin < inicio) {
    return { ok: false, error: `${prefijo}la fecha de fin no puede ser anterior a la de inicio.` };
  }
  return { ok: true, datos: { descripcion: sanitizeText(descripcion), fecha_inicio: inicio, fecha_fin: fin } };
}

/** Valida la lista de actividades con la que se elabora o corrige un cronograma. */
export function validarListaActividades(lista: unknown): Resultado<ActividadValidada[]> {
  if (!Array.isArray(lista) || lista.length === 0) {
    return { ok: false, error: "El cronograma debe tener al menos una actividad." };
  }
  if (lista.length > MAX_ACTIVIDADES) {
    return { ok: false, error: `El cronograma admite como máximo ${MAX_ACTIVIDADES} actividades.` };
  }
  const datos: ActividadValidada[] = [];
  for (const [i, item] of lista.entries()) {
    const v = validarActividad(item, i + 1);
    if (!v.ok) return v;
    datos.push(v.datos);
  }
  return { ok: true, datos };
}
