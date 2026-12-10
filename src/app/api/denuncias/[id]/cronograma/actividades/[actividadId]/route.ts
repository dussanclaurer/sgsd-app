// app/api/denuncias/[id]/cronograma/actividades/[actividadId]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { EstadoActividad } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";

const NOMBRE_ESTADO: Record<EstadoActividad, string> = {
  PENDIENTE: "pendiente",
  EN_CURSO: "en curso",
  COMPLETADA: "completada",
};

/**
 * PATCH /api/denuncias/[id]/cronograma/actividades/[actividadId]
 * Registra el avance de una actividad (pendiente, en curso o completada).
 * Requiere: rol tecnico_control
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; actividadId: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId, actividadId } = await params;
    const { estado } = await request.json();
    if (!Object.values(EstadoActividad).includes(estado)) {
      return NextResponse.json({ error: "Estado de actividad no válido." }, { status: 400 });
    }

    const actividad = await prisma.actividadCronograma.findUnique({
      where: { id: actividadId },
      include: {
        cronograma: {
          select: {
            estado: true,
            denuncia_id: true,
            denuncia: { select: { informeFinal: { select: { id: true } } } },
          },
        },
      },
    });
    if (!actividad || actividad.cronograma.denuncia_id !== denunciaId) {
      return NextResponse.json({ error: "Actividad no encontrada." }, { status: 404 });
    }
    if (actividad.cronograma.estado !== "APROBADO") {
      return NextResponse.json(
        { error: "El avance se registra cuando el cronograma está aprobado." },
        { status: 403 }
      );
    }
    if (actividad.cronograma.denuncia.informeFinal) {
      return NextResponse.json(
        { error: "El informe final ya fue registrado: el cronograma está cerrado." },
        { status: 409 }
      );
    }
    if (actividad.estado === estado) {
      return NextResponse.json(actividad);
    }

    const actualizada = await prisma.$transaction(async (tx) => {
      const resultado = await tx.actividadCronograma.update({
        where: { id: actividadId },
        data: {
          estado,
          fecha_completada: estado === EstadoActividad.COMPLETADA ? new Date() : null,
        },
      });
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: "ACTIVIDAD_ACTUALIZADA",
        descripcion: `Actividad "${actividad.descripcion}" marcada como ${NOMBRE_ESTADO[estado as EstadoActividad]}.`,
        detalle: { actividad_id: actividadId, estado_anterior: actividad.estado, estado_nuevo: estado },
      });
      return resultado;
    });

    return NextResponse.json(actualizada);
  } catch (error) {
    console.error("Error al actualizar actividad:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

export const PATCH = withAuth(handlePATCH, ["tecnico_control"]);
