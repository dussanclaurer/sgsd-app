// src/components/denuncia/SelectorFuncionarios.tsx

"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Search, X, UserPlus, Building2, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { decodeEntities } from "@/lib/htmlEntities";

export interface FuncionarioOpcion {
  id: string;
  nombre: string;
  ci: string | null;
  cargo: string;
  dependencia: string;
}

interface Props {
  seleccionados: FuncionarioOpcion[];
  onChange: (funcionarios: FuncionarioOpcion[]) => void;
}

const MAX_DENUNCIADOS = 10;

const claseInput =
  "bg-white/70 backdrop-blur-sm border-blue-300/30 text-blue-900 text-[15px] placeholder:text-blue-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-blue-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-blue-400/50";

/**
 * Buscador para seleccionar del catálogo a los funcionarios denunciados.
 * Si el funcionario no está en el catálogo, se puede agregar desde aquí mismo.
 */
export default function SelectorFuncionarios({ seleccionados, onChange }: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<FuncionarioOpcion[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const contenedorRef = useRef<HTMLDivElement>(null);

  // Búsqueda con espera de 300 ms para no consultar en cada tecla
  useEffect(() => {
    const texto = busqueda.trim();
    if (texto.length < 2) {
      setResultados([]);
      return;
    }
    setBuscando(true);
    const temporizador = setTimeout(async () => {
      try {
        const res = await fetch(`/api/funcionarios?q=${encodeURIComponent(texto)}`, {
          credentials: "include",
        });
        if (res.ok) setResultados(await res.json());
      } catch {
        // Un fallo de red momentáneo solo deja la lista vacía
      } finally {
        setBuscando(false);
      }
    }, 300);
    return () => clearTimeout(temporizador);
  }, [busqueda]);

  // Cerrar la lista al hacer clic fuera
  useEffect(() => {
    const alHacerClic = (e: MouseEvent) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    };
    document.addEventListener("mousedown", alHacerClic);
    return () => document.removeEventListener("mousedown", alHacerClic);
  }, []);

  const agregar = (f: FuncionarioOpcion) => {
    if (seleccionados.some((s) => s.id === f.id)) return;
    if (seleccionados.length >= MAX_DENUNCIADOS) {
      toast.error(`Puede seleccionar como máximo ${MAX_DENUNCIADOS} funcionarios.`);
      return;
    }
    onChange([...seleccionados, f]);
    setBusqueda("");
    setResultados([]);
    setAbierto(false);
  };

  const quitar = (id: string) => onChange(seleccionados.filter((s) => s.id !== id));

  const crearFuncionario = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation(); // no enviar el formulario de la denuncia
    const fd = new FormData(event.currentTarget);
    setGuardando(true);
    try {
      const res = await fetch("/api/funcionarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          nombre: fd.get("nombre"),
          ci: fd.get("ci"),
          cargo: fd.get("cargo"),
          dependencia: fd.get("dependencia"),
        }),
      });
      const datos = await res.json();
      if (!res.ok) throw new Error(datos.error || "No se pudo agregar el funcionario.");
      toast.success("Funcionario agregado al catálogo.");
      agregar(datos);
      setDialogoAbierto(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo agregar el funcionario.");
    } finally {
      setGuardando(false);
    }
  };

  const disponibles = resultados.filter((r) => !seleccionados.some((s) => s.id === r.id));

  return (
    <div className="space-y-3">
      {/* Funcionarios seleccionados */}
      {seleccionados.length > 0 && (
        <ul className="space-y-2">
          {seleccionados.map((f) => (
            <li
              key={f.id}
              className="flex items-start justify-between gap-3 p-3 rounded-[12px] bg-white/80 border border-blue-200/60 shadow-sm"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-blue-900">{decodeEntities(f.nombre)}</p>
                <p className="text-[12px] text-blue-700/80">
                  {decodeEntities(f.cargo)} · {decodeEntities(f.dependencia)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => quitar(f.id)}
                className="text-blue-500 hover:text-red-600 p-1 rounded-md"
                aria-label={`Quitar a ${decodeEntities(f.nombre)}`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Buscador */}
      <div ref={contenedorRef} className="relative">
        <Search className="absolute left-3.5 top-[16px] h-4 w-4 text-blue-500" strokeWidth={2} />
        <Input
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          placeholder="Buscar funcionario por nombre, cargo, juzgado o CI..."
          className={`${claseInput} pl-10`}
          aria-label="Buscar funcionario denunciado"
        />
        {abierto && busqueda.trim().length >= 2 && (
          <div className="absolute z-20 mt-1.5 w-full rounded-[14px] border border-blue-200/60 bg-white/95 backdrop-blur-xl shadow-lg max-h-72 overflow-y-auto">
            {buscando ? (
              <p className="flex items-center gap-2 p-3 text-[13px] text-blue-600">
                <Loader2 className="h-4 w-4 animate-spin" /> Buscando...
              </p>
            ) : disponibles.length === 0 ? (
              <p className="p-3 text-[13px] text-slate-500">No se encontraron funcionarios.</p>
            ) : (
              disponibles.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => agregar(f)}
                  className="w-full text-left p-3 hover:bg-blue-50 border-b border-blue-100/60 last:border-b-0"
                >
                  <p className="text-[14px] font-semibold text-blue-900">{decodeEntities(f.nombre)}</p>
                  <p className="text-[12px] text-blue-700/80 flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5" />
                    {decodeEntities(f.cargo)} · {decodeEntities(f.dependencia)}
                    {f.ci ? ` · CI ${f.ci}` : ""}
                  </p>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 text-[13px] text-blue-700/70 px-1">
        <span>Seleccione uno o más funcionarios del catálogo.</span>
        <button
          type="button"
          onClick={() => setDialogoAbierto(true)}
          className="flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-900"
        >
          <UserPlus className="h-4 w-4" /> ¿No está en la lista? Agregar
        </button>
      </div>

      {/* Alta rápida de un funcionario que no está en el catálogo */}
      <Dialog open={dialogoAbierto} onOpenChange={setDialogoAbierto}>
        <DialogContent className="rounded-[20px] max-w-lg">
          <form onSubmit={crearFuncionario} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-blue-900">Agregar funcionario al catálogo</DialogTitle>
              <DialogDescription>
                Quedará disponible para futuras denuncias. El administrador puede corregir sus datos más adelante.
              </DialogDescription>
            </DialogHeader>
            <Input name="nombre" required minLength={3} maxLength={150} placeholder="Nombre completo" className={claseInput} />
            <Input name="cargo" required minLength={2} maxLength={150} placeholder="Cargo (p. ej. Juez Público Civil 2.º)" className={claseInput} />
            <Input name="dependencia" required minLength={2} maxLength={200} placeholder="Juzgado o unidad (p. ej. Juzgado Público Civil 2.º de Trinidad)" className={claseInput} />
            <Input name="ci" maxLength={14} placeholder="CI (opcional)" className={claseInput} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogoAbierto(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando} className="bg-blue-700 hover:bg-blue-800">
                {guardando ? "Guardando..." : "Agregar y seleccionar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
