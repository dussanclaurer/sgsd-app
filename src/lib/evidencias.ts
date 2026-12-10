// src/lib/evidencias.ts
/**
 * Preparación y guardado de archivos de evidencia (uso en el servidor).
 * Reúne los pasos de seguridad que comparten el registro de la denuncia
 * (documentos presentados con la denuncia) y la carga de evidencias del detalle.
 */

import fs from "fs/promises";
import path from "path";
import { validateUploadedFile, sanitizeFileName, UPLOAD_DIR } from "@/lib/fileValidation";
import { sanitizeText } from "@/lib/sanitize";

export const MAX_ARCHIVOS_REGISTRO = 10;

export interface ArchivoPreparado {
  buffer: Buffer;
  nombreSeguro: string; // nombre criptográfico con el que se guarda en disco
  nombreOriginal: string; // nombre original sanitizado, para mostrar y descargar
  mimeType: string; // tipo real detectado por magic bytes
  descripcion: string | null;
}

/** Valida un archivo (magic bytes, tipo permitido, tamaño) y lo deja listo para guardar. */
export async function prepararArchivo(
  archivo: File,
  descripcion?: string | null,
): Promise<{ ok: true; archivo: ArchivoPreparado } | { ok: false; error: string }> {
  const buffer = Buffer.from(await archivo.arrayBuffer());
  const validacion = await validateUploadedFile(buffer, archivo.name, archivo.size);
  if (!validacion.valid) {
    return { ok: false, error: `${sanitizeFileName(archivo.name)}: ${validacion.error}` };
  }
  return {
    ok: true,
    archivo: {
      buffer,
      nombreSeguro: validacion.safeFileName!,
      nombreOriginal: sanitizeFileName(archivo.name),
      mimeType: validacion.mimeType!,
      descripcion: descripcion ? sanitizeText(descripcion) || null : null,
    },
  };
}

const rutaDe = (nombreSeguro: string) => path.join(process.cwd(), UPLOAD_DIR, nombreSeguro);

/** Escribe los archivos en el directorio privado de evidencias. */
export async function guardarArchivos(archivos: ArchivoPreparado[]) {
  await fs.mkdir(path.join(process.cwd(), UPLOAD_DIR), { recursive: true });
  for (const a of archivos) {
    await fs.writeFile(rutaDe(a.nombreSeguro), a.buffer);
  }
}

/** Elimina archivos ya escritos cuando la operación en la base de datos no se completa. */
export async function eliminarArchivos(archivos: ArchivoPreparado[]) {
  await Promise.all(archivos.map((a) => fs.unlink(rutaDe(a.nombreSeguro)).catch(() => undefined)));
}
