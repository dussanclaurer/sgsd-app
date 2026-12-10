// src/components/denuncia/HistorialDenuncia.tsx

"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePolling } from "@/lib/usePolling";
import { decodeEntities } from "@/lib/htmlEntities";
import {
  History,
  FilePlus,
  CheckCircle,
  XCircle,
  Calendar,
  Clock,
  Upload,
  Download,
  FileText,
  ListChecks,
} from "lucide-react";

interface RegistroBitacora {
  id: string;
  fecha: string;
  accion: string;
  descripcion: string;
  usuario: { nombre: string; rol: { nombre: string } };
}

const NOMBRE_ROL: Record<string, string> = {
  tecnico_control: "Técnico de Control",
  encargado_fiscalizacion: "Encargado de Fiscalización",
  administrador: "Administrador",
};

/** Icono y color según el tipo de acción registrada. */
function estiloAccion(accion: string) {
  if (accion.endsWith("RECHAZADA") || accion.endsWith("RECHAZADO")) {
    return { Icono: XCircle, color: "text-red-600 bg-red-50 border-red-200" };
  }
  if (accion.endsWith("APROBADA") || accion.endsWith("APROBADO") || accion === "DENUNCIA_ADMITIDA") {
    return { Icono: CheckCircle, color: "text-green-600 bg-green-50 border-green-200" };
  }
  if (accion.startsWith("ACTIVIDAD")) {
    return { Icono: ListChecks, color: "text-indigo-600 bg-indigo-50 border-indigo-200" };
  }
  if (accion.startsWith("CRONOGRAMA")) {
    return { Icono: Calendar, color: "text-blue-600 bg-blue-50 border-blue-200" };
  }
  if (accion.startsWith("AMPLIACION")) {
    return { Icono: Clock, color: "text-purple-600 bg-purple-50 border-purple-200" };
  }
  if (accion === "EVIDENCIA_SUBIDA") {
    return { Icono: Upload, color: "text-sky-600 bg-sky-50 border-sky-200" };
  }
  if (accion === "EVIDENCIA_DESCARGADA" || accion === "INFORME_FINAL_EXPORTADO") {
    return { Icono: Download, color: "text-slate-600 bg-slate-50 border-slate-200" };
  }
  if (accion === "DENUNCIA_REGISTRADA") {
    return { Icono: FilePlus, color: "text-emerald-600 bg-emerald-50 border-emerald-200" };
  }
  return { Icono: FileText, color: "text-amber-600 bg-amber-50 border-amber-200" };
}

const formatoFecha = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * Historial (bitácora) de las acciones realizadas sobre una denuncia.
 * Se actualiza automáticamente mientras la pantalla está abierta.
 */
export default function HistorialDenuncia({ denunciaId }: { denunciaId: string }) {
  const [registros, setRegistros] = useState<RegistroBitacora[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    try {
      const res = await fetch(`/api/denuncias/${denunciaId}/bitacora`, { credentials: "include" });
      if (res.ok) {
        const datos: RegistroBitacora[] = await res.json();
        setRegistros((previos) =>
          JSON.stringify(previos) === JSON.stringify(datos) ? previos : datos,
        );
      }
    } catch {
      // Actualización silenciosa: un fallo de red momentáneo no debe molestar al usuario.
    } finally {
      setCargando(false);
    }
  }, [denunciaId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  usePolling(cargar, 5000);

  return (
    <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(100,116,139,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
      <CardHeader className="bg-gradient-to-br from-slate-50/60 via-gray-50/40 to-slate-50/60 backdrop-blur-xl border-b border-slate-200/30 py-6 px-7">
        <CardTitle className="text-slate-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
          <History className="h-5 w-5" strokeWidth={1.8} />
          <span>Historial de Acciones</span>
        </CardTitle>
        <CardDescription className="text-slate-600/70 text-[14px]">
          Bitácora de lo realizado en esta denuncia: quién lo hizo y cuándo. Los registros no se pueden modificar.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-7">
        {cargando ? (
          <p className="text-[14px] text-slate-500">Cargando historial...</p>
        ) : registros.length === 0 ? (
          <p className="text-[14px] text-slate-500 italic">
            Aún no hay acciones registradas. (Las denuncias registradas antes de habilitar la bitácora no tienen historial previo.)
          </p>
        ) : (
          <ol className="relative space-y-5 border-l border-slate-200 ml-4">
            {registros.map((r) => {
              const { Icono, color } = estiloAccion(r.accion);
              return (
                <li key={r.id} className="ml-6">
                  <span
                    className={`absolute -left-[15px] flex h-[30px] w-[30px] items-center justify-center rounded-full border ${color}`}
                  >
                    <Icono className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <p className="text-[14px] font-semibold text-slate-800 leading-snug">
                    {decodeEntities(r.descripcion)}
                  </p>
                  <p className="text-[12px] text-slate-500 mt-0.5">
                    {r.usuario.nombre} · {NOMBRE_ROL[r.usuario.rol.nombre] ?? r.usuario.rol.nombre} ·{" "}
                    {formatoFecha(r.fecha)}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
