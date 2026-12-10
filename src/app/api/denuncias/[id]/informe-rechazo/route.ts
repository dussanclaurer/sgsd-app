// app/api/denuncias/[id]/informe-rechazo/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";
import { sanitizeAndValidateLongText } from "@/lib/sanitize";

/**
 * PATCH /api/denuncias/[id]/informe-rechazo
 * Actualiza el motivo de rechazo de una denuncia
 * Requiere: autenticación
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { motivo_rechazo } = await request.json();
    
    // SEGURIDAD: Validar y sanitizar motivo_rechazo
    const motivoCheck = sanitizeAndValidateLongText(motivo_rechazo, 'Motivo de rechazo');
    
    if (!motivoCheck.valid) {
      return NextResponse.json(
        { error: motivoCheck.error },
        { status: 400 }
      );
    }

    const { id } = await params;

    const denuncia = await prisma.denuncia.findUnique({
      where: { id },
      select: { estado: true, motivo_rechazo: true },
    });
    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada." },
        { status: 404 }
      );
    }
    if (denuncia.estado !== "rechazada") {
      return NextResponse.json(
        { error: "Solo se puede registrar el motivo de rechazo de una denuncia rechazada." },
        { status: 409 }
      );
    }
    if (denuncia.motivo_rechazo) {
      return NextResponse.json(
        { error: "El informe de rechazo ya fue registrado y no puede modificarse." },
        { status: 409 }
      );
    }

    const updatedDenuncia = await prisma.$transaction(async (tx) => {
      const actualizada = await tx.denuncia.update({
        where: { id },
        data: {
          motivo_rechazo: motivoCheck.sanitized,
        },
      });
      await registrarBitacora(tx, {
        denunciaId: id,
        usuarioId: user.userId,
        accion: "INFORME_RECHAZO_REGISTRADO",
        descripcion: "Informe de rechazo registrado.",
      });
      return actualizada;
    });

    return NextResponse.json(updatedDenuncia);
  } catch (e) {
    console.error("Error al guardar informe de rechazo:", e);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}

// SEGURIDAD: Middleware centralizado
export const PATCH = withAuth(handlePATCH, ['tecnico_control']);
