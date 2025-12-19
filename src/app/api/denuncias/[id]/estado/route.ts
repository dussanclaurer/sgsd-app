// app/api/denuncias/[id]/estado/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, EstadoDenuncia } from "@prisma/client";
import { withAuth, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

/**
 * PATCH /api/denuncias/[id]/estado
 * Actualiza el estado de una denuncia
 * Requiere: autenticación
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params;
    const { estado } = await request.json();

    if (!Object.values(EstadoDenuncia).includes(estado)) {
      return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
    }

    const updatedDenuncia = await prisma.denuncia.update({
      where: { id: denunciaId },
      data: { estado },
    });

    return NextResponse.json(updatedDenuncia);
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al actualizar estado:", error.message);
    }
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado
export const PATCH = withAuth(handlePATCH);
