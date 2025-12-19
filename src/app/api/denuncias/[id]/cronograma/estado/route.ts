// app/api/denuncias/[id]/cronograma/estado/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, EstadoCronograma } from "@prisma/client";
import { withAuth, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

function addBusinessDays(startDate: Date, days: number): Date {
  const currentDate = new Date(startDate);
  let addedDays = 0;
  while (addedDays < days) {
    currentDate.setDate(currentDate.getDate() + 1);
    const dayOfWeek = currentDate.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }
  return currentDate;
}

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
      dataToUpdate.fecha_limite_inicial = addBusinessDays(fechaAprobacion, 10);
    }

    const cronogramaActualizado = await prisma.cronograma.update({
      where: { denuncia_id: denunciaId },
      data: dataToUpdate,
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

// ✅ SEGURIDAD: Middleware centralizado con restricción de rol
export const PATCH = withAuth(handlePATCH, ['encargado_fiscalizacion']);
