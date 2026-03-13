// app/dashboard/indicadores/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { toast } from "sonner";
import {
  ArrowLeft,
  BarChart3,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Users,
  FileText,
  RefreshCw,
  Activity,
} from "lucide-react";

interface CargaLaboral {
  fiscalizador_id: string;
  nombre: string;
  total_denuncias: number;
  completadas: number;
  activas: number;
}

interface StatsData {
  total: number;
  en_observacion: number;
  admitida: number;
  rechazada: number;
  informes_finales: number;
  por_falta: { leve?: number; grave?: number; gravisima?: number };
  carga_laboral: CargaLaboral[];
  estancadas: number;
  tiempo_promedio_dias: number | null;
  tasa_resolucion: number;
}

export default function IndicadoresPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/denuncias/stats", {
        credentials: "include",
      });
      if (!res.ok) throw new Error("No se pudieron cargar los indicadores.");
      const data = await res.json();
      setStats(data);
      setLastUpdated(new Date());
    } catch (error) {
      if (error instanceof Error) toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthLoading && user?.rol !== "encargado_fiscalizacion") {
      router.push("/dashboard");
      return;
    }
    if (!isAuthLoading) fetchStats();
  }, [isAuthLoading, user, router]);

  const getCargaBadge = (activas: number) => {
    if (activas >= 10)
      return (
        <Badge className="bg-red-100/80 text-red-800 border border-red-300/50 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold">
          Alta
        </Badge>
      );
    if (activas >= 5)
      return (
        <Badge className="bg-amber-100/80 text-amber-800 border border-amber-300/50 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold">
          Media
        </Badge>
      );
    return (
      <Badge className="bg-green-100/80 text-green-800 border border-green-300/50 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold">
        Baja
      </Badge>
    );
  };

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-100 via-emerald-50 to-green-50 flex items-center justify-center">
        <div className="text-center space-y-5">
          <div className="relative w-14 h-14 mx-auto">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-green-600 to-emerald-700 opacity-20 blur-md" />
            <div className="relative w-14 h-14 border-[3px] border-green-200/30 border-t-green-600 rounded-full animate-spin" />
          </div>
          <p className="text-green-700 font-semibold text-[15px] tracking-wide">
            Calculando indicadores...
          </p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const totalFaltas =
    (stats.por_falta.leve ?? 0) +
    (stats.por_falta.grave ?? 0) +
    (stats.por_falta.gravisima ?? 0);

  const pctObservacion =
    stats.total > 0
      ? Math.round((stats.en_observacion / stats.total) * 100)
      : 0;
  const pctAdmitida =
    stats.total > 0 ? Math.round((stats.admitida / stats.total) * 100) : 0;
  const pctRechazada =
    stats.total > 0 ? Math.round((stats.rechazada / stats.total) * 100) : 0;

  const pctLeve =
    totalFaltas > 0
      ? Math.round(((stats.por_falta.leve ?? 0) / totalFaltas) * 100)
      : 0;
  const pctGrave =
    totalFaltas > 0
      ? Math.round(((stats.por_falta.grave ?? 0) / totalFaltas) * 100)
      : 0;
  const pctGravisima =
    totalFaltas > 0
      ? Math.round(((stats.por_falta.gravisima ?? 0) / totalFaltas) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-white/70 backdrop-blur-2xl shadow-[0_1px_3px_rgba(16,185,129,0.08)] border-white/40">
        <div className="container flex h-[72px] items-center justify-between px-5 md:px-8">
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard")}
            className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 hover:border-green-400/60 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4 flex items-center gap-2.5"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            <span className="tracking-wide">Volver al Dashboard</span>
          </Button>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100/60 backdrop-blur-sm rounded-[12px]">
              <BarChart3 className="h-5 w-5 text-emerald-700" strokeWidth={1.8} />
            </div>
            <div className="hidden md:block">
              <p className="text-[16px] font-bold text-green-900 tracking-tight">
                Indicadores de Desempeño
              </p>
              {lastUpdated && (
                <p className="text-[11px] text-green-600/60 font-medium">
                  Actualizado:{" "}
                  {lastUpdated.toLocaleTimeString("es-ES", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              )}
            </div>
          </div>

          <Button
            variant="outline"
            onClick={fetchStats}
            className="border-green-300/40 bg-white/60 backdrop-blur-sm text-green-700 hover:bg-green-50/80 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4"
          >
            <RefreshCw className="h-4 w-4 mr-2" strokeWidth={2} />
            Actualizar
          </Button>
        </div>
      </header>

      <main className="container p-5 md:p-8 space-y-6 pb-12">
        {/* Título */}
        <div className="animate-in fade-in slide-in-from-top-3 duration-500">
          <div className="relative bg-gradient-to-br from-green-600 via-green-700 to-emerald-800 rounded-[24px] p-7 text-white shadow-[0_8px_32px_rgba(16,185,129,0.25)] overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-2">
                <Activity className="h-6 w-6 opacity-80" strokeWidth={1.8} />
                <h1 className="text-[26px] md:text-[30px] font-bold tracking-tight">
                  Panel de Indicadores
                </h1>
              </div>
              <p className="text-green-50/80 text-[15px] font-normal leading-relaxed max-w-2xl">
                Estadísticas calculadas en tiempo real sobre el estado general
                del sistema de fiscalización.
              </p>
            </div>
          </div>
        </div>

        {/* ── Fila 1: KPI Cards principales ──────────────────────────────────── */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
          {/* Tasa de resolución */}
          <Card className="bg-emerald-50/50 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] rounded-[20px] overflow-hidden hover:scale-[1.02] hover:-translate-y-0.5 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
              <CardTitle className="text-[13px] font-semibold text-emerald-900 tracking-wide">
                Tasa de Resolución
              </CardTitle>
              <div className="p-2.5 rounded-[12px] bg-emerald-100/60 shadow-sm">
                <TrendingUp className="h-5 w-5 text-emerald-700" strokeWidth={1.5} />
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="text-[40px] font-bold text-emerald-700 tracking-tight leading-none">
                {stats.tasa_resolucion}
                <span className="text-[22px] ml-0.5">%</span>
              </div>
              <p className="text-[12px] text-emerald-600/60 mt-2.5 font-medium tracking-wide">
                {stats.informes_finales} de {stats.total} denuncias resueltas
              </p>
              {/* Mini barra */}
              <div className="mt-3 h-1.5 bg-emerald-200/40 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-green-600 rounded-full transition-all duration-1000"
                  style={{ width: `${stats.tasa_resolucion}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Tiempo promedio */}
          <Card className="bg-blue-50/50 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] rounded-[20px] overflow-hidden hover:scale-[1.02] hover:-translate-y-0.5 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
              <CardTitle className="text-[13px] font-semibold text-blue-900 tracking-wide">
                Tiempo Promedio
              </CardTitle>
              <div className="p-2.5 rounded-[12px] bg-blue-100/60 shadow-sm">
                <Clock className="h-5 w-5 text-blue-700" strokeWidth={1.5} />
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="text-[40px] font-bold text-blue-700 tracking-tight leading-none">
                {stats.tiempo_promedio_dias != null
                  ? stats.tiempo_promedio_dias
                  : "—"}
              </div>
              <p className="text-[12px] text-blue-600/60 mt-2.5 font-medium tracking-wide">
                {stats.tiempo_promedio_dias != null
                  ? "días desde ingreso hasta resolución"
                  : "Sin resoluciones registradas aún"}
              </p>
            </CardContent>
          </Card>

          {/* Denuncias estancadas */}
          <Card className="bg-amber-50/50 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] rounded-[20px] overflow-hidden hover:scale-[1.02] hover:-translate-y-0.5 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
              <CardTitle className="text-[13px] font-semibold text-amber-900 tracking-wide">
                Estancadas
              </CardTitle>
              <div className="p-2.5 rounded-[12px] bg-amber-100/60 shadow-sm">
                <AlertTriangle className="h-5 w-5 text-amber-700" strokeWidth={1.5} />
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="text-[40px] font-bold text-amber-700 tracking-tight leading-none">
                {stats.estancadas}
              </div>
              <p className="text-[12px] text-amber-600/60 mt-2.5 font-medium tracking-wide">
                admitidas sin cronograma asignado
              </p>
              {stats.estancadas > 0 && (
                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-700 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse inline-block" />
                  Requieren atención
                </div>
              )}
            </CardContent>
          </Card>

          {/* Total denuncias */}
          <Card className="bg-green-50/50 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] rounded-[20px] overflow-hidden hover:scale-[1.02] hover:-translate-y-0.5 transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
              <CardTitle className="text-[13px] font-semibold text-green-900 tracking-wide">
                Total en Sistema
              </CardTitle>
              <div className="p-2.5 rounded-[12px] bg-green-100/60 shadow-sm">
                <FileText className="h-5 w-5 text-green-700" strokeWidth={1.5} />
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="text-[40px] font-bold text-green-700 tracking-tight leading-none">
                {stats.total}
              </div>
              <p className="text-[12px] text-green-600/60 mt-2.5 font-medium tracking-wide">
                denuncias registradas en total
              </p>
            </CardContent>
          </Card>
        </div>

        {/* ── Fila 2: Distribución de estados + Distribución por falta ─────── */}
        <div className="grid gap-6 md:grid-cols-2 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {/* Distribución por Estado */}
          <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.08)] rounded-[24px] overflow-hidden">
            <CardHeader className="bg-gradient-to-br from-green-50/60 to-emerald-50/40 backdrop-blur-xl border-b border-green-200/30 py-5 px-6">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-5 w-5 text-green-700" strokeWidth={1.8} />
                <div>
                  <CardTitle className="text-[18px] text-green-900 font-bold tracking-tight">
                    Estado de los Procesos
                  </CardTitle>
                  <CardDescription className="text-green-600/70 text-[13px]">
                    Distribución del total de denuncias por estado
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              {/* Barra compuesta */}
              <div className="h-5 rounded-full overflow-hidden flex bg-gray-200/50">
                <div
                  className="h-full bg-amber-400 transition-all duration-1000"
                  style={{ width: `${pctObservacion}%` }}
                  title={`En Observación: ${pctObservacion}%`}
                />
                <div
                  className="h-full bg-emerald-500 transition-all duration-1000"
                  style={{ width: `${pctAdmitida}%` }}
                  title={`Admitidas: ${pctAdmitida}%`}
                />
                <div
                  className="h-full bg-red-400 transition-all duration-1000"
                  style={{ width: `${pctRechazada}%` }}
                  title={`Rechazadas: ${pctRechazada}%`}
                />
              </div>

              {/* Leyenda */}
              <div className="space-y-3">
                {[
                  {
                    label: "En Observación",
                    count: stats.en_observacion,
                    pct: pctObservacion,
                    color: "bg-amber-400",
                    textColor: "text-amber-800",
                    icon: <Clock className="h-4 w-4" />,
                  },
                  {
                    label: "Admitidas",
                    count: stats.admitida,
                    pct: pctAdmitida,
                    color: "bg-emerald-500",
                    textColor: "text-emerald-800",
                    icon: <CheckCircle className="h-4 w-4" />,
                  },
                  {
                    label: "Rechazadas",
                    count: stats.rechazada,
                    pct: pctRechazada,
                    color: "bg-red-400",
                    textColor: "text-red-800",
                    icon: <XCircle className="h-4 w-4" />,
                  },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${item.color} flex-shrink-0`} />
                    <div className={`flex items-center gap-1.5 ${item.textColor} flex-1`}>
                      {item.icon}
                      <span className="text-[14px] font-semibold">{item.label}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[15px] font-bold text-gray-800">
                        {item.count}
                      </span>
                      <span className="text-[12px] text-gray-500 ml-1.5">
                        ({item.pct}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Distribución por Tipo de Falta */}
          <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.08)] rounded-[24px] overflow-hidden">
            <CardHeader className="bg-gradient-to-br from-purple-50/60 to-violet-50/40 backdrop-blur-xl border-b border-purple-200/30 py-5 px-6">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-5 w-5 text-purple-700" strokeWidth={1.8} />
                <div>
                  <CardTitle className="text-[18px] text-purple-900 font-bold tracking-tight">
                    Tipo de Falta
                  </CardTitle>
                  <CardDescription className="text-purple-600/70 text-[13px]">
                    Clasificación por gravedad de la falta
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              {[
                {
                  label: "Leve",
                  count: stats.por_falta.leve ?? 0,
                  pct: pctLeve,
                  barColor: "from-blue-400 to-blue-500",
                  textColor: "text-blue-800",
                  bg: "bg-blue-50",
                },
                {
                  label: "Grave",
                  count: stats.por_falta.grave ?? 0,
                  pct: pctGrave,
                  barColor: "from-amber-400 to-orange-500",
                  textColor: "text-amber-800",
                  bg: "bg-amber-50",
                },
                {
                  label: "Gravísima",
                  count: stats.por_falta.gravisima ?? 0,
                  pct: pctGravisima,
                  barColor: "from-red-500 to-red-600",
                  textColor: "text-red-800",
                  bg: "bg-red-50",
                },
              ].map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[14px] font-semibold ${item.textColor}`}>
                      {item.label}
                    </span>
                    <div className="text-right">
                      <span className="text-[15px] font-bold text-gray-800">
                        {item.count}
                      </span>
                      <span className="text-[12px] text-gray-500 ml-1.5">
                        ({item.pct}%)
                      </span>
                    </div>
                  </div>
                  <div className={`h-3 rounded-full overflow-hidden ${item.bg}`}>
                    <div
                      className={`h-full bg-gradient-to-r ${item.barColor} rounded-full transition-all duration-1000`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}

              {totalFaltas === 0 && (
                <p className="text-[14px] text-gray-500 text-center py-4">
                  Sin datos registrados
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Tabla: Carga Laboral por Técnico ────────────────────────────────── */}
        <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
          <CardHeader className="bg-gradient-to-br from-green-50/60 via-teal-50/40 to-green-50/60 backdrop-blur-xl border-b border-green-200/30 py-6 px-7">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <CardTitle className="text-[20px] text-green-900 font-bold tracking-tight flex items-center gap-2.5">
                  <Users className="h-5 w-5" strokeWidth={1.8} />
                  Carga Laboral por Técnico
                </CardTitle>
                <CardDescription className="text-green-600/70 text-[14px]">
                  Distribución de denuncias activas y resueltas por fiscalizador
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-green-50/30 backdrop-blur-sm border-b border-green-200/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide h-12 pl-7">
                    Técnico / Fiscalizador
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide text-center">
                    Activas
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide text-center">
                    Completadas
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide text-center">
                    Total
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide text-center">
                    Carga
                  </TableHead>
                  <TableHead className="text-green-900 font-semibold text-[13px] tracking-wide text-right pr-7">
                    Efectividad
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.carga_laboral.length > 0 ? (
                  stats.carga_laboral
                    .sort((a, b) => b.activas - a.activas)
                    .map((item, idx) => {
                      const efectividad =
                        item.total_denuncias > 0
                          ? Math.round(
                              (item.completadas / item.total_denuncias) * 100
                            )
                          : 0;
                      return (
                        <TableRow
                          key={item.fiscalizador_id}
                          className="hover:bg-green-50/30 transition-all duration-200 border-b border-green-100/30 last:border-0"
                          style={{ animationDelay: `${idx * 50}ms` }}
                        >
                          <TableCell className="py-4 pl-7">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 bg-gradient-to-br from-green-500 to-emerald-600 rounded-[10px] flex items-center justify-center text-white font-bold text-[14px] shadow-sm flex-shrink-0">
                                {item.nombre.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-semibold text-green-900 text-[14px]">
                                {item.nombre}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="text-[16px] font-bold text-amber-700">
                              {item.activas}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="text-[16px] font-bold text-emerald-700">
                              {item.completadas}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="text-[15px] font-semibold text-gray-700">
                              {item.total_denuncias}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            {getCargaBadge(item.activas)}
                          </TableCell>
                          <TableCell className="text-right pr-7">
                            <div className="flex items-center justify-end gap-3">
                              <div className="w-20 h-2 bg-gray-200/60 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-emerald-400 to-green-500 rounded-full transition-all duration-1000"
                                  style={{ width: `${efectividad}%` }}
                                />
                              </div>
                              <span className="text-[14px] font-bold text-green-800 tabular-nums w-10 text-right">
                                {efectividad}%
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={6}
                      className="text-center py-16 text-green-700/60"
                    >
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <div className="p-4 bg-green-50/50 rounded-[16px]">
                          <Users className="h-12 w-12 text-green-400/60" strokeWidth={1.5} />
                        </div>
                        <p className="text-[16px] font-semibold text-green-800">
                          Sin datos de carga laboral
                        </p>
                        <p className="text-[13px] text-green-600/60">
                          Aún no hay denuncias registradas en el sistema
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Footer de la página */}
        <div className="flex items-center justify-center gap-2 text-[12px] text-green-600/50 pt-2">
          <Activity className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>
            Los indicadores se calculan en tiempo real desde la base de datos
          </span>
        </div>
      </main>
    </div>
  );
}
