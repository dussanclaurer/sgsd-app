// app/api/auth/logout/route.ts
import { NextResponse, NextRequest } from "next/server";
import { validateOrigin, invalidOriginResponse } from "@/lib/auth";

/**
 * POST /api/auth/logout
 * Elimina la cookie de autenticación
 * 
 * PROTECCIÓN CSRF: Cookie httpOnly es eliminada
 */
export async function POST(request: NextRequest) {
  // PROTECCIÓN CSRF: validar el origen de la solicitud
  if (!validateOrigin(request)) {
    return invalidOriginResponse();
  }

  const response = NextResponse.json({ success: true });

  // Eliminar cookie estableciendo maxAge a 0
  response.cookies.set("authToken", "", {
    httpOnly: true,
    secure: process.env.SECURE_COOKIE === "true",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });

  return response;
}

