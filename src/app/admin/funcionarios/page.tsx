// app/admin/funcionarios/page.tsx

"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Building2, FileUp, Pencil, Search, UserPlus, AlertTriangle, CheckCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { decodeEntities } from "@/lib/htmlEntities";
import { decodificarArchivo, filasDeFuncionarios, FilaFuncionario } from "@/lib/csv";

interface Funcionario {
  id: string;
  nombre: string;
  ci: string | null;
  cargo: string;
  dependencia: string;
  activo: boolean;
  _count?: { denuncias: number };
}

interface ResultadoImportacion {
  confirmado: boolean;
  nuevos: number;
  actualizados: number;
  errores: { fila: number; error: string }[];
}

const claseInput =
  "bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] placeholder:text-purple-400/60 h-[46px] px-4 rounded-[12px] focus:ring-0 focus:border-purple-500/60 border shadow-sm";

export default function GestionFuncionariosPage() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");

  // Alta y edición
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [editando, setEditando] = useState<Funcionario | null>(null);
  const [guardando, setGuardando] = useState(false);

  // Importación
  const archivoRef = useRef<HTMLInputElement>(null);
  const [filasImportar, setFilasImportar] = useState<FilaFuncionario[]>([]);
  const [nombreArchivo, setNombreArchivo] = useState("");
  const [vistaPrevia, setVistaPrevia] = useState<ResultadoImportacion | null>(null);
  const [importando, setImportando] = useState(false);

  const cargar = useCallback(async (q: string) => {
    try {
      const res = await fetch(`/api/funcionarios?todos=1&q=${encodeURIComponent(q)}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("No se pudo cargar el catálogo de funcionarios.");
      setFuncionarios(await res.json());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al cargar los funcionarios.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => cargar(busqueda), 300);
    return () => clearTimeout(t);
  }, [busqueda, cargar]);

  const abrirAlta = () => {
    setEditando(null);
    setDialogoAbierto(true);
  };

  const abrirEdicion = (f: Funcionario) => {
    setEditando(f);
    setDialogoAbierto(true);
  };

  const guardar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const datos = {
      nombre: fd.get("nombre"),
      ci: fd.get("ci"),
      cargo: fd.get("cargo"),
      dependencia: fd.get("dependencia"),
    };
    setGuardando(true);
    try {
      const res = await fetch(editando ? `/api/funcionarios/${editando.id}` : "/api/funcionarios", {
        method: editando ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(datos),
      });
      const respuesta = await res.json();
      if (!res.ok) throw new Error(respuesta.error || "No se pudo guardar.");
      toast.success(editando ? "Funcionario actualizado." : "Funcionario agregado al catálogo.");
      setDialogoAbierto(false);
      cargar(busqueda);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (f: Funcionario, activo: boolean) => {
    try {
      const res = await fetch(`/api/funcionarios/${f.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ activo }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "No se pudo cambiar el estado.");
      setFuncionarios((lista) => lista.map((x) => (x.id === f.id ? { ...x, activo } : x)));
      toast.success(activo ? "Funcionario activado." : "Funcionario desactivado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cambiar el estado.");
    }
  };

  const enviarImportacion = async (filas: FilaFuncionario[], confirmar: boolean) => {
    setImportando(true);
    try {
      const res = await fetch("/api/funcionarios/importar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ filas, confirmar }),
      });
      const resultado = await res.json();
      if (!res.ok) throw new Error(resultado.error || "No se pudo procesar el archivo.");
      setVistaPrevia(resultado);
      if (confirmar) {
        toast.success(
          `Importación completada: ${resultado.nuevos} nuevos y ${resultado.actualizados} actualizados.`,
        );
        cargar(busqueda);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo procesar el archivo.");
    } finally {
      setImportando(false);
    }
  };

  const seleccionarArchivo = async (event: ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    event.target.value = "";
    if (!archivo) return;
    if (archivo.size > 5 * 1024 * 1024) {
      toast.error("El archivo no debe superar los 5 MB.");
      return;
    }
    const texto = decodificarArchivo(await archivo.arrayBuffer());
    const { filas, faltan } = filasDeFuncionarios(texto);
    if (faltan.length > 0) {
      toast.error(`Faltan columnas en el archivo: ${faltan.join(", ")}.`);
      return;
    }
    setNombreArchivo(archivo.name);
    setFilasImportar(filas);
    setVistaPrevia(null);
    enviarImportacion(filas, false);
  };

  const cerrarImportacion = () => {
    setFilasImportar([]);
    setVistaPrevia(null);
    setNombreArchivo("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-[28px] font-bold tracking-tight text-purple-900">Catálogo de Funcionarios</h2>
          <p className="text-purple-700/70 text-[16px]">
            Funcionarios que pueden ser seleccionados como denunciados al registrar una denuncia
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <input ref={archivoRef} type="file" accept=".csv,text/csv" className="hidden" onChange={seleccionarArchivo} />
          <Button
            variant="outline"
            onClick={() => archivoRef.current?.click()}
            className="border-purple-300/40 bg-white/60 text-purple-700 h-[48px] rounded-[12px] text-[15px] font-semibold px-5"
          >
            <FileUp className="mr-2 h-5 w-5" strokeWidth={2} />
            Importar lista (CSV)
          </Button>
          <Button
            onClick={abrirAlta}
            className="bg-gradient-to-br from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 h-[48px] rounded-[12px] shadow-sm text-[15px] font-semibold px-5"
          >
            <UserPlus className="mr-2 h-5 w-5" strokeWidth={2} />
            Nuevo Funcionario
          </Button>
        </div>
      </div>

      {/* Resultado de la importación (vista previa y confirmación) */}
      {filasImportar.length > 0 && (
        <Card className="border-white/40 bg-white/60 backdrop-blur-2xl rounded-[24px] overflow-hidden">
          <CardHeader className="border-b border-purple-200/30 py-5 px-7">
            <CardTitle className="text-purple-900 text-[18px] flex items-center gap-2">
              <FileUp className="h-5 w-5" /> Importación de {nombreArchivo}
            </CardTitle>
            <CardDescription>
              {filasImportar.length} filas leídas. Cada funcionario se identifica por su CI: si ya existe, se actualizan sus datos.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-7 space-y-4">
            {importando && !vistaPrevia && <p className="text-[14px] text-purple-700">Revisando el archivo...</p>}
            {vistaPrevia && (
              <>
                <div className="flex flex-wrap gap-3 text-[14px]">
                  <Badge className="bg-green-100 text-green-800 border-green-200">{vistaPrevia.nuevos} nuevos</Badge>
                  <Badge className="bg-blue-100 text-blue-800 border-blue-200">{vistaPrevia.actualizados} se actualizarán</Badge>
                  <Badge className="bg-red-100 text-red-800 border-red-200">{vistaPrevia.errores.length} con errores</Badge>
                </div>
                {vistaPrevia.errores.length > 0 && (
                  <div className="max-h-48 overflow-y-auto rounded-[12px] border border-red-200 bg-red-50/60 p-3 text-[13px] text-red-800 space-y-1">
                    {vistaPrevia.errores.map((e) => (
                      <p key={e.fila} className="flex gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" /> Fila {e.fila}: {e.error}
                      </p>
                    ))}
                  </div>
                )}
                {vistaPrevia.confirmado ? (
                  <div className="flex items-center justify-between gap-3">
                    <p className="flex items-center gap-2 text-[14px] text-green-700 font-semibold">
                      <CheckCircle className="h-5 w-5" /> Importación completada.
                    </p>
                    <Button variant="outline" onClick={cerrarImportacion}>Cerrar</Button>
                  </div>
                ) : (
                  <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={cerrarImportacion}>Cancelar</Button>
                    <Button
                      disabled={importando || vistaPrevia.nuevos + vistaPrevia.actualizados === 0}
                      onClick={() => enviarImportacion(filasImportar, true)}
                      className="bg-purple-700 hover:bg-purple-800"
                    >
                      {importando
                        ? "Importando..."
                        : `Confirmar importación (${vistaPrevia.nuevos + vistaPrevia.actualizados} filas válidas)`}
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(139,92,246,0.08)] rounded-[24px] overflow-hidden">
        <CardHeader className="bg-gradient-to-br from-purple-50/60 via-violet-50/40 to-purple-50/60 border-b border-purple-200/30 py-6 px-7 space-y-4">
          <CardTitle className="text-purple-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
            <Building2 className="h-5 w-5" strokeWidth={1.8} />
            Funcionarios registrados ({funcionarios.length})
          </CardTitle>
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-500" />
            <Input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, cargo, juzgado o CI..."
              className={`${claseInput} pl-10`}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-7 text-purple-700">Cargando funcionarios...</p>
          ) : funcionarios.length === 0 ? (
            <p className="p-7 text-purple-700/70">
              No hay funcionarios{busqueda ? " que coincidan con la búsqueda" : " en el catálogo. Importe la lista o agréguelos a mano"}.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>CI</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Dependencia</TableHead>
                  <TableHead className="text-center">Denuncias</TableHead>
                  <TableHead className="text-center">Activo</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {funcionarios.map((f) => (
                  <TableRow key={f.id} className={f.activo ? "" : "opacity-60"}>
                    <TableCell className="font-semibold text-purple-900">{decodeEntities(f.nombre)}</TableCell>
                    <TableCell>{f.ci ?? "—"}</TableCell>
                    <TableCell>{decodeEntities(f.cargo)}</TableCell>
                    <TableCell>{decodeEntities(f.dependencia)}</TableCell>
                    <TableCell className="text-center">{f._count?.denuncias ?? 0}</TableCell>
                    <TableCell className="text-center">
                      <Switch
                        checked={f.activo}
                        onCheckedChange={(v) => cambiarEstado(f, v)}
                        aria-label={`${f.activo ? "Desactivar" : "Activar"} a ${decodeEntities(f.nombre)}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => abrirEdicion(f)} className="text-purple-700">
                        <Pencil className="h-4 w-4 mr-1" /> Editar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <p className="text-[13px] text-purple-700/70 px-1">
        Formato del archivo CSV: una fila de encabezados con las columnas <strong>CI</strong>, <strong>Nombre</strong>,{" "}
        <strong>Cargo</strong> y <strong>Dependencia</strong> (o Juzgado). Desde Excel: Archivo → Guardar como → CSV.
        Los funcionarios no se eliminan: se desactivan, para conservar sus denuncias pasadas.
      </p>

      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent className="rounded-[20px] max-w-lg">
          <form key={editando?.id ?? "nuevo"} onSubmit={guardar} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-purple-900">{editando ? "Editar funcionario" : "Nuevo funcionario"}</DialogTitle>
              <DialogDescription>Los datos se usan en el buscador del registro de denuncias.</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="f-nombre">Nombre completo</Label>
              <Input id="f-nombre" name="nombre" required minLength={3} maxLength={150} defaultValue={editando ? decodeEntities(editando.nombre) : ""} className={claseInput} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-cargo">Cargo</Label>
              <Input id="f-cargo" name="cargo" required minLength={2} maxLength={150} defaultValue={editando ? decodeEntities(editando.cargo) : ""} className={claseInput} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-dependencia">Dependencia (juzgado o unidad)</Label>
              <Input id="f-dependencia" name="dependencia" required minLength={2} maxLength={200} defaultValue={editando ? decodeEntities(editando.dependencia) : ""} className={claseInput} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-ci">CI (opcional, necesario para las importaciones)</Label>
              <Input id="f-ci" name="ci" maxLength={14} defaultValue={editando?.ci ?? ""} className={claseInput} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogoAbierto(false)}>Cancelar</Button>
              <Button type="submit" disabled={guardando} className="bg-purple-700 hover:bg-purple-800">
                {guardando ? "Guardando..." : "Guardar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
