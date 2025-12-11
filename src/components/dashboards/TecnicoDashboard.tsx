// components/dashboards/TecnicoDashboard.tsx

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
import {
  PlusCircle,
  FileText,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Users,
  Shield,
} from "lucide-react";
import { toast } from "sonner";

interface Denuncia {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  fecha_creacion: string;
  fecha_creacion_personalizada?: string;
}

interface Stats {
  total: number;
  en_observacion: number;
  admitida: number;
  rechazada: number;
  informes_finales: number;
}

export default function TecnicoDashboard() {
  const [denunciasRecientes, setDenunciasRecientes] = useState<Denuncia[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const fetchData = async () => {
      try {
        const [statsRes, denunciasRes] = await Promise.all([
          fetch("/api/denuncias/stats", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/denuncias?limit=5", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (!statsRes.ok || !denunciasRes.ok) {
          throw new Error("No se pudieron cargar los datos del dashboard.");
        }

        const statsData = await statsRes.json();
        const denunciasData = await denunciasRes.json();
        setStats(statsData);
        setDenunciasRecientes(denunciasData);
      } catch (error) {
        if (error instanceof Error) {
          toast.error(error.message);
        } else {
          toast.error("Error inesperado al cargar los datos.");
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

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
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getCardIcon = (index: number) => {
    const icons = [
      <FileText className="h-6 w-6" />,
      <Clock className="h-6 w-6" />,
      <CheckCircle className="h-6 w-6" />,
      <Shield className="h-6 w-6" />,
      <XCircle className="h-6 w-6" />,
    ];
    return icons[index] || <TrendingUp className="h-6 w-6" />;
  };

  const getCardColors = (index: number) => {
    const colors = [
      { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700" },
      { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700" },
      { bg: "bg-green-50", border: "border-green-200", text: "text-green-700" },
      {
        bg: "bg-emerald-50",
        border: "border-emerald-200",
        text: "text-emerald-700",
      },
      { bg: "bg-red-50", border: "border-red-200", text: "text-red-700" },
    ];
    return (
      colors[index] || {
        bg: "bg-gray-50",
        border: "border-gray-200",
        text: "text-gray-700",
      }
    );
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
            Cargando datos del dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header Section - iOS Style */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="space-y-2">
          <h2 className="text-[32px] font-bold tracking-tight text-green-900 leading-tight">
            Panel del Técnico
          </h2>
          <p className="text-green-600/70 text-[15px] font-normal leading-relaxed">
            Resumen general de denuncias y actividades
          </p>
        </div>
        <Button
          asChild
          className="h-[48px] bg-gradient-to-b from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 shadow-[0_4px_16px_rgba(16,185,129,0.25)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.35)] text-white font-semibold text-[15px] rounded-[14px] transition-all duration-300 transform active:scale-[0.97] border-0 px-5"
        >
          <Link href="/dashboard/registrar" className="flex items-center gap-2.5">
            <PlusCircle className="h-5 w-5" strokeWidth={2} />
            <span className="tracking-wide">Registrar Nueva Denuncia</span>
          </Link>
        </Button>
      </div>

      {/* Stats Grid - iOS Style with Frosted Glass */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 animate-in fade-in slide-in-from-bottom-2 duration-500">
        {[
          { title: "Denuncias Totales", value: stats?.total ?? 0 },
          { title: "En Observación", value: stats?.en_observacion ?? 0 },
          { title: "Admitidas", value: stats?.admitida ?? 0 },
          { title: "Informes Finales", value: stats?.informes_finales ?? 0 },
          { title: "Rechazadas", value: stats?.rechazada ?? 0 },
        ].map((stat, index) => {
          const colors = getCardColors(index);
          return (
            <Card
              key={stat.title}
              className={`${colors.bg}/40 backdrop-blur-xl border-white/50 shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all duration-300 hover:shadow-[0_8px_24px_rgba(0,0,0,0.1)] hover:scale-[1.02] hover:-translate-y-0.5 rounded-[20px] overflow-hidden`}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5 px-5">
                <CardTitle className={`text-[13px] font-semibold ${colors.text} tracking-wide`}>
                  {stat.title}
                </CardTitle>
                <div className={`p-2.5 rounded-[12px] ${colors.bg}/60 backdrop-blur-sm shadow-sm`}>
                  <div className={colors.text}>
                    {getCardIcon(index)}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className={`text-[36px] font-bold ${colors.text} tracking-tight leading-none`}>
                  {stat.value}
                </div>
                <p className="text-[12px] text-green-600/60 mt-2.5 font-medium tracking-wide">
                  {index === 0
                    ? "Total registradas"
                    : index === 1
                    ? "En revisión"
                    : index === 2
                    ? "Procesando"
                    : index === 3
                    ? "Completadas"
                    : "No procedentes"}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Denuncias Section - iOS Style with Premium Frosted Glass */}
      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
        <CardHeader className="bg-gradient-to-br from-green-50/60 via-emerald-50/40 to-green-50/60 backdrop-blur-xl border-b border-green-200/30 py-6 px-7">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-[22px] text-green-900 font-bold tracking-tight">
                Denuncias Recientes
              </CardTitle>
              <CardDescription className="text-green-600/70 text-[14px] font-normal">
                Últimas denuncias registradas en el sistema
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
                    Fecha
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
                        {new Date(
                          d.fecha_creacion_personalizada || d.fecha_creacion
                        ).toLocaleDateString("es-ES", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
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
                          <FileText className="h-12 w-12 text-green-400/60" strokeWidth={1.5} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[17px] font-semibold text-green-800">
                            No hay denuncias registradas
                          </p>
                          <p className="text-[14px] text-green-600/60">
                            Comienza registrando tu primera denuncia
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
      {/* 
            Quick Actions Section 
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card className="border-blue-200 bg-blue-50/50">
                    <CardHeader>
                        <CardTitle className="text-blue-900 flex items-center space-x-2">
                            <FileText className="h-5 w-5" />
                            <span>Documentación</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-blue-700/80 text-sm mb-4">
                            Accede a formatos y plantillas para el proceso de denuncias
                        </p>
                        <Button variant="outline" className="w-full border-blue-300 text-blue-700 hover:bg-blue-100">
                            Ver Formatos
                        </Button>
                    </CardContent>
                </Card>

                <Card className="border-amber-200 bg-amber-50/50">
                    <CardHeader>
                        <CardTitle className="text-amber-900 flex items-center space-x-2">
                            <Clock className="h-5 w-5" />
                            <span>Pendientes</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-amber-700/80 text-sm mb-4">
                            Revisa las denuncias que requieren tu atención inmediata
                        </p>
                        <Button variant="outline" className="w-full border-amber-300 text-amber-700 hover:bg-amber-100">
                            Ver Pendientes
                        </Button>
                    </CardContent>
                </Card>

                <Card className="border-green-200 bg-green-50/50">
                    <CardHeader>
                        <CardTitle className="text-green-900 flex items-center space-x-2">
                            <TrendingUp className="h-5 w-5" />
                            <span>Reportes</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-green-700/80 text-sm mb-4">
                            Genera reportes y estadísticas de tu gestión
                        </p>
                        <Button variant="outline" className="w-full border-green-300 text-green-700 hover:bg-green-100">
                            Generar Reporte
                        </Button>
                    </CardContent>
                </Card>
            </div>*/}
    </div>
  );
}
