// app/api/denuncias/[id]/cronograma/aprobar-ampliacion/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma, EstadoAmpliacion } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";
import { addBusinessDays, DIAS_HABILES_AMPLIACION } from "@/lib/plazos";


/**
 * PATCH /api/denuncias/[id]/cronograma/aprobar-ampliacion
 * Aprueba o rechaza una solicitud de ampliación de plazo
 * Requiere: rol encargado_fiscalizacion
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params; 
    const { estado } = await request.json();

    if (
      estado !== EstadoAmpliacion.APROBADA &&
      estado !== EstadoAmpliacion.RECHAZADA
    ) {
      return NextResponse.json(
        { error: "Decisión no válida." },
        { status: 400 }
      );
    }

    const cronograma = await prisma.cronograma.findUnique({
      where: { denuncia_id: denunciaId },
    });
    if (!cronograma || cronograma.estado_ampliacion !== "SOLICITADA") {
      return NextResponse.json(
        { error: "No hay una ampliación pendiente para este caso." },
        { status: 404 }
      );
    }

    const dataToUpdate: {
      estado_ampliacion: EstadoAmpliacion;
      fecha_limite_final?: Date;
    } = {
      estado_ampliacion: estado,
    };

    if (estado === EstadoAmpliacion.APROBADA) {
      dataToUpdate.fecha_limite_final = addBusinessDays(
        new Date(cronograma.fecha_limite_inicial!),
        DIAS_HABILES_AMPLIACION
      );
    }

    const cronogramaActualizado = await prisma.$transaction(async (tx) => {
      const actualizado = await tx.cronograma.update({
        where: { denuncia_id: denunciaId },
        data: dataToUpdate,
        include: { actividades: { orderBy: { orden: "asc" } } },
      });
      const aprobada = estado === EstadoAmpliacion.APROBADA;
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: aprobada ? "AMPLIACION_APROBADA" : "AMPLIACION_RECHAZADA",
        descripcion: aprobada
          ? "Ampliación de plazo aprobada (5 días hábiles adicionales)."
          : "Ampliación de plazo rechazada.",
        detalle: aprobada
          ? { fecha_limite_final: dataToUpdate.fecha_limite_final?.toISOString() ?? null }
          : undefined,
      });
      return actualizado;
    });

    return NextResponse.json(cronogramaActualizado);
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al aprobar ampliación:", error.message);
    }
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}

// SEGURIDAD: Middleware centralizado con restricción de rol
export const PATCH = withAuth(handlePATCH, ['encargado_fiscalizacion']);
