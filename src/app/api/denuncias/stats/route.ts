// app/api/denuncias/stats/route.ts

import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { withAuthSimple, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

/**
 * GET /api/denuncias/stats
 * Obtiene estadísticas de denuncias
 * Requiere: autenticación
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
    const [total, en_observacion, admitida, rechazada, informes_finales] =
      await Promise.all([
        prisma.denuncia.count(),
        prisma.denuncia.count({ where: { estado:  "observacion" } }),
        prisma.denuncia.count({ where: { estado: "admitida" } }),
        prisma.denuncia.count({ where: { estado: "rechazada" } }),
        prisma.informeFinal.count(),
      ]);

    return NextResponse.json({
      total,
      en_observacion,
      admitida,
      rechazada,
      informes_finales,
    });
  } catch (error) {
    console.error("Error al obtener estadísticas:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado
export const GET = withAuthSimple(handleGET);
