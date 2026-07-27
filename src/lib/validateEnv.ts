/**
 * Validación de Variables de Entorno Obligatorias
 * 
 * Este módulo asegura que todas las variables de entorno críticas
 * estén definidas antes de iniciar la aplicación.
 * 
 * SEGURIDAD: Previene el uso de valores por defecto inseguros como
 * 'default-secret-key' que comprometerían la seguridad del sistema.
 */

interface EnvConfig {
  JWT_SECRET: string;
  DATABASE_URL: string;
}

/**
 * Valida que todas las variables de entorno requeridas estén presentes
 * @throws Error si alguna variable requerida no está definida
 */
export function validateRequiredEnvVars(): EnvConfig {
  const required = ['JWT_SECRET', 'DATABASE_URL'] as const;
  const missing: string[] = [];
  
  for (const key of required) {
    if (!process.env[key] || process.env[key]?.trim() === '') {
      missing.push(key);
    }
  }
  
  if (missing.length > 0) {
    const errorMessage = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
❌ ERROR CRÍTICO: Variables de entorno faltantes
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Las siguientes variables de entorno son OBLIGATORIAS
pero no están definidas:

${missing.map(key => `  • ${key}`).join('\n')}

ACCIÓN REQUERIDA:
1. Copia el archivo .env.example a .env
2. Define valores seguros para todas las variables
3. Para JWT_SECRET, genera un valor aleatorio con:
   
   openssl rand -base64 64
   
   O en Node.js:
   node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"

4. Reinicia la aplicación

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    `.trim();
    
    throw new Error(errorMessage);
  }
  
  // Validaciones adicionales de seguridad
  validateJWTSecret(process.env.JWT_SECRET!);
  validateDatabaseURL(process.env.DATABASE_URL!);
  
  return {
    JWT_SECRET: process.env.JWT_SECRET!,
    DATABASE_URL: process.env.DATABASE_URL!,
  };
}

/**
 * Valida que el JWT_SECRET sea lo suficientemente seguro
 */
function validateJWTSecret(secret: string): void {
  // Verificar que no sea un valor inseguro conocido
  const insecureValues = [
    'default-secret-key',
    'secret',
    'mysecret',
    'test',
    'development',
    '123456',
    'password',
    'admin',
  ];
  
  const secretLower = secret.toLowerCase();
  
  if (insecureValues.some(insecure => secretLower.includes(insecure))) {
    throw new Error(
      `❌ JWT_SECRET contiene un valor inseguro. ` +
      `Genera un secret criptográficamente seguro con: openssl rand -base64 64`
    );
  }
  
  // Verificar longitud mínima (al menos 32 caracteres)
  if (secret.length < 32) {
    throw new Error(
      `❌ JWT_SECRET debe tener al menos 32 caracteres de longitud. ` +
      `Actualmente tiene ${secret.length}. ` +
      `Genera uno nuevo con: openssl rand -base64 64`
    );
  }
}

/**
 * Valida el formato básico de DATABASE_URL
 */
function validateDatabaseURL(url: string): void {
  if (!url.startsWith('postgresql://') && !url.startsWith('postgres://')) {
    throw new Error(
      `❌ DATABASE_URL debe empezar con 'postgresql://' o 'postgres://'. ` +
      `Formato actual inválido.`
    );
  }
  
  // Advertencia si no usa SSL (solo advertencia, no error)
  if (!url.includes('sslmode=require') && !url.includes('ssl=true')) {
    console.warn(
      `ATENCIÓN:  ADVERTENCIA: DATABASE_URL no especifica SSL. ` +
      `Considera agregar '?sslmode=require' para mayor seguridad.`
    );
  }
}

/**
 * Obtiene las variables de entorno validadas de forma segura
 * Solo debe usarse después de llamar validateRequiredEnvVars()
 */
export function getEnvConfig(): EnvConfig {
  return {
    JWT_SECRET: process.env.JWT_SECRET!,
    DATABASE_URL: process.env.DATABASE_URL!,
  };
}

