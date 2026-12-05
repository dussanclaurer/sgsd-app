// app/api/denuncias/[id]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";

/**
 * GET /api/denuncias/[id]
 * Obtiene una denuncia por ID
 * Requiere: autenticación
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id } = await params;
    const denuncia = await prisma.denuncia.findUnique({
      where: { id },
    });

    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json(denuncia);
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
