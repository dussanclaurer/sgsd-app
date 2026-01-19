// src/lib/rateLimit.ts
/**
 * Rate Limiting en Memoria (Sin Redis)
 * 
 * ✅ SEGURIDAD: Protege endpoint de login contra brute-force attacks
 * 
 * NOTA: Esta implementación usa memoria del proceso. Si el servidor se reinicia,
 * los contadores se resetean. Para producción de alta escala con múltiples
 * instancias, considerar migrar a Upstash Redis o similar.
 */

interface RateLimitRecord {
  count: number;
  resetAt: number;
  blockedUntil?: number;
}

// Almacén en memoria de intentos por IP
const loginAttempts = new Map<string, RateLimitRecord>();

// Configuración
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutos
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutos de bloqueo

/**
 * Limpia registros expirados para evitar memory leaks
 * Se ejecuta automáticamente cada 30 minutos
 */
function cleanupExpiredRecords() {
  const now = Date.now();
  for (const [ip, record] of loginAttempts.entries()) {
    if (now > record.resetAt && (!record.blockedUntil || now > record.blockedUntil)) {
      loginAttempts.delete(ip);
    }
  }
}

// Ejecutar limpieza cada 30 minutos
setInterval(cleanupExpiredRecords, 30 * 60 * 1000);

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  blockedUntil?: number;
}

/**
 * Verifica si una IP puede intentar login
 * @param ip Dirección IP del cliente
 * @returns Objeto con estado del rate limit
 */
export function checkLoginRateLimit(ip: string): RateLimitResult {
  const now = Date.now();
  const record = loginAttempts.get(ip);

  // Si no existe registro o expiró, crear nuevo
  if (!record || now > record.resetAt) {
    const newRecord: RateLimitRecord = {
      count: 1,
      resetAt: now + WINDOW_MS,
    };
    loginAttempts.set(ip, newRecord);
    
    return {
      allowed: true,
      remaining: MAX_ATTEMPTS - 1,
      resetAt: newRecord.resetAt,
    };
  }

  // Si está bloqueado
  if (record.blockedUntil && now < record.blockedUntil) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: record.resetAt,
      blockedUntil: record.blockedUntil,
    };
  }

  // Si alcanzó el límite, bloquear
  if (record.count >= MAX_ATTEMPTS) {
    record.blockedUntil = now + BLOCK_DURATION_MS;
    record.resetAt = record.blockedUntil; // Extender ventana hasta fin del bloqueo
    
    return {
      allowed: false,
      remaining: 0,
      resetAt: record.resetAt,
      blockedUntil: record.blockedUntil,
    };
  }

  // Incrementar contador
  record.count++;
  
  return {
    allowed: true,
    remaining: MAX_ATTEMPTS - record.count,
    resetAt: record.resetAt,
  };
}

/**
 * Resetea el contador para una IP (útil tras login exitoso)
 * @param ip Dirección IP del cliente
 */
export function resetLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

/**
 * Obtiene estadísticas del rate limiter (para debugging/monitoring)
 */
export function getRateLimitStats(): {
  totalIPs: number;
  blockedIPs: number;
} {
  const now = Date.now();
  let blockedCount = 0;
  
  for (const record of loginAttempts.values()) {
    if (record.blockedUntil && now < record.blockedUntil) {
      blockedCount++;
    }
  }
  
  return {
    totalIPs: loginAttempts.size,
    blockedIPs: blockedCount,
  };
}
