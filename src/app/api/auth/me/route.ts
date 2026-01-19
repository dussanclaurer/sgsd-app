// app/api/auth/me/route.ts
import { NextRequest, NextResponse } from "next/server";
import { withAuthSimple, JwtPayload } from "@/lib/auth";

/**
 * GET /api/auth/me
 * Retorna información del usuario autenticado actual
 * 
 * ✅ CSRF PROTECTION: Usa httpOnly cookie automáticamente
 * Usado por el frontend para verificar sesión al cargar
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  return NextResponse.json({
    user: {
      id: user.userId,
      nombre: user.nombre,
      rol: user.rol,
    },
  });
}

export const GET = withAuthSimple(handleGET);
