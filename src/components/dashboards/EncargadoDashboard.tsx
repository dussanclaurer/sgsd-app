// components/dashboards/EncargadoDashboard.tsx

"use client";

import { useState, useEffect } from "react";
import { usePolling } from "@/lib/usePolling";
import Link from "next/link";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Clock,
  FileCheck,
  Calendar,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  Users,
  Shield,
  FileText,
  RefreshCw,
  BarChart3,
} from "lucide-react";

interface TareaPendiente {
  id: string;
  fecha_creacion: string;
  denuncia: {
    id: string;
    codigo_denuncia: string;
  };
}

interface Denuncia {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  fecha_creacion: string;
}

export default function EncargadoDashboard() {
  const [denunciasRecientes, setDenunciasRecientes] = useState<Denuncia[]>([]);
  const [cronogramas, setCronogramas] = useState<TareaPendiente[]>([]);
  const [ampliaciones, setAmpliaciones] = useState<TareaPendiente[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTareas = async (showMainLoading = true, silent = false) => {
    if (!silent) {
      if (showMainLoading) setIsLoading(true);
      else setIsRefreshing(true);
    }
    
    try {
      // PROTECCIÓN CSRF: httpOnly cookies se envían automáticamente  
      const [cronoRes, ampRes, denunciasRes] = await Promise.all([
        fetch("/api/cronogramas/pendientes", {
          credentials: 'include', // ← Enviar httpOnly cookies
        }),
        fetch("/api/cronogramas/ampliaciones-pendientes", {
          credentials: 'include', // ← Enviar httpOnly cookies
        }),
        fetch("/api/denuncias?limit=5", {
          credentials: 'include', // ← Enviar httpOnly cookies
        }),
      ]);

      if (!cronoRes.ok || !ampRes.ok) {
        throw new Error("Error al cargar las tareas pendientes.");
      }

      const cronoData = await cronoRes.json();
      const ampData = await ampRes.json();
      const denunciasData = await denunciasRes.json();

      setCronogramas(cronoData);
      setAmpliaciones(ampData);
      setDenunciasRecientes(denunciasData);
    } catch (error) {
      if (error instanceof Error) {
        console.error(error.message);
        if (!silent) toast.error(error.message);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTareas(true);
  }, []);

  // Actualización automática: cuando un técnico envía un cronograma o solicita una
  // ampliación, aparece en este panel sin tener que recargar la página.
  usePolling(() => fetchTareas(false, true), 5000);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "admitida":
        return "default";
      case "rechazada":
        return "destructive";
      case "observacion":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "admitida":
        return <CheckCircle className="h-4 w-4" />;
      case "rechazada":
        return <XCircle className="h-4 w-4" />;
      case "observacion":
        return <Clock className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-5">
          <div className="relative w-14 h-14 mx-auto">
            {/* iOS-style spinner with gradient */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-green-600 to-emerald-700 opacity-20 blur-md"></div>
            <div className="relative w-14 h-14 border-[3px] border-green-200/30 border-t-green-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-green-700 font-semibold text-[15px] tracking-wide">
            Cargando panel del encargado...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header Section - Estilo iOS */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="space-y-2">
          <h2 className="text-[32px] font-bold tracking-tight text-green-900 leading-tight">
            Panel del Encargado
          </h2>
          <p className="text-green-600/70 text-[15px] font-normal leading-relaxed">
            Gestión de revisiones y aprobaciones pendientes
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            asChild
            className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 hover:border-green-400/60 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4"
          >
            <Link href="/dashboard/indicadores" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" strokeWidth={2} />
              <span className="tracking-wide">Ver Indicadores</span>
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => fetchTareas(false)}
            disabled={isRefreshing}
            className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 hover:border-green-400/60 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} strokeWidth={2} />
            <span className="tracking-wide">{isRefreshing ? "Actualizando..." : "Actualizar"}</span>
          </Button>
        </div>
      </div>

      {/* Stats Overview - Estilo iOS with Frosted Glass */}
      <div className="grid gap-4 md:grid-cols-3 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <Card className="bg-amber-50/40 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all duration-300 hover:shadow-[0_8px_24px_rgba(0,0,0,0.1)] hover:scale-[1.02] hover:-translate-y-0.5 rounded-[20px] overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
            <CardTitle className="text-[13px] font-semibold text-amber-900 tracking-wide">
              Cronogramas Pendientes
            </CardTitle>
            <div className="p-2.5 rounded-[12px] bg-amber-100/60 backdrop-blur-sm shadow-sm">
              <FileCheck className="h-5 w-5 text-amber-700" strokeWidth={1.5} />
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="text-[36px] font-bold text-amber-700 tracking-tight leading-none">
              {cronogramas.length}
            </div>
            <p className="text-[12px] text-amber-600/60 mt-2.5 font-medium tracking-wide">
              Esperando tu revisión y aprobación
            </p>
          </CardContent>
        </Card>

        <Card className="bg-blue-50/40 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all duration-300 hover:shadow-[0_8px_24px_rgba(0,0,0,0.1)] hover:scale-[1.02] hover:-translate-y-0.5 rounded-[20px] overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
            <CardTitle className="text-[13px] font-semibold text-blue-900 tracking-wide">
              Ampliaciones Pendientes
            </CardTitle>
            <div className="p-2.5 rounded-[12px] bg-blue-100/60 backdrop-blur-sm shadow-sm">
              <Calendar className="h-5 w-5 text-blue-700" strokeWidth={1.5} />
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="text-[36px] font-bold text-blue-700 tracking-tight leading-none">
              {ampliaciones.length}
            </div>
            <p className="text-[12px] text-blue-600/60 mt-2.5 font-medium tracking-wide">
              Solicitudes de plazo por revisar
            </p>
          </CardContent>
        </Card>

        <Card className="bg-green-50/40 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all duration-300 hover:shadow-[0_8px_24px_rgba(0,0,0,0.1)] hover:scale-[1.02] hover:-translate-y-0.5 rounded-[20px] overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
            <CardTitle className="text-[13px] font-semibold text-green-900 tracking-wide">
              Denuncias Recientes
            </CardTitle>
            <div className="p-2.5 rounded-[12px] bg-green-100/60 backdrop-blur-sm shadow-sm">
              <Shield className="h-5 w-5 text-green-700" strokeWidth={1.5} />
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="text-[36px] font-bold text-green-700 tracking-tight leading-none">
              {denunciasRecientes.length}
            </div>
            <p className="text-[12px] text-green-600/60 mt-2.5 font-medium tracking-wide">
              Últimas registradas en el sistema
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cronogramas Pendientes - Estilo iOS */}
      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(251,191,36,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
        <CardHeader className="bg-gradient-to-br from-amber-50/60 via-orange-50/40 to-amber-50/60 backdrop-blur-xl border-b border-amber-200/30 py-6 px-7">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-[22px] text-amber-900 flex items-center gap-3 font-bold tracking-tight">
                <FileCheck className="h-6 w-6" strokeWidth={1.5} />
                <span>
                  Cronogramas Pendientes de Aprobación ({cronogramas.length})
                </span>
              </CardTitle>
              <CardDescription className="text-amber-700/70 text-[14px] font-normal">
                Estos cronogramas requieren tu revisión antes de continuar con el proceso
              </CardDescription>
            </div>
            <div className="p-3 bg-amber-100/60 backdrop-blur-sm rounded-[14px] shadow-sm">
              <Clock className="h-6 w-6 text-amber-700" strokeWidth={1.5} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-hidden">
            <Table>
              <TableHeader className="bg-amber-50/30 backdrop-blur-sm border-b border-amber-200/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-amber-900 font-semibold text-[13px] tracking-wide h-12">
                    Código de Denuncia
                  </TableHead>
                  <TableHead className="text-amber-900 font-semibold text-[13px] tracking-wide">
                    Fecha de Creación
                  </TableHead>
                  <TableHead className="text-amber-900 font-semibold text-[13px] tracking-wide text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cronogramas.length > 0 ? (
                  cronogramas.map((crono, idx) => (
                    <TableRow
                      key={crono.id}
                      className="hover:bg-amber-50/40 transition-all duration-200 border-b border-amber-100/30 last:border-0"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      <TableCell className="font-medium py-4">
                        <Link
                          href={`/dashboard/denuncia/${crono.denuncia.id}`}
                          className="text-amber-700 hover:text-amber-900 font-semibold flex items-center gap-2.5 transition-colors text-[15px] w-fit hover:underline decoration-amber-700/30 underline-offset-2"
                        >
                          <FileText className="h-4 w-4" strokeWidth={2} />
                          <span>{crono.denuncia.codigo_denuncia}</span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-amber-700/80 text-[14px] font-medium tabular-nums">
                        {new Date(crono.fecha_creacion).toLocaleDateString(
                          "es-ES",
                          {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          }
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          className="bg-gradient-to-b from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white h-[36px] rounded-[10px] shadow-sm hover:shadow-md transition-all duration-300 text-[13px] font-semibold px-4"
                          asChild
                        >
                          <Link href={`/dashboard/denuncia/${crono.denuncia.id}`}>
                            <span className="tracking-wide">Revisar</span>
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={3}
                      className="text-center py-16 text-amber-700/60"
                    >
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <div className="p-4 bg-amber-50/50 rounded-[16px]">
                          <FileCheck className="h-12 w-12 text-amber-400/60" strokeWidth={1.5} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[17px] font-semibold text-amber-800">
                            No hay cronogramas pendientes
                          </p>
                          <p className="text-[14px] text-amber-600/60">
                            Todos los cronogramas han sido revisados
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Ampliaciones Pendientes - Estilo iOS */}
      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(59,130,246,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
        <CardHeader className="bg-gradient-to-br from-blue-50/60 via-cyan-50/40 to-blue-50/60 backdrop-blur-xl border-b border-blue-200/30 py-6 px-7">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-[22px] text-blue-900 flex items-center gap-3 font-bold tracking-tight">
                <Calendar className="h-6 w-6" strokeWidth={1.5} />
                <span>
                  Solicitudes de Ampliación Pendientes ({ampliaciones.length})
                </span>
              </CardTitle>
              <CardDescription className="text-blue-700/70 text-[14px] font-normal">
                Estas solicitudes de plazo requieren tu decisión para continuar
              </CardDescription>
            </div>
            <div className="p-3 bg-blue-100/60 backdrop-blur-sm rounded-[14px] shadow-sm">
              <AlertTriangle className="h-6 w-6 text-blue-700" strokeWidth={1.5} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-hidden">
            <Table>
              <TableHeader className="bg-blue-50/30 backdrop-blur-sm border-b border-blue-200/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-blue-900 font-semibold text-[13px] tracking-wide h-12">
                    Código de Denuncia
                  </TableHead>
                  <TableHead className="text-blue-900 font-semibold text-[13px] tracking-wide">
                    Fecha de Solicitud
                  </TableHead>
                  <TableHead className="text-blue-900 font-semibold text-[13px] tracking-wide text-right">
                    Acciones
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ampliaciones.length > 0 ? (
                  ampliaciones.map((amp, idx) => (
                    <TableRow
                      key={amp.id}
                      className="hover:bg-blue-50/40 transition-all duration-200 border-b border-blue-100/30 last:border-0"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      <TableCell className="font-medium py-4">
                        <Link
                          href={`/dashboard/denuncia/${amp.denuncia.id}`}
                          className="text-blue-700 hover:text-blue-900 font-semibold flex items-center gap-2.5 transition-colors text-[15px] w-fit hover:underline decoration-blue-700/30 underline-offset-2"
                        >
                          <FileText className="h-4 w-4" strokeWidth={2} />
                          <span>{amp.denuncia.codigo_denuncia}</span>
                        </Link>
                      </TableCell>
                      <TableCell className="text-blue-700/80 text-[14px] font-medium tabular-nums">
                        {new Date(amp.fecha_creacion).toLocaleDateString(
                          "es-ES",
                          {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          }
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          className="bg-gradient-to-b from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white h-[36px] rounded-[10px] shadow-sm hover:shadow-md transition-all duration-300 text-[13px] font-semibold px-4"
                          asChild
                        >
                          <Link href={`/dashboard/denuncia/${amp.denuncia.id}`}>
                            <span className="tracking-wide">Decidir</span>
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={3}
                      className="text-center py-16 text-blue-700/60"
                    >
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <div className="p-4 bg-blue-50/50 rounded-[16px]">
                          <Calendar className="h-12 w-12 text-blue-400/60" strokeWidth={1.5} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[17px] font-semibold text-blue-800">
                            No hay ampliaciones pendientes
                          </p>
                          <p className="text-[14px] text-blue-600/60">
                            Todas las solicitudes han sido procesadas
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Denuncias Recientes - Estilo iOS */}
      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
        <CardHeader className="bg-gradient-to-br from-green-50/60 via-emerald-50/40 to-green-50/60 backdrop-blur-xl border-b border-green-200/30 py-6 px-7">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-[22px] text-green-900 font-bold tracking-tight">
                Denuncias Recientes
              </CardTitle>
              <CardDescription className="text-green-600/70 text-[14px] font-normal">
                Últimas denuncias registradas en el sistema para tu supervisión
              </CardDescription>
            </div>
            <div className="p-3 bg-green-100/60 backdrop-blur-sm rounded-[14px] shadow-sm">
              <Users className="h-6 w-6 text-green-700" strokeWidth={1.5} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-hidden">
            <Table>
              <TableHeader className="bg-green-50/30 backdrop-blur-sm border-b border-green-200/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide h-12">
                    Código
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide">
                    Estado
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide">
                    Tipo de Falta
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide text-right">
                    Fecha y Hora
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {denunciasRecientes.length > 0 ? (
                  denunciasRecientes.map((d, idx) => (
                    <TableRow
                      key={d.id}
                      className="hover:bg-green-50/40 transition-all duration-200 border-b border-green-100/30 last:border-0"
                      style={{ animationDelay: `${idx * 50}ms` }}
                    >
                      <TableCell className="font-medium py-4">
                        <Link
                          href={`/dashboard/denuncia/${d.id}`}
                          className="text-green-700 hover:text-green-900 font-semibold flex items-center gap-2.5 transition-colors text-[15px] w-fit hover:underline decoration-green-700/30 underline-offset-2"
                        >
                          <FileText className="h-4 w-4" strokeWidth={2} />
                          <span>{d.codigo_denuncia}</span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={getStatusVariant(d.estado)}
                          className="flex items-center gap-1.5 w-fit rounded-[10px] px-3 py-1.5 text-[13px] font-medium shadow-sm"
                        >
                          {getStatusIcon(d.estado)}
                          <span className="capitalize tracking-wide">
                            {d.estado.replace("_", " ")}
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell className="text-green-700/80 text-[14px] font-medium">
                        {d.falta}
                      </TableCell>
                      <TableCell className="text-right text-green-600/70 text-[14px] font-medium tabular-nums">
                        {new Date(d.fecha_creacion).toLocaleDateString("es-ES", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={4}
                      className="text-center py-16 text-green-700/60"
                    >
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <div className="p-4 bg-green-50/50 rounded-[16px]">
                          <Shield className="h-12 w-12 text-green-400/60" strokeWidth={1.5} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[17px] font-semibold text-green-800">
                            No hay denuncias recientes
                          </p>
                          <p className="text-[14px] text-green-600/60">
                            No se han registrado nuevas denuncias
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {denunciasRecientes.length > 0 && (
            <div className="flex justify-end p-5 border-t border-green-200/30 bg-green-50/20">
              <Button
                variant="outline"
                asChild
                className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 hover:border-green-400/60 h-[42px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-5"
              >
                <Link
                  href="/dashboard/denuncias"
                  className="flex items-center gap-2"
                >
                  <TrendingUp className="h-4 w-4" strokeWidth={2} />
                  <span className="tracking-wide">Ver Todas las Denuncias</span>
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

