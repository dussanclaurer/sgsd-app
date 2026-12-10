// src/components/denuncia/AlertaVencimiento.tsx

import { AlertTriangle, Clock } from "lucide-react";
import { DIAS_ALERTA_VENCIMIENTO } from "@/lib/plazos";

/** Días de calendario entre hoy y la fecha límite (negativo si ya venció). */
export function diasRestantes(fechaLimite: string | Date): number {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const limite = new Date(fechaLimite);
  limite.setHours(0, 0, 0, 0);
  return Math.round((limite.getTime() - hoy.getTime()) / 86400000);
}

/** Aviso de plazo vencido, próximo a vencer o días restantes. */
export default function AlertaVencimiento({ fechaLimite }: { fechaLimite: string | Date }) {
  const dias = diasRestantes(fechaLimite);
  if (dias < 0) {
    return (
      <div className="mt-3 flex items-center justify-center gap-1.5 rounded-[10px] bg-red-100/80 border border-red-300/50 px-3 py-2 text-[13px] font-semibold text-red-800">
        <AlertTriangle className="h-4 w-4" strokeWidth={2} />
        Plazo vencido hace {Math.abs(dias)} día(s)
      </div>
    );
  }
  if (dias <= DIAS_ALERTA_VENCIMIENTO) {
    return (
      <div className="mt-3 flex items-center justify-center gap-1.5 rounded-[10px] bg-amber-100/80 border border-amber-300/50 px-3 py-2 text-[13px] font-semibold text-amber-800">
        <Clock className="h-4 w-4" strokeWidth={2} />
        {dias === 0 ? "El plazo vence hoy" : `El plazo vence en ${dias} día(s)`}
      </div>
    );
  }
  return (
    <p className="mt-3 text-[12px] text-green-700/80 font-medium">Quedan {dias} días calendario para el vencimiento</p>
  );
}
