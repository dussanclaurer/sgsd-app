// src/lib/plazos.ts
/**
 * Cálculo de plazos del Protocolo para el Trabajo en Materia de Control y Fiscalización.
 *
 * - Admisión o rechazo: 2 días hábiles desde el registro de la denuncia.
 * - Ejecución del trabajo: 10 días hábiles desde la aprobación del cronograma.
 * - Ampliación excepcional: 5 días hábiles adicionales sobre la fecha límite inicial.
 *
 * Se consideran hábiles los días de lunes a viernes (no se excluyen feriados).
 */

export const DIAS_HABILES_ADMISION = 2; // admitir o rechazar la denuncia desde su registro
export const DIAS_HABILES_EJECUCION = 10;
export const DIAS_HABILES_AMPLIACION = 5;

/** Días (calendario) antes del vencimiento a partir de los cuales se alerta. */
export const DIAS_ALERTA_VENCIMIENTO = 2;

/**
 * Suma una cantidad de días hábiles a una fecha, sin contar sábados ni domingos.
 */
export function addBusinessDays(startDate: Date, days: number): Date {
  const currentDate = new Date(startDate);
  let addedDays = 0;
  while (addedDays < days) {
    currentDate.setDate(currentDate.getDate() + 1);
    const dayOfWeek = currentDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }
  return currentDate;
}
