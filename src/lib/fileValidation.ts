/**
 * Configuración y Validación de Uploads de Archivos
 * 
 * SEGURIDAD: Este módulo previene ataques como Remote Code Execution (RCE),
 * Path Traversal, XSS Stored, y DoS mediante validación exhaustiva de archivos
 */

import { fileTypeFromBuffer } from 'file-type';
import crypto from 'crypto';
import path from 'path';

/**
 * Configuración de tipos MIME permitidos
 * Solo se permiten documentos e imágenes comunes
 */
export const ALLOWED_MIME_TYPES = [
  // PDFs
  'application/pdf',
  
  // Imágenes
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  
  // Documentos de Word
  'application/msword', // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  
  // Documentos de Excel (opcional, descomenta si necesitas)
  // 'application/vnd.ms-excel', // .xls
  // 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
] as const;

/**
 * Mapeo de extensiones permitidas por tipo MIME
 */
export const MIME_TO_EXTENSION: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

/**
 * Tamaño máximo permitido: 10MB
 * Ajusta según necesidades (ej: 5MB = 5 * 1024 * 1024)
 */
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Directorio para almacenar archivos subidos (PRIVADO, no público)
 */
export const UPLOAD_DIR = 'private/uploads';

/**
 * Resultado de la validación de archivo
 */
export interface FileValidationResult {
  valid: boolean;
  error?: string;
  mimeType?: string;
  extension?: string;
  safeFileName?: string;
}

/**
 * Valida un archivo subido verificando:
 * 1. Tamaño del archivo
 * 2. Tipo MIME real (magic bytes, no solo extensión)
 * 3. Que el tipo esté en la lista permitida
 * 
 * @param buffer - Buffer del archivo
 * @param originalFileName - Nombre original del archivo (solo para referencia)
 * @param fileSize - Tamaño del archivo en bytes
 * @returns Resultado de la validación
 */
export async function validateUploadedFile(
  buffer: Buffer,
  originalFileName: string,
  fileSize: number
): Promise<FileValidationResult> {
  
  // 1. Validar tamaño
  if (fileSize > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `El archivo excede el tamaño máximo permitido de ${MAX_FILE_SIZE / 1024 / 1024}MB`,
    };
  }

  if (fileSize === 0) {
    return {
      valid: false,
      error: 'El archivo está vacío',
    };
  }

  // 2. Detectar tipo REAL del archivo (magic bytes)
  const fileType = await fileTypeFromBuffer(buffer);
  
  if (!fileType) {
    return {
      valid: false,
      error: 'No se pudo determinar el tipo de archivo. Asegúrate de subir un archivo válido.',
    };
  }

  // 3. Verificar que el tipo detectado esté permitido
  if (!ALLOWED_MIME_TYPES.includes(fileType.mime as any)) {
    return {
      valid: false,
      error: `Tipo de archivo no permitido: ${fileType.mime}. Solo se permiten: PDF, imágenes (JPG, PNG, GIF, WebP) y documentos de Word (DOC, DOCX)`,
    };
  }

  // 4. Generar nombre seguro (sin usar nombre original para prevenir Path Traversal)
  const safeFileName = generateSafeFileName(fileType.ext);

  return {
    valid: true,
    mimeType: fileType.mime,
    extension: fileType.ext,
    safeFileName,
  };
}

/**
 * Genera un nombre de archivo seguro y único
 * Usa crypto.randomBytes para evitar colisiones y ataques de path traversal
 * 
 * @param extension - Extensión del archivo (validada)
 * @returns Nombre de archivo seguro
 */
export function generateSafeFileName(extension: string): string {
  const randomName = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  return `${timestamp}-${randomName}.${extension}`;
}

/**
 * Sanitiza el nombre de archivo original para mostrarlo al usuario
 * Remueve caracteres peligrosos pero mantiene el nombre legible
 * 
 * @param fileName - Nombre original del archivo
 * @returns Nombre sanitizado
 */
export function sanitizeFileName(fileName: string): string {
  // Remover caracteres peligrosos: /, \, .., null bytes, etc.
  return fileName
    .replace(/[\/\\\0<>:"|?*]/g, '_') // Reemplazar caracteres peligrosos
    .replace(/\.\.+/g, '.') // Prevenir path traversal con ..
    .replace(/^\.+/, '') // Remover puntos al inicio
    .substring(0, 255); // Limitar longitud
}

/**
 * Formatea el tamaño de archivo a formato legible
 * @param bytes - Tamaño en bytes
 * @returns String formateado (ej: "1.5 MB")
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Obtiene la descripción del tipo de archivo para mostrar al usuario
 */
export function getFileTypeDescription(mimeType: string): string {
  const descriptions: Record<string, string> = {
    'application/pdf': 'Documento PDF',
    'image/jpeg': 'Imagen JPEG',
    'image/jpg': 'Imagen JPG',
    'image/png': 'Imagen PNG',
    'image/gif': 'Imagen GIF',
    'image/webp': 'Imagen WebP',
    'application/msword': 'Documento Word (.doc)',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Documento Word (.docx)',
  };
  
  return descriptions[mimeType] || 'Archivo';
}
