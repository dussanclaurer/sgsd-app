// src/lib/sanitize.ts
/**
 * Librería de Sanitización de Entrada
 * 
 * SEGURIDAD: Previene ataques XSS (Cross-Site Scripting) sanitizando
 * todas las entradas de usuario antes de almacenarlas en la base de datos.
 * 
 * IMPORTANTE: Esta sanitización es una capa adicional de seguridad.
 * El frontend ya tiene CSP headers configurados en next.config.ts
 */

import validator from 'validator';
import DOMPurify from 'isomorphic-dompurify';

/**
 * Sanitiza texto plano, removiendo/escapando caracteres HTML peligrosos
 * Ideal para: nombres, descripciones cortas, campos de texto
 */
export function sanitizeText(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  // Trim espacios y escapar HTML
  return validator.escape(input.trim());
}

/**
 * Sanitiza HTML, permitiendo solo tags seguros (ninguno por defecto)
 * Ideal para: campos que NO deberían contener HTML
 */
export function sanitizeHTML(input: string): string {
  if (!input || typeof input !== 'string') return '';
  
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [], // No permitir ningún tag HTML
    ALLOWED_ATTR: [], // No permitir ningún atributo
    KEEP_CONTENT: true, // Mantener el contenido de texto
    // Conservar también el texto de <script>/<style> como texto plano:
    // "<script>alert(1)</script>" -> "alert(1)" (la etiqueta se elimina, el texto queda)
    FORBID_CONTENTS: [],
    // Evita que un <script> al inicio del texto se mueva al <head> y se pierda todo el contenido
    FORCE_BODY: true,
  });
}

/**
 * Sanitiza objeto JSON recursivamente
 * Ideal para: denunciantes, denunciados, y otros objetos complejos
 */
export function sanitizeJSON(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (typeof obj === 'string') {
    return sanitizeText(obj);
  }
  
  if (typeof obj === 'number' || typeof obj === 'boolean') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeJSON(item));
  }
  
  if (typeof obj === 'object') {
    const sanitized: Record<string, any> = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        sanitized[key] = sanitizeJSON(obj[key]);
      }
    }
    return sanitized;
  }
  
  return obj;
}

/**
 * Validación específica para denunciantes/denunciados
 */
export interface Persona {
  nombre: string;
  [key: string]: any;
}

export function validatePersona(persona: any): persona is Persona {
  return (
    persona &&
    typeof persona === 'object' &&
    typeof persona.nombre === 'string' &&
    persona.nombre.trim().length >= 3 &&
    persona.nombre.trim().length <= 200
  );
}

export function validatePersonaArray(arr: any): arr is Persona[] {
  return (
    Array.isArray(arr) &&
    arr.length > 0 &&
    arr.every(validatePersona)
  );
}

/**
 * Valida que un string no esté vacío y tenga longitud razonable
 */
export function validateRequiredText(
  text: any,
  minLength: number = 10,
  maxLength: number = 10000
): boolean {
  return (
    typeof text === 'string' &&
    text.trim().length >= minLength &&
    text.trim().length <= maxLength
  );
}

/**
 * Valida email (útil para futuras funcionalidades)
 */
export function validateEmail(email: string): boolean {
  return validator.isEmail(email);
}

/**
 * Sanitiza y valida un relato de hechos o descripción larga
 */
export function sanitizeAndValidateLongText(
  input: any,
  fieldName: string = 'texto'
): { valid: boolean; sanitized: string; error?: string } {
  if (!validateRequiredText(input, 10, 50000)) {
    return {
      valid: false,
      sanitized: '',
      error: `${fieldName} debe tener entre 10 y 50,000 caracteres`,
    };
  }
  
  const sanitized = sanitizeHTML(input);

  // Validar también DESPUÉS de sanitizar: si al quitar las etiquetas HTML no queda
  // texto suficiente, se rechaza en lugar de guardar un campo vacío
  if (sanitized.trim().length < 10) {
    return {
      valid: false,
      sanitized: '',
      error: `${fieldName} debe contener al menos 10 caracteres de texto (no se admiten etiquetas HTML)`,
    };
  }

  return {
    valid: true,
    sanitized,
  };
}

