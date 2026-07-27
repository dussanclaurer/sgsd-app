// app/dashboard/denuncia/[id]/informe/page.tsx

"use client";

import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"; 
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { FormEvent, useState, useEffect } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  FileText,
  Save,
  User,
  Briefcase,
  Hash,
  BookOpen,
  Scale,
  AlertTriangle,
  ClipboardList,
  CheckCircle,
} from "lucide-react";

export default function InformeFinalPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [isLoading, setIsLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const [formData, setFormData] = useState({
    destinatario_nombre: "",
    destinatario_cargo: "",
    referencia: "",
    antecedentes: "",
    marco_normativo: "",
    analisis_desarrollo: "",
    conclusiones: "",
    recomendaciones: "",
  });

  const STORAGE_KEY = `informe_borrador_${id}`;

  useEffect(() => {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData) {
      try {
        setFormData(JSON.parse(savedData));
        toast.info("Se ha restaurado un borrador pendiente.");
      } catch (error) {
        console.error("Error al leer el borrador", error);
      }
    }
  }, [id, STORAGE_KEY]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData, STORAGE_KEY]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePreSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (
      !formData.destinatario_nombre.trim() ||
      !formData.destinatario_cargo.trim() ||
      !formData.referencia.trim() ||
      !formData.antecedentes.trim() ||
      !formData.conclusiones.trim() ||
      !formData.recomendaciones.trim()
    ) {
      toast.error("Por favor, complete todos los campos obligatorios (*).");
      return;
    }

    setShowConfirmDialog(true);
  };

  const executeFinalSubmit = async () => {
    setIsLoading(true);

    try {
      // PROTECCIÓN CSRF: httpOnly cookies se envían automáticamente
      const response = await fetch(`/api/denuncias/${id}/informe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Error al guardar el informe.");
      }

      localStorage.removeItem(STORAGE_KEY);

      toast.success("Informe final guardado correctamente.");
      router.push(`/dashboard/denuncia/${id}`);
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
      setIsLoading(false); 
      setShowConfirmDialog(false);
    }
  };

  const getSectionCompletion = (field: keyof typeof formData) => {
    return formData[field].length > 0;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-100 via-teal-50 to-emerald-50">
      {/* Header - Estilo iOS */}
      <header className="sticky top-0 z-10 border-b bg-white/70 backdrop-blur-2xl supports-[backdrop-filter]:bg-white/60 shadow-[0_1px_3px_rgba(16,185,129,0.08)] border-white/40">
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

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100/60 backdrop-blur-sm rounded-[12px]">
              <FileText className="h-5 w-5 text-emerald-600" strokeWidth={1.8} />
            </div>
            <span className="text-[15px] font-bold text-emerald-900">
              Informe Final
            </span>
          </div>
        </div>
      </header>

      <main className="container flex justify-center p-5 md:p-8">
        <form onSubmit={handlePreSubmit} className="w-full max-w-4xl">
          <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(16,185,129,0.12)] rounded-[24px] overflow-hidden">
            <CardHeader className="bg-gradient-to-br from-emerald-50/60 via-teal-50/40 to-emerald-50/60 backdrop-blur-xl border-b border-emerald-200/30 py-7 px-8">
              <div className="flex items-center gap-3.5">
                <div className="p-2.5 bg-emerald-100/60 backdrop-blur-sm rounded-[14px]">
                  <ClipboardList className="h-6 w-6 text-emerald-600" strokeWidth={1.8} />
                </div>
                <div>
                  <CardTitle className="text-[24px] font-bold text-emerald-900 tracking-tight">
                    Redactar Informe Final
                  </CardTitle>
                  <CardDescription className="text-emerald-700/70 text-[15px] mt-1.5">
                    Complete las cinco secciones del informe. Esta acción es
                    definitiva.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-8 space-y-8">
              {/* Alerta Informativa - Estilo iOS */}
              <div className="bg-blue-50/60 backdrop-blur-sm border border-blue-200/40 rounded-[16px] p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" strokeWidth={1.8} />
                  <div className="space-y-2">
                    <h4 className="font-bold text-blue-900 text-[15px]">
                      Información importante
                    </h4>
                    <ul className="text-[13px] text-blue-700 space-y-1.5 list-disc list-inside leading-relaxed">
                      <li>
                        Su progreso se guarda automáticamente en este navegador.
                      </li>
                      <li>
                        Una vez enviado, el informe no podrá ser modificado.
                      </li>
                      <li>Los campos marcados con * son obligatorios.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Sección 1: Encabezado del Informe - Estilo iOS */}
              <div className="space-y-6">
                <div className="flex items-center gap-2.5">
                  <FileText className="h-5 w-5 text-emerald-600" strokeWidth={1.8} />
                  <h3 className="text-[18px] font-bold text-emerald-900 tracking-tight">
                    Encabezado del Informe
                  </h3>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-2.5">
                    <label className="text-[14px] font-bold text-emerald-900 flex items-center gap-2">
                      <User className="h-4 w-4" strokeWidth={2} />
                      <span>A: *</span>
                    </label>
                    <Input
                      name="destinatario_nombre"
                      placeholder="Nombre del Destinatario"
                      required
                      className="bg-white/70 backdrop-blur-sm border-emerald-300/30 text-emerald-900 text-[15px] placeholder:text-emerald-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-emerald-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-emerald-400/50"
                      value={formData.destinatario_nombre}
                      onChange={(e) =>
                        handleInputChange("destinatario_nombre", e.target.value)
                      }
                    />
                  </div>
                  <div className="space-y-2.5">
                    <label className="text-[14px] font-bold text-emerald-900 flex items-center gap-2">
                      <Briefcase className="h-4 w-4" strokeWidth={2} />
                      <span>Cargo del Destinatario: *</span>
                    </label>
                    <Input
                      name="destinatario_cargo"
                      placeholder="Cargo del Destinatario"
                      required
                      className="bg-white/70 backdrop-blur-sm border-emerald-300/30 text-emerald-900 text-[15px] placeholder:text-emerald-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-emerald-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-emerald-400/50"
                      value={formData.destinatario_cargo}
                      onChange={(e) =>
                        handleInputChange("destinatario_cargo", e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-[14px] font-bold text-emerald-900 flex items-center gap-2">
                    <Hash className="h-4 w-4" strokeWidth={2} />
                    <span>Referencia (REF): *</span>
                  </label>
                  <Input
                    name="referencia"
                    placeholder="Asunto del informe"
                    required
                    className="bg-white/70 backdrop-blur-sm border-emerald-300/30 text-emerald-900 text-[15px] placeholder:text-emerald-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-emerald-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-emerald-400/50"
                    value={formData.referencia}
                    onChange={(e) =>
                      handleInputChange("referencia", e.target.value)
                    }
                  />
                </div>
              </div>

              <Separator className="bg-emerald-300/30" />

              {/* Sección 2: Cuerpo del Informe - Estilo iOS */}
              <div className="space-y-7">
                {/* 1. Antecedentes - Blue */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[14px] font-bold text-blue-900 flex items-center gap-2.5">
                      <span className="bg-blue-100/80 text-blue-800 px-2.5 py-1.5 rounded-[8px] text-[13px] font-bold shadow-sm">
                        1
                      </span>
                      <span>Antecedentes *</span>
                    </label>
                    {getSectionCompletion("antecedentes") && (
                      <CheckCircle className="h-4 w-4 text-green-500" strokeWidth={2} />
                    )}
                  </div>
                  <Textarea
                    name="antecedentes"
                    required
                    className="min-h-[120px] bg-white/70 backdrop-blur-sm border-blue-300/30 text-blue-900 text-[15px] placeholder:text-blue-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-blue-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-blue-400/50 resize-vertical"
                    placeholder="Describa los hechos..."
                    value={formData.antecedentes}
                    onChange={(e) =>
                      handleInputChange("antecedentes", e.target.value)
                    }
                  />
                </div>

                {/* 2. Marco Normativo - Purple */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[14px] font-bold text-purple-900 flex items-center gap-2.5">
                      <span className="bg-purple-100/80 text-purple-800 px-2.5 py-1.5 rounded-[8px] text-[13px] font-bold shadow-sm">
                        2
                      </span>
                      <span>Marco Normativo</span>
                    </label>
                    {getSectionCompletion("marco_normativo") && (
                      <CheckCircle className="h-4 w-4 text-green-500" strokeWidth={2} />
                    )}
                  </div>
                  <Textarea
                    name="marco_normativo"
                    className="min-h-[120px] bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] placeholder:text-purple-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-purple-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-purple-400/50 resize-vertical"
                    placeholder="Leyes, reglamentos y normativa aplicable..."
                    value={formData.marco_normativo}
                    onChange={(e) =>
                      handleInputChange("marco_normativo", e.target.value)
                    }
                  />
                </div>

                {/* 3. Análisis y Desarrollo - Amber */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[14px] font-bold text-amber-900 flex items-center gap-2.5">
                      <span className="bg-amber-100/80 text-amber-800 px-2.5 py-1.5 rounded-[8px] text-[13px] font-bold shadow-sm">
                        3
                      </span>
                      <span>Análisis y Desarrollo del Caso</span>
                    </label>
                    {getSectionCompletion("analisis_desarrollo") && (
                      <CheckCircle className="h-4 w-4 text-green-500" strokeWidth={2} />
                    )}
                  </div>
                  <Textarea
                    name="analisis_desarrollo"
                    className="min-h-[150px] bg-white/70 backdrop-blur-sm border-amber-300/30 text-amber-900 text-[15px] placeholder:text-amber-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-amber-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-amber-400/50 resize-vertical"
                    placeholder="Análisis detallado de los hechos investigados..."
                    value={formData.analisis_desarrollo}
                    onChange={(e) =>
                      handleInputChange("analisis_desarrollo", e.target.value)
                    }
                  />
                </div>

                {/* 4. Conclusiones - Green */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[14px] font-bold text-green-900 flex items-center gap-2.5">
                      <span className="bg-green-100/80 text-green-800 px-2.5 py-1.5 rounded-[8px] text-[13px] font-bold shadow-sm">
                        4
                      </span>
                      <span>Conclusiones *</span>
                    </label>
                    {getSectionCompletion("conclusiones") && (
                      <CheckCircle className="h-4 w-4 text-green-500" strokeWidth={2} />
                    )}
                  </div>
                  <Textarea
                    name="conclusiones"
                    required
                    className="min-h-[150px] bg-white/70 backdrop-blur-sm border-green-300/30 text-green-900 text-[15px] placeholder:text-green-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-green-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-green-400/50 resize-vertical"
                    placeholder="Conclusiones alcanzadas tras la investigación..."
                    value={formData.conclusiones}
                    onChange={(e) =>
                      handleInputChange("conclusiones", e.target.value)
                    }
                  />
                </div>

                {/* 5. Recomendaciones - Emerald */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[14px] font-bold text-emerald-900 flex items-center gap-2.5">
                      <span className="bg-emerald-100/80 text-emerald-800 px-2.5 py-1.5 rounded-[8px] text-[13px] font-bold shadow-sm">
                        5
                      </span>
                      <span>Recomendaciones *</span>
                    </label>
                    {getSectionCompletion("recomendaciones") && (
                      <CheckCircle className="h-4 w-4 text-green-500" strokeWidth={2} />
                    )}
                  </div>
                  <Textarea
                    name="recomendaciones"
                    required
                    className="min-h-[120px] bg-white/70 backdrop-blur-sm border-emerald-300/30 text-emerald-900 text-[15px] placeholder:text-emerald-400/60 p-4 rounded-[14px] focus:ring-0 focus:border-emerald-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-emerald-400/50 resize-vertical"
                    placeholder="Recomendaciones o medidas sugeridas..."
                    value={formData.recomendaciones}
                    onChange={(e) =>
                      handleInputChange("recomendaciones", e.target.value)
                    }
                  />
                </div>
              </div>

              {/* Botones de Acción - Estilo iOS */}
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-emerald-300/30">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push(`/dashboard/denuncia/${id}`)}
                  className="border-emerald-300/40 bg-white/60 backdrop-blur-sm text-emerald-700 hover:bg-emerald-50/80 hover:border-emerald-400/60 h-[52px] rounded-[12px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold"
                  disabled={isLoading}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" strokeWidth={2} />
                  Cancelar
                </Button>
                
                <Button
                  type="submit"
                  size="lg"
                  disabled={isLoading}
                  className="bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 h-[52px] rounded-[12px] flex-1 shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold active:scale-[0.98]"
                >
                  <Save className="mr-2 h-5 w-5" strokeWidth={2} />
                  Guardar Informe Final Definitivo
                </Button>
              </div>

              {/* Información Final - Estilo iOS */}
              <div className="text-center">
                <div className="flex items-center justify-center gap-2.5 text-[13px] text-emerald-700/60">
                  <Scale className="h-4 w-4" strokeWidth={1.8} />
                  <span>
                    Este informe representa la conclusión oficial del proceso de
                    investigación
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </form>
      </main>

      {/* AlertDialog - Estilo iOS */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent className="border-white/40 bg-white/95 backdrop-blur-2xl rounded-[20px] shadow-[0_8px_32px_rgba(16,185,129,0.15)]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-emerald-900 flex items-center gap-2.5 text-[20px] font-bold">
              <AlertTriangle className="h-5 w-5 text-orange-500" strokeWidth={1.8} />
              ¿Confirmar envío definitivo?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-600 text-[14px] leading-relaxed mt-2">
              Está a punto de guardar el informe final. Esta acción cerrará el caso
              y <strong>no podrá realizar modificaciones posteriores</strong>.
              <br /><br />
              ¿Está seguro de que la información es correcta?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3">
            <AlertDialogCancel disabled={isLoading} className="h-[42px] rounded-[10px] px-5 text-[14px] font-semibold">Revisar de nuevo</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault(); 
                executeFinalSubmit();
              }}
              className="bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 h-[42px] rounded-[10px] px-5 text-[14px] font-semibold shadow-sm hover:shadow-md transition-all duration-300"
              disabled={isLoading}
            >
              {isLoading ? "Guardando..." : "Sí, guardar informe"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}