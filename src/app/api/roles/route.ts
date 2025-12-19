// app/api/roles/route.ts

import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { withAuthSimple, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

/**
 * GET /api/roles
 * Obtiene todos los roles (excepto administrador)
 * Requiere: rol de administrador
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
    const roles = await prisma.role.findMany({
      where: {
        nombre: {
          not: "administrador",
        },
      },
    });

    return NextResponse.json(roles);
  } catch (error) {
    console.error("Error al obtener los roles:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado con restricción de rol
export const GET = withAuthSimple(handleGET, ['administrador']);
