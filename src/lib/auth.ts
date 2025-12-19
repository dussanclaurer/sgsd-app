/**
 * Middleware de Autenticación y Autorización
 * 
 * SEGURIDAD: Este módulo centraliza toda la lógica de autenticación
 * eliminando código duplicado y facilitando actualizaciones de seguridad
 */

import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Interface del payload del JWT
 */
export interface JwtPayload {
  userId: string;
  nombre: string;
  rol: string;
}

/**
 * Verifica y decodifica un token JWT
 * ✅ SEGURIDAD: JWT_SECRET validado en lib/init.ts
 * 
 * @param token - Token JWT a verificar
 * @returns Payload decodificado o null si es inválido
 */
export function verifyToken(token: string): JwtPayload | null {
  try {
    const JWT_SECRET = process.env.JWT_SECRET!;
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Extrae el token JWT del header Authorization
 * 
 * @param request - Request de Next.js
 * @returns Token extraído o null si no existe
 */
export function extractTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  return authHeader.split(' ')[1];
}

/**
 * Valida que el usuario autenticado tenga uno de los roles permitidos
 * 
 * @param userRole - Rol del usuario
 * @param allowedRoles - Lista de roles permitidos
 * @returns true si el usuario tiene permiso
 */
export function hasRequiredRole(
  userRole: string,
  allowedRoles?: string[]
): boolean {
  if (!allowedRoles || allowedRoles.length === 0) {
    return true; // Sin restricción de roles
  }
  
  return allowedRoles.includes(userRole);
}

/**
 * Tipo para handlers de rutas que reciben el usuario autenticado
 */
export type AuthenticatedHandler<TParams = any> = (
  request: NextRequest,
  context: { params: TParams },
  user: JwtPayload
) => Promise<NextResponse>;

/**
 * Higher-Order Function que envuelve un handler con autenticación
 * 
 * Uso:
 * ```typescript
 * async function handleGET(request, context, user) {
 *   // user ya está autenticado y validado
 *   return NextResponse.json({ mensaje: `Hola ${user.nombre}` });
 * }
 * 
 * export const GET = withAuth(handleGET);
 * 
 * // Con restricción de roles:
 * export const POST = withAuth(handlePOST, ['administrador']);
 * ```
 * 
 * @param handler - Función que maneja la petición
 * @param allowedRoles - (Opcional) Array de roles permitidos
 * @returns Handler envuelto con autenticación
 */
export function withAuth<TParams = any>(
  handler: AuthenticatedHandler<TParams>,
  allowedRoles?: string[]
) {
  return async (
    request: NextRequest,
    context: { params: TParams }
  ): Promise<NextResponse> => {
    // 1. Extraer token
    const token = extractTokenFromRequest(request);
    
    if (!token) {
      return NextResponse.json(
        { error: 'No autorizado: Token no proporcionado' },
        { status: 401 }
      );
    }

    // 2. Verificar token
    const user = verifyToken(token);
    
    if (!user) {
      return NextResponse.json(
        { error: 'No autorizado: Token inválido o expirado' },
        { status: 401 }
      );
    }

    // 3. Verificar roles si es necesario
    if (allowedRoles && !hasRequiredRole(user.rol, allowedRoles)) {
      return NextResponse.json(
        { 
          error: 'Acceso denegado: No tiene los permisos necesarios',
          requiredRoles: allowedRoles,
          userRole: user.rol,
        },
        { status: 403 }
      );
    }

    // 4. Ejecutar handler con usuario autenticado
    try {
      return await handler(request, context, user);
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error en handler autenticado:', error.message);
      }
      return NextResponse.json(
        { error: 'Error interno del servidor' },
        { status: 500 }
      );
    }
  };
}

/**
 * Variante de withAuth para endpoints sin params
 * Útil para rutas como /api/usuarios (sin [id])
 */
export function withAuthSimple(
  handler: (request: NextRequest, user: JwtPayload) => Promise<NextResponse>,
  allowedRoles?: string[]
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    // 1. Extraer token
    const token = extractTokenFromRequest(request);
    
    if (!token) {
      return NextResponse.json(
        { error: 'No autorizado: Token no proporcionado' },
        { status: 401 }
      );
    }

    // 2. Verificar token
    const user = verifyToken(token);
    
    if (!user) {
      return NextResponse.json(
        { error: 'No autorizado: Token inválido o expirado' },
        { status: 401 }
      );
    }

    // 3. Verificar roles si es necesario
    if (allowedRoles && !hasRequiredRole(user.rol, allowedRoles)) {
      return NextResponse.json(
        { 
          error: 'Acceso denegado: No tiene los permisos necesarios',
          requiredRoles: allowedRoles,
          userRole: user.rol,
        },
        { status: 403 }
      );
    }

    // 4. Ejecutar handler
    try {
      return await handler(request, user);
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error en handler autenticado:', error.message);
      }
      return NextResponse.json(
        { error: 'Error interno del servidor' },
        { status: 500 }
      );
    }
  };
}

/**
 * Utilidad para verificar si un usuario es el owner de un recurso
 * 
 * @param user - Usuario autenticado
 * @param resourceOwnerId - ID del propietario del recurso
 * @returns true si el usuario es owner o admin
 */
export function isOwnerOrAdmin(user: JwtPayload, resourceOwnerId: string): boolean {
  return user.userId === resourceOwnerId || user.rol === 'administrador';
}
