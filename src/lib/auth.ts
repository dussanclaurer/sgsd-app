/**
 * Middleware de Autenticación y Autorización
 * 
 * SEGURIDAD: Este módulo centraliza toda la lógica de autenticación
 * eliminando código duplicado y facilitando actualizaciones de seguridad
 */

import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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
 * SEGURIDAD: JWT_SECRET validado en lib/init.ts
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
 * Extrae el token JWT del request
 * Prioridad: 1) httpOnly cookie, 2) Authorization header (fallback para compatibilidad)
 * 
 * @param request - Request de Next.js
 * @returns Token extraído o null si no existe
 */
export function extractTokenFromRequest(request: NextRequest): string | null {
  // PROTECCIÓN CSRF: Prioridad 1 - Leer de httpOnly cookie (nuevo sistema seguro)
  const cookieToken = request.cookies.get('authToken')?.value;
  if (cookieToken) {
    return cookieToken;
  }

  // ATENCIÓN: FALLBACK: Leer de Authorization header (compatibilidad temporal)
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
 * Valida que el request provenga del mismo origen (protección CSRF).
 * Compara Origin o, en su defecto, Referer con Host.
 * Si no llega ninguna de las dos cabeceras, la solicitud se RECHAZA,
 * porque no hay información suficiente para validar su origen (RNF002).
 *
 * @param request - Request de Next.js
 * @returns true si el origen es válido
 */
export function validateOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');

  if (!host) {
    return false;
  }

  const source = origin ?? referer;

  // SEGURIDAD: Sin Origin ni Referer no es posible validar el origen -> rechazar
  if (!source) {
    return false;
  }

  try {
    return new URL(source).host === host;
  } catch {
    return false;
  }
}

/**
 * Respuesta estándar para solicitudes con origen inválido
 */
export function invalidOriginResponse(): NextResponse {
  return NextResponse.json(
    { error: 'Acceso denegado: Origen de request inválido' },
    { status: 403 }
  );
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
 * Pipeline común de seguridad para todas las rutas protegidas:
 * 0. CSRF (validación de origen en métodos mutantes)
 * 1. Extracción del token (cookie httpOnly)
 * 2. Verificación del JWT
 * 3. Verificación de que el usuario siga ACTIVO en la base de datos
 *    (una cuenta desactivada pierde el acceso inmediatamente, aunque su
 *    token aún no haya expirado) y de que su rol no haya cambiado
 * 4. Autorización por rol (RBAC)
 */
async function authenticateRequest(
  request: NextRequest,
  allowedRoles?: string[]
): Promise<{ user: JwtPayload } | { response: NextResponse }> {
  // 0. PROTECCIÓN CSRF: Para requests mutantes, validar origen
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
    if (!validateOrigin(request)) {
      return { response: invalidOriginResponse() };
    }
  }

  // 1. Extraer token
  const token = extractTokenFromRequest(request);
  if (!token) {
    return {
      response: NextResponse.json(
        { error: 'No autorizado: Token no proporcionado' },
        { status: 401 }
      ),
    };
  }

  // 2. Verificar token
  const user = verifyToken(token);
  if (!user) {
    return {
      response: NextResponse.json(
        { error: 'No autorizado: Token inválido o expirado' },
        { status: 401 }
      ),
    };
  }

  // 3. Verificar que la cuenta siga activa y con el mismo rol
  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { activo: true, rol: { select: { nombre: true } } },
  });
  if (!dbUser || !dbUser.activo) {
    return {
      response: NextResponse.json(
        { error: 'No autorizado: La cuenta está desactivada' },
        { status: 401 }
      ),
    };
  }
  const currentUser: JwtPayload = { ...user, rol: dbUser.rol.nombre };

  // 4. Verificar roles si es necesario
  if (allowedRoles && !hasRequiredRole(currentUser.rol, allowedRoles)) {
    return {
      response: NextResponse.json(
        { error: 'No tiene permiso para acceder a este recurso' },
        { status: 403 }
      ),
    };
  }

  return { user: currentUser };
}

/**
 * Higher-Order Function que envuelve un handler con autenticación
 *
 * Uso:
 * ```typescript
 * export const GET = withAuth(handleGET);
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
    try {
      const auth = await authenticateRequest(request, allowedRoles);
      if ('response' in auth) return auth.response;
      return await handler(request, context, auth.user);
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
    try {
      const auth = await authenticateRequest(request, allowedRoles);
      if ('response' in auth) return auth.response;
      return await handler(request, auth.user);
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

