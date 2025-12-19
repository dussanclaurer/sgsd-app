/**
 * Archivo de inicialización de la aplicación
 * Este archivo se ejecuta antes que cualquier otro código del servidor
 */

import { validateRequiredEnvVars } from './validateEnv';

// ✅ SEGURIDAD: Validar variables de entorno ANTES de iniciar
// Esto previene que la aplicación use valores por defecto inseguros
try {
  console.log('🔐 Validando variables de entorno...');
  validateRequiredEnvVars();
  console.log('✅ Variables de entorno validadas correctamente');
} catch (error) {
  if (error instanceof Error) {
    console.error(error.message);
  }
  console.error('\n❌ La aplicación no puede iniciar sin las variables de entorno requeridas.\n');
  process.exit(1); // Terminar la aplicación
}

export {}; // Hacer que este sea un módulo
