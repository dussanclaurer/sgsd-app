// app/api/usuarios/[id]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";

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

    // Un administrador no puede desactivar su propia cuenta (evita quedar sin acceso)
    if (userId === user.userId && activo === false) {
      return NextResponse.json(
        { error: "No puede desactivar su propia cuenta." },
        { status: 400 }
      );
    }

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

    // SEGURIDAD: Nunca devolver el hash de la contraseña al cliente
    const { password_hash: _password_hash, ...userWithoutPassword } = updatedUser;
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

// SEGURIDAD: Middleware centralizado con restricción de rol
export const PUT = withAuth(handlePUT, ['administrador']);
