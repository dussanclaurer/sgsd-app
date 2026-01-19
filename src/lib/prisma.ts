// src/lib/prisma.ts
/**
 * Cliente Prisma centralizado con patrón Singleton
 * 
 * ✅ SEGURIDAD: Previene la creación de múltiples instancias de PrismaClient
 * que pueden agotar las conexiones disponibles a la base de datos.
 * 
 * En desarrollo, se reutiliza la instancia global para evitar problemas
 * con hot-reload de Next.js.
 */

import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export const prisma = global.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' 
    ? ['error', 'warn'] 
    : ['error'],
});

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

export default prisma;
