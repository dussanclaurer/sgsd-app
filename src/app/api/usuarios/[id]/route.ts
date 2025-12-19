// app/api/usuarios/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { withAuth, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

/**
 * PUT /api/usuarios/[id]
 * Actualiza el estado activo de un usuario
 * Requiere: rol de administrador
 */
async function handlePUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: userId } = await params;
    const body = await request.json();
    const { activo } = body;

    if (typeof activo !== "boolean") {
      return NextResponse.json(
        { error: "El campo 'activo' debe ser un booleano." },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { activo },
    });

    const { ...userWithoutPassword } = updatedUser;
    return NextResponse.json(userWithoutPassword);
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al actualizar usuario:", error.message);
    }
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado con restricción de rol
export const PUT = withAuth(handlePUT, ['administrador']);
