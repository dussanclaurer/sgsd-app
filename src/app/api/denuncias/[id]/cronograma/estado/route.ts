// app/api/denuncias/[id]/cronograma/estado/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma, EstadoCronograma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";
import { addBusinessDays, DIAS_HABILES_EJECUCION } from "@/lib/plazos";


/**
 * PATCH /api/denuncias/[id]/cronograma/estado
 * Actualiza el estado de un cronograma (aprobado/rechazado)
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
      estado !== EstadoCronograma.APROBADO &&
      estado !== EstadoCronograma.RECHAZADO
    ) {
      return NextResponse.json({ error: "Estado no válido." }, { status: 400 });
    }

    // Solo se puede decidir sobre un cronograma que está pendiente de aprobación
    const cronogramaActual = await prisma.cronograma.findUnique({
      where: { denuncia_id: denunciaId },
    });
    if (!cronogramaActual) {
      return NextResponse.json(
        { error: "Cronograma no encontrado." },
        { status: 404 }
      );
    }
    if (cronogramaActual.estado !== EstadoCronograma.PENDIENTE) {
      return NextResponse.json(
        { error: "Solo se puede aprobar o rechazar un cronograma pendiente." },
        { status: 409 }
      );
    }

    const dataToUpdate: {
      estado: EstadoCronograma;
      fecha_aprobacion?: Date;
      fecha_limite_inicial?: Date;
    } = {
      estado,
    };

    if (estado === EstadoCronograma.APROBADO) {
      const fechaAprobacion = new Date();
      dataToUpdate.fecha_aprobacion = fechaAprobacion;
      dataToUpdate.fecha_limite_inicial = addBusinessDays(fechaAprobacion, DIAS_HABILES_EJECUCION);
    }

    const cronogramaActualizado = await prisma.$transaction(async (tx) => {
      const actualizado = await tx.cronograma.update({
        where: { denuncia_id: denunciaId },
        data: dataToUpdate,
        include: { actividades: { orderBy: { orden: "asc" } } },
      });
      const aprobado = estado === EstadoCronograma.APROBADO;
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: aprobado ? "CRONOGRAMA_APROBADO" : "CRONOGRAMA_RECHAZADO",
        descripcion: aprobado
          ? "Cronograma aprobado. Se calculó la fecha límite de ejecución."
          : "Cronograma rechazado.",
        detalle: aprobado
          ? { fecha_limite_inicial: dataToUpdate.fecha_limite_inicial?.toISOString() ?? null }
          : undefined,
      });
      return actualizado;
    });

    return NextResponse.json(cronogramaActualizado);
  } catch (error) {
    if (error instanceof Error) {
      console.error(
        "Error al actualizar estado del cronograma:",
        error.message
      );
    }
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}

// SEGURIDAD: Middleware centralizado con restricción de rol
export const PATCH = withAuth(handlePATCH, ['encargado_fiscalizacion']);
