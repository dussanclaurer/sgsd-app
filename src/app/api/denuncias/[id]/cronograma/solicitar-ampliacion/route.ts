// app/api/denuncias/[id]/cronograma/solicitar-ampliacion/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { withAuth, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

/**
 * POST /api/denuncias/[id]/cronograma/solicitar-ampliacion
 * Solicita una ampliación de plazo para un cronograma
 * Requiere: rol tecnico_control
 */
async function handlePOST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params;
    const { justificacion } = await request.json();

    if (!justificacion) {
      return NextResponse.json(
        { error: "La justificación es requerida." },
        { status: 400 }
      );
    }
    const cronograma = await prisma.cronograma.findUnique({
      where: { denuncia_id: denunciaId },
    });
    if (!cronograma || cronograma.estado !== "APROBADO") {
      return NextResponse.json(
        { error: "El cronograma no está aprobado." },
        { status: 403 }
      );
    }
    if (cronograma.ampliacion_solicitada) {
      return NextResponse.json(
        { error: "Ya se ha solicitado una ampliación para este caso." },
        { status: 409 }
      );
    }
    const cronogramaActualizado = await prisma.cronograma.update({
      where: { denuncia_id: denunciaId },
      data: {
        ampliacion_solicitada: true,
        estado_ampliacion: "SOLICITADA",
        justificacion_ampliacion: justificacion,
      },
    });
    return NextResponse.json(cronogramaActualizado);
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado con restricción de rol
export const POST = withAuth(handlePOST, ['tecnico_control']);
