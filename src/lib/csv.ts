// src/lib/csv.ts
/**
 * Lectura de archivos CSV en el navegador (lista de funcionarios para importar).
 * - Acepta separador ";" (Excel en español) o ",".
 * - Acepta UTF-8 y, si el archivo no es UTF-8 válido, Windows-1252 (Excel en Windows).
 * - Respeta campos entre comillas.
 */

/** Decodifica el archivo probando UTF-8 y, si falla, Windows-1252. */
export function decodificarArchivo(buffer: ArrayBuffer): string {
  let texto: string;
  try {
    texto = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    texto = new TextDecoder("windows-1252").decode(buffer);
  }
  return texto.replace(/^﻿/, "");
}

/** Divide el texto CSV en filas y campos. */
export function parsearCSV(texto: string): string[][] {
  const primeraLinea = texto.split(/\r?\n/, 1)[0] ?? "";
  const separador =
    (primeraLinea.match(/;/g)?.length ?? 0) >= (primeraLinea.match(/,/g)?.length ?? 0) ? ";" : ",";

  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let entreComillas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entreComillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          entreComillas = false;
        }
      } else {
        campo += c;
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === separador) {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = "";
    } else {
      campo += c;
    }
  }
  if (campo !== "" || fila.length > 0) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas.filter((f) => f.some((v) => v.trim() !== ""));
}

const normalizarEncabezado = (h: string) =>
  h.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

const COLUMNAS: Record<string, string[]> = {
  ci: ["ci", "cedula", "ceduladeidentidad", "carnet", "documento"],
  nombre: ["nombre", "nombres", "nombrecompleto", "funcionario"],
  cargo: ["cargo", "puesto"],
  dependencia: ["dependencia", "juzgado", "unidad", "oficina", "tribunal", "area"],
};

export interface FilaFuncionario {
  ci: string;
  nombre: string;
  cargo: string;
  dependencia: string;
}

/**
 * Convierte el CSV en filas de funcionarios usando la fila de encabezados.
 * Devuelve las columnas que faltan, si las hay.
 */
export function filasDeFuncionarios(texto: string): { filas: FilaFuncionario[]; faltan: string[] } {
  const [encabezados = [], ...datos] = parsearCSV(texto);
  const indices: Record<string, number> = {};
  encabezados.forEach((h, i) => {
    const n = normalizarEncabezado(h);
    for (const [clave, alias] of Object.entries(COLUMNAS)) {
      if (indices[clave] === undefined && alias.includes(n)) indices[clave] = i;
    }
  });
  const faltan = Object.keys(COLUMNAS).filter((c) => indices[c] === undefined);
  if (faltan.length > 0) return { filas: [], faltan };

  const filas = datos.map((f) => ({
    ci: (f[indices.ci] ?? "").trim(),
    nombre: (f[indices.nombre] ?? "").trim(),
    cargo: (f[indices.cargo] ?? "").trim(),
    dependencia: (f[indices.dependencia] ?? "").trim(),
  }));
  return { filas, faltan };
}
