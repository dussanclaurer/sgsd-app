// app/api/denuncias/[id]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, EstadoDenuncia } from "@prisma/client";
import { withAuth, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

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

/**
 * PATCH /api/denuncias/[id]
 * Actualiza el estado de una denuncia
 * Requiere: autenticación
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { estado } = await request.json();
    if (!Object.values(EstadoDenuncia).includes(estado)) {
      return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
    }

    const { id } = await params;

    const updatedDenuncia = await prisma.denuncia.update({
      where: { id },
      data: { estado },
    });

    return NextResponse.json(updatedDenuncia);
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
export const PATCH = withAuth(handlePATCH);
