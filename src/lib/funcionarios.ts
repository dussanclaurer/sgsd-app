// src/lib/funcionarios.ts
/**
 * Validación y normalización de los datos del catálogo de funcionarios
 * y de los denunciantes.
 */

import { sanitizeText } from "@/lib/sanitize";

/** Texto de búsqueda: sin acentos, en minúsculas y con espacios simples. */
export function normalizarBusqueda(...partes: (string | null | undefined)[]): string {
  return partes
    .filter(Boolean)
    .join(" ")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Palabras de una búsqueda, normalizadas (cada una debe aparecer en el texto de búsqueda). */
export function palabrasDeBusqueda(q: string | null): string[] {
  return normalizarBusqueda(q).split(" ").filter((p) => p.length > 0).slice(0, 6);
}

/**
 * CI boliviano: de 5 a 10 dígitos, con complemento opcional (p. ej. 1234567-1B).
 * Se normaliza a mayúsculas y sin espacios.
 */
export function normalizarCI(ci: unknown): string | null {
  if (typeof ci !== "string") return null;
  const limpio = ci.trim().toUpperCase().replace(/\s+/g, "-");
  return /^\d{5,10}(-[0-9A-Z]{1,3})?$/.test(limpio) ? limpio : null;
}

const NOMBRE_VALIDO = /^[\p{L}\s.'-]{3,150}$/u;

export interface DatosFuncionario {
  nombre: string;
  ci: string | null;
  cargo: string;
  dependencia: string;
  busqueda: string;
}

type Resultado<T> = { ok: true; datos: T } | { ok: false; error: string };

/** Valida y sanitiza los datos de un funcionario (alta manual, edición o importación). */
export function validarFuncionario(entrada: Record<string, unknown>): Resultado<DatosFuncionario> {
  const nombre = typeof entrada.nombre === "string" ? entrada.nombre.trim().replace(/\s+/g, " ") : "";
  const cargo = typeof entrada.cargo === "string" ? entrada.cargo.trim().replace(/\s+/g, " ") : "";
  const dependencia =
    typeof entrada.dependencia === "string" ? entrada.dependencia.trim().replace(/\s+/g, " ") : "";
  const ciTexto = typeof entrada.ci === "string" ? entrada.ci.trim() : "";

  if (!NOMBRE_VALIDO.test(nombre)) {
    return { ok: false, error: "El nombre debe tener entre 3 y 150 letras." };
  }
  if (cargo.length < 2 || cargo.length > 150) {
    return { ok: false, error: "El cargo debe tener entre 2 y 150 caracteres." };
  }
  if (dependencia.length < 2 || dependencia.length > 200) {
    return { ok: false, error: "La dependencia debe tener entre 2 y 200 caracteres." };
  }
  let ci: string | null = null;
  if (ciTexto) {
    ci = normalizarCI(ciTexto);
    if (!ci) return { ok: false, error: "El CI debe tener de 5 a 10 dígitos (complemento opcional, p. ej. 1234567-1B)." };
  }

  return {
    ok: true,
    datos: {
      nombre: sanitizeText(nombre),
      ci,
      cargo: sanitizeText(cargo),
      dependencia: sanitizeText(dependencia),
      busqueda: normalizarBusqueda(nombre, cargo, dependencia, ci),
    },
  };
}

export interface DatosDenunciante {
  nombre: string;
  ci: string;
  contacto: string | null;
}

/** Valida y sanitiza los datos de un denunciante. */
export function validarDenunciante(entrada: unknown): Resultado<DatosDenunciante> {
  if (!entrada || typeof entrada !== "object") {
    return { ok: false, error: "Datos del denunciante no válidos." };
  }
  const e = entrada as Record<string, unknown>;
  const nombre = typeof e.nombre === "string" ? e.nombre.trim().replace(/\s+/g, " ") : "";
  const contacto = typeof e.contacto === "string" ? e.contacto.trim() : "";
  if (!NOMBRE_VALIDO.test(nombre)) {
    return { ok: false, error: "El nombre del denunciante debe tener entre 3 y 150 letras." };
  }
  const ci = typeof e.ci === "string" && /^\d{6,10}$/.test(e.ci.trim()) ? e.ci.trim() : null;
  if (!ci) {
    return { ok: false, error: "La cédula del denunciante debe tener entre 6 y 10 dígitos." };
  }
  if (contacto.length > 150) {
    return { ok: false, error: "El contacto del denunciante no puede superar los 150 caracteres." };
  }
  return {
    ok: true,
    datos: { nombre: sanitizeText(nombre), ci, contacto: contacto ? sanitizeText(contacto) : null },
  };
}
