// src/components/denuncia/DocumentosDenuncia.tsx

"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, FileText, Paperclip, Upload } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { decodeEntities } from "@/lib/htmlEntities";

interface Documento {
  id: string;
  url_archivo: string;
  nombre_archivo: string;
  descripcion: string | null;
  fecha_subida: string;
  etapa: "REGISTRO" | "FISCALIZACION";
}

interface Props {
  denunciaId: string;
  /** El técnico puede seguir agregando documentos mientras la denuncia está en observación. */
  puedeSubir: boolean;
}

/**
 * Documentos presentados junto con la denuncia (etapa REGISTRO): la denuncia escrita,
 * la copia del CI, las pruebas del denunciante, etc.
 */
export default function DocumentosDenuncia({ denunciaId, puedeSubir }: Props) {
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [descargandoId, setDescargandoId] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      const res = await fetch(`/api/denuncias/${denunciaId}/evidencias`, { credentials: "include" });
      if (res.ok) {
        const todos: Documento[] = await res.json();
        setDocumentos(todos.filter((d) => d.etapa === "REGISTRO"));
      }
    } catch {
      // Si falla la carga, la tarjeta queda vacía
    }
  }, [denunciaId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const subir = async (event: FormEvent) => {
    event.preventDefault();
    if (!archivo) return;
    const fd = new FormData();
    fd.append("file", archivo);
    fd.append("description", descripcion);
    setSubiendo(true);
    try {
      const res = await fetch(`/api/denuncias/${denunciaId}/evidencias`, {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      if (!res.ok) throw new Error((await res.json()).error || "No se pudo subir el documento.");
      toast.success("Documento agregado a la denuncia.");
      setArchivo(null);
      setDescripcion("");
      (event.target as HTMLFormElement).reset();
      cargar();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo subir el documento.");
    } finally {
      setSubiendo(false);
    }
  };

  const descargar = async (doc: Documento) => {
    setDescargandoId(doc.id);
    try {
      const res = await fetch(doc.url_archivo, { credentials: "include" });
      if (!res.ok) throw new Error("No se pudo descargar el archivo.");
      const blob = new Blob([await res.arrayBuffer()], {
        type: res.headers.get("Content-Type") || "application/octet-stream",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.nombre_archivo;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo descargar el archivo.");
    } finally {
      setDescargandoId(null);
    }
  };

  if (documentos.length === 0 && !puedeSubir) return null;

  return (
    <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(14,165,233,0.08)] rounded-[24px] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
      <CardHeader className="bg-gradient-to-br from-sky-50/60 via-cyan-50/40 to-sky-50/60 backdrop-blur-xl border-b border-sky-200/30 py-6 px-7">
        <CardTitle className="text-sky-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
          <Paperclip className="h-5 w-5" strokeWidth={1.8} />
          <span>Documentos Presentados con la Denuncia</span>
        </CardTitle>
        <CardDescription className="text-sky-700/70 text-[14px]">
          Denuncia escrita, copia del CI, pruebas del denunciante y otros documentos recibidos al registrar.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-7 space-y-5">
        {documentos.length === 0 ? (
          <p className="text-[14px] text-sky-700/70 italic">No se adjuntaron documentos al registrar la denuncia.</p>
        ) : (
          <ul className="space-y-2.5">
            {documentos.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-[14px] border border-sky-200/50 bg-white/60"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <FileText className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" strokeWidth={1.8} />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-sky-900 break-all">{doc.nombre_archivo}</p>
                    {doc.descripcion && (
                      <p className="text-[13px] text-sky-700/80">{decodeEntities(doc.descripcion)}</p>
                    )}
                    <p className="text-[12px] text-slate-500">
                      {new Date(doc.fecha_subida).toLocaleDateString("es-ES")}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => descargar(doc)}
                  disabled={descargandoId === doc.id}
                  className="border-sky-300/50 text-sky-700 rounded-[10px]"
                >
                  <Download className="h-4 w-4 mr-1.5" />
                  {descargandoId === doc.id ? "Descargando..." : "Descargar"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        {puedeSubir && (
          <form onSubmit={subir} className="space-y-3 p-4 rounded-[16px] border border-sky-200/50 bg-sky-50/40">
            <p className="text-[14px] font-bold text-sky-900 flex items-center gap-2">
              <Upload className="h-4 w-4" /> Agregar documento
            </p>
            <Input
              type="file"
              required
              accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              className="bg-white/70 border-sky-300/40 h-[46px] rounded-[12px]"
            />
            <Input
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              maxLength={300}
              placeholder="Descripción (p. ej. Copia del CI del denunciante)"
              className="bg-white/70 border-sky-300/40 h-[46px] rounded-[12px]"
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={!archivo || subiendo} className="bg-sky-700 hover:bg-sky-800 rounded-[12px]">
                {subiendo ? "Subiendo..." : "Subir documento"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
