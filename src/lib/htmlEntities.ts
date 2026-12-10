// src/lib/htmlEntities.ts
/**
 * Decodificación de entidades para MOSTRAR texto almacenado.
 *
 * Al guardar, sanitizeText (validator.escape) y sanitizeHTML (DOMPurify) convierten
 * caracteres como & < > " ' / en entidades (&amp; &lt; ... &#x2F;). Eso protege la base
 * de datos, pero al renderizar el texto con React (que ya escapa por sí mismo) las
 * entidades aparecerían tal cual en pantalla ("1245&#x2F;2026").
 *
 * Esta función revierte SOLO esas entidades, en una sola pasada (sin doble decodificación),
 * y debe usarse únicamente para mostrar texto como TEXTO (nodos de React, PDF, value de un
 * <textarea>). Nunca para insertar HTML con dangerouslySetInnerHTML.
 */
const ENTIDADES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
  "&#x2F;": "/",
  "&#x5C;": "\\",
  "&#96;": "`",
};

export function decodeEntities(valor?: string | null): string {
  if (!valor) return "";
  return valor.replace(/&(?:amp|lt|gt|quot|#x27|#x2F|#x5C|#96);/g, (m) => ENTIDADES[m]);
}
