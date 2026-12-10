// app/dashboard/denuncia/[id]/informe/ver/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { decodeEntities } from "@/lib/htmlEntities";
import {
  ArrowLeft,
  FileDown,
  FileText,
  Calendar,
  Download,
  Shield,
  BookOpen,
  Scale,
  TrendingUp,
  CheckCircle,
  Clock,
  Printer,
} from "lucide-react";

interface InformeFinal {
  id: string;
  fecha_creacion: string;
  antecedentes: string;
  marco_normativo: string;
  analisis_desarrollo: string;
  conclusiones: string;
  recomendaciones: string;
}

export default function VerInformeFinalPage() {
  const [informe, setInforme] = useState<InformeFinal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  useEffect(() => {
    if (!id) return;
    const fetchInforme = async () => {
      try {
        // PROTECCIÓN CSRF: httpOnly cookies se envían automáticamente
        const response = await fetch(`/api/denuncias/${id}/informe`, {
          credentials: 'include',
        });
        if (!response.ok) {
          throw new Error("No se pudo cargar el informe final.");
        }
        const data = await response.json();
        setInforme(data);
      } catch (error) {
        if (error instanceof Error) {
          toast.error(error.message);
        } else {
          toast.error("Ocurrió un error inesperado al cargar el informe.");
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchInforme();
  }, [id, router]);

  const handleExportPDF = async () => {
    setIsExporting(true);
    toast.info("Generando PDF...");

    try {
      // PROTECCIÓN CSRF: httpOnly cookies se envían automáticamente
      const response = await fetch(`/api/denuncias/${id}/informe/export`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error("No se pudo generar el PDF.");

      // Extraer nombre del archivo desde Content-Disposition (incluye codigo_denuncia)
      let filename = `Informe-Final-${id}.pdf`;
      const contentDisposition = response.headers.get("Content-Disposition");
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';\n]+)/i);
        if (filenameMatch?.[1]) {
          filename = decodeURIComponent(filenameMatch[1]);
        }
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast.success("PDF generado y descargado correctamente.");
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado al generar el PDF.");
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-100 via-teal-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center space-y-5">
          <div className="relative w-14 h-14 mx-auto">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-700 opacity-20 blur-md"></div>
            <div className="relative w-14 h-14 border-[3px] border-emerald-200/30 border-t-emerald-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-emerald-700 font-semibold text-[15px] tracking-wide">
            Cargando informe final...
          </p>
        </div>
      </div>
    );
  }

  if (!informe) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-100 via teal-50 to-emerald-50 flex items-center justify-center p-4">
        <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(239,68,68,0.15)] rounded-[24px] overflow-hidden max-w-md">
          <CardHeader className="bg-gradient-to-br from-red-50/60 via-orange-50/40 to-red-50/60 backdrop-blur-xl border-b border-red-200/30 text-center py-8">
            <div className="relative mx-auto mb-4">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-orange-600 rounded-[20px] blur-xl opacity-30 scale-110"></div>
              <div className="relative bg-gradient-to-br from-red-600 to-orange-700 p-4 rounded-[20px] shadow-[0_4px_20px_rgba(239,68,68,0.3)]">
                <FileText className="h-8 w-8 text-white drop-shadow-sm" strokeWidth={1.5} />
              </div>
            </div>
            <CardTitle className="text-[22px] font-bold text-red-900 tracking-tight">
              Informe no encontrado
            </CardTitle>
          </CardHeader>
          <CardContent className="p-7 text-center space-y-4">
            <p className="text-red-700/80 text-[14px] leading-relaxed">
              El informe solicitado no existe o no tienes acceso.
            </p>
            <Button asChild className="w-full bg-gradient-to-b from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 h-[48px] rounded-[12px] shadow-sm text-[15px] font-semibold">
              <Link href={`/dashboard/denuncia/${id}`}>
                Volver a los Detalles
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-100 via-teal-50 to-emerald-50 print:bg-white">
      {/* Header - Estilo iOS */}
      <header className="sticky top-0 z-10 border-b bg-white/70 backdrop-blur-2xl supports-[backdrop-filter]:bg-white/60 shadow-[0_1px_3px_rgba(16,185,129,0.08)] border-white/40 print:hidden">
        <div className="container flex h-[72px] items-center justify-between px-5 md:px-8">
          <Button
            variant="outline"
            asChild
            className="border-emerald-300/40 bg-white/60 backdrop-blur-sm text-emerald-700 hover:bg-emerald-50/80 hover:border-emerald-400/60 h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4 flex items-center gap-2.5"
          >
            <Link
              href={`/dashboard/denuncia/${id}`}
              className="flex items-center gap-2.5"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              <span className="tracking-wide">Volver a los Detalles</span>
            </Link>
          </Button>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-[15px] font-bold text-emerald-900">
                Informe Final
              </span>
            </div>

            <Button
              variant="secondary"
              onClick={handleExportPDF}
              disabled={isExporting}
              className="bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white h-[44px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[14px] font-semibold px-4"
            >
              {isExporting ? (
                <div className="flex items-center gap-2.5">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Generando...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <FileDown className="h-4 w-4" strokeWidth={2} />
                  <span>Exportar PDF</span>
                </div>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="container p-5 md:p-8 print:p-0">
        <Card className="w-full max-w-4xl mx-auto border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.12)] rounded-[24px] overflow-hidden print:shadow-none print:border-none print:bg-white">
          <CardHeader className="bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-emerald-50/60 backdrop-blur-xl border-b border-emerald-200/30 py-7 px-8 print:bg-white print:border-b">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 bg-emerald-100/60 backdrop-blur-sm rounded-[14px] print:bg-gray-100">
                  <FileText className="h-6 w-6 text-emerald-600" strokeWidth={1.8} />
                </div>
                <div>
                  <CardTitle className="text-[24px] font-bold text-emerald-900 tracking-tight print:text-emerald-800">
                    Informe Final
                  </CardTitle>
                  <CardDescription className="text-emerald-700/70 flex items-center gap-2 mt-1.5 text-[14px]">
                    <Calendar className="h-4 w-4" strokeWidth={1.8} />
                    <span>
                      Creado el:{" "}
                      {new Date(informe.fecha_creacion).toLocaleDateString(
                        "es-ES",
                        {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </span>
                  </CardDescription>
                </div>
              </div>
              <Badge
                variant="outline"
                className="border-emerald-300/40 bg-emerald-100/60 text-emerald-700 px-4 py-2 rounded-[10px] shadow-sm print:border-gray-300"
              >
                <CheckCircle className="h-3 w-3 mr-1.5" strokeWidth={2} />
                Finalizado
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-8 space-y-8 print:p-8">
            {/* Sección 1: Antecedentes - Blue */}
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100/80 backdrop-blur-sm rounded-[12px] flex items-center justify-center shadow-sm print:bg-gray-100">
                  <span className="text-blue-700 font-bold text-[15px] print:text-gray-700">
                    1
                  </span>
                </div>
                <h2 className="text-[20px] font-bold text-blue-900 tracking-tight print:text-gray-900">
                  Antecedentes
                </h2>
              </div>
              <div className="pl-13">
                <div className="p-5 border border-blue-200/40 rounded-[16px] bg-blue-50/40 backdrop-blur-sm print:bg-white print:border print:border-gray-200">
                  <p className="whitespace-pre-wrap text-justify text-blue-900/80 print:text-gray-700 leading-relaxed break-all text-[14px]">
                    {decodeEntities(informe.antecedentes)}
                  </p>
                </div>
              </div>
            </section>

            <Separator className="bg-blue-300/30 print:bg-gray-300" />

            {/* Sección 2: Marco Normativo - Purple */}
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100/80 backdrop-blur-sm rounded-[12px] flex items-center justify-center shadow-sm print:bg-gray-100">
                  <span className="text-purple-700 font-bold text-[15px] print:text-gray-700">
                    2
                  </span>
                </div>
                <h2 className="text-[20px] font-bold text-purple-900 tracking-tight print:text-gray-900">
                  Marco Normativo
                </h2>
              </div>
              <div className="pl-13">
                <div className="p-5 border border-purple-200/40 rounded-[16px] bg-purple-50/40 backdrop-blur-sm print:bg-white print:border print:border-gray-200">
                  <p className="whitespace-pre-wrap text-justify text-purple-900/80 print:text-gray-700 leading-relaxed break-all text-[14px]">
                    {decodeEntities(informe.marco_normativo) ||
                      "No se especificó marco normativo."}
                  </p>
                </div>
              </div>
            </section>

            <Separator className="bg-purple-300/30 print:bg-gray-300" />

            {/* Sección 3: Análisis y Desarrollo - Amber */}
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100/80 backdrop-blur-sm rounded-[12px] flex items-center justify-center shadow-sm print:bg-gray-100">
                  <span className="text-amber-700 font-bold text-[15px] print:text-gray-700">
                    3
                  </span>
                </div>
                <h2 className="text-[20px] font-bold text-amber-900 tracking-tight print:text-gray-900">
                  Análisis y Desarrollo
                </h2>
              </div>
              <div className="pl-13">
                <div className="p-5 border border-amber-200/40 rounded-[16px] bg-amber-50/40 backdrop-blur-sm print:bg-white print:border print:border-gray-200">
                  <p className="whitespace-pre-wrap text-justify text-amber-900/80 print:text-gray-700 leading-relaxed break-all text-[14px]">
                    {decodeEntities(informe.analisis_desarrollo) ||
                      "No se especificó análisis y desarrollo."}
                  </p>
                </div>
              </div>
            </section>

            <Separator className="bg-amber-300/30 print:bg-gray-300" />

            {/* Sección 4: Conclusiones - Green */}
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100/80 backdrop-blur-sm rounded-[12px] flex items-center justify-center shadow-sm print:bg-gray-100">
                  <span className="text-green-700 font-bold text-[15px] print:text-gray-700">
                    4
                  </span>
                </div>
                <h2 className="text-[20px] font-bold text-green-900 tracking-tight print:text-gray-900">
                  Conclusiones
                </h2>
              </div>
              <div className="pl-13">
                <div className="p-5 border border-green-200/40 rounded-[16px] bg-green-50/40 backdrop-blur-sm print:bg-white print:border print:border-gray-200">
                  <p className="whitespace-pre-wrap text-justify text-green-900/80 print:text-gray-700 leading-relaxed break-all text-[14px]">
                    {decodeEntities(informe.conclusiones)}
                  </p>
                </div>
              </div>
            </section>

            <Separator className="bg-green-300/30 print:bg-gray-300" />

            {/* Sección 5: Recomendaciones - Emerald */}
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100/80 backdrop-blur-sm rounded-[12px] flex items-center justify-center shadow-sm print:bg-gray-100">
                  <span className="text-emerald-700 font-bold text-[15px] print:text-gray-700">
                    5
                  </span>
                </div>
                <h2 className="text-[20px] font-bold text-emerald-900 tracking-tight print:text-gray-900">
                  Recomendaciones
                </h2>
              </div>
              <div className="pl-13">
                <div className="p-5 border border-emerald-200/40 rounded-[16px] bg-emerald-50/40 backdrop-blur-sm print:bg-white print:border print:border-gray-200">
                  <p className="whitespace-pre-wrap text-justify text-emerald-900/80 print:text-gray-700 leading-relaxed break-all text-[14px]">
                    {decodeEntities(informe.recomendaciones)}
                  </p>
                </div>
              </div>
            </section>

            {/* Información de Cierre - Estilo iOS */}
            <div className="border-t border-emerald-300/30 pt-6 mt-8 print:border-t print:border-gray-300">
              <div className="flex flex-col sm:flex-row justify-between items-center text-[13px] text-emerald-700/60 print:text-gray-600">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4" strokeWidth={1.8} />
                  <span>Informe generado automáticamente por el sistema</span>
                </div>
                <div className="mt-2 sm:mt-0">
                  <span>ID: {id}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
