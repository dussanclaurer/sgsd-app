// app/api/auth/logout/route.ts
import { NextResponse, NextRequest } from "next/server";

/**
 * POST /api/auth/logout
 * Elimina la cookie de autenticación
 * 
 * ✅ CSRF PROTECTION: Cookie httpOnly es eliminada
 */
export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true });

  // Eliminar cookie estableciendo maxAge a 0
  response.cookies.set("authToken", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 0,
    path: "/",
  });

  return response;
}
