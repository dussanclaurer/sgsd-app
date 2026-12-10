// app/api/denuncias/[id]/estado/route.ts

import { NextResponse, NextRequest } from "next/server";
import { EstadoDenuncia } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";

/**
 * PATCH /api/denuncias/[id]/estado
 * Actualiza el estado de una denuncia
 * Requiere: rol tecnico_control
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params;
    const { estado } = await request.json();

    // Desde "observacion" solo se puede admitir o rechazar la denuncia
    if (estado !== EstadoDenuncia.admitida && estado !== EstadoDenuncia.rechazada) {
      return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
    }

    const denuncia = await prisma.denuncia.findUnique({
      where: { id: denunciaId },
      select: { estado: true },
    });
    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada" },
        { status: 404 }
      );
    }
    if (denuncia.estado !== EstadoDenuncia.observacion) {
      return NextResponse.json(
        { error: "Solo se puede admitir o rechazar una denuncia en observación." },
        { status: 409 }
      );
    }

    const updatedDenuncia = await prisma.$transaction(async (tx) => {
      const actualizada = await tx.denuncia.update({
        where: { id: denunciaId },
        data: { estado },
      });
      const admitida = estado === EstadoDenuncia.admitida;
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: admitida ? "DENUNCIA_ADMITIDA" : "DENUNCIA_RECHAZADA",
        descripcion: admitida ? "Denuncia admitida." : "Denuncia rechazada.",
        detalle: { estado_anterior: denuncia.estado, estado_nuevo: estado },
      });
      return actualizada;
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

// SEGURIDAD: Middleware centralizado
export const PATCH = withAuth(handlePATCH, ['tecnico_control']);
