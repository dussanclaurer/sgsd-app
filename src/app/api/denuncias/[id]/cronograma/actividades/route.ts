// app/api/denuncias/[id]/cronograma/actividades/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";
import { diaEnBolivia, validarActividad, MAX_ACTIVIDADES } from "@/lib/actividades";

/**
 * POST /api/denuncias/[id]/cronograma/actividades
 * Agrega una actividad a un cronograma ya aprobado (el cronograma es ampliable).
 * No requiere una nueva aprobación del Encargado: queda registrada en la bitácora.
 * La actividad debe terminar dentro de la fecha límite vigente (inicial o ampliada).
 * Requiere: rol tecnico_control
 */
async function handlePOST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params;
    const validacion = validarActividad(await request.json());
    if (!validacion.ok) {
      return NextResponse.json({ error: validacion.error }, { status: 400 });
    }

    const cronograma = await prisma.cronograma.findUnique({
      where: { denuncia_id: denunciaId },
      include: {
        denuncia: { select: { informeFinal: { select: { id: true } } } },
        _count: { select: { actividades: true } },
      },
    });
    if (!cronograma || cronograma.estado !== "APROBADO") {
      return NextResponse.json(
        { error: "Solo se pueden agregar actividades a un cronograma aprobado." },
        { status: 403 }
      );
    }
    if (cronograma.denuncia.informeFinal) {
      return NextResponse.json(
        { error: "El informe final ya fue registrado: el cronograma está cerrado." },
        { status: 409 }
      );
    }
    if (cronograma._count.actividades >= MAX_ACTIVIDADES) {
      return NextResponse.json(
        { error: `El cronograma admite como máximo ${MAX_ACTIVIDADES} actividades.` },
        { status: 400 }
      );
    }
    const limite = cronograma.fecha_limite_final ?? cronograma.fecha_limite_inicial;
    if (limite && diaEnBolivia(validacion.datos.fecha_fin) > diaEnBolivia(limite)) {
      return NextResponse.json(
        {
          error: `La actividad debe terminar hasta la fecha límite vigente (${diaEnBolivia(limite)}). Si se necesita más tiempo, solicite la ampliación de plazo.`,
        },
        { status: 400 }
      );
    }

    const actividad = await prisma.$transaction(async (tx) => {
      const ultima = await tx.actividadCronograma.findFirst({
        where: { cronograma_id: cronograma.id },
        orderBy: { orden: "desc" },
        select: { orden: true },
      });
      const creada = await tx.actividadCronograma.create({
        data: {
          ...validacion.datos,
          cronograma_id: cronograma.id,
          orden: (ultima?.orden ?? 0) + 1,
          agregada_tras_aprobacion: true,
          creado_por_id: user.userId,
        },
      });
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: "ACTIVIDAD_AGREGADA",
        descripcion: `Actividad agregada al cronograma: ${validacion.datos.descripcion}.`,
        detalle: {
          actividad_id: creada.id,
          fecha_inicio: diaEnBolivia(creada.fecha_inicio),
          fecha_fin: diaEnBolivia(creada.fecha_fin),
        },
      });
      return creada;
    });

    return NextResponse.json(actividad, { status: 201 });
  } catch (error) {
    console.error("Error al agregar actividad:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

export const POST = withAuth(handlePOST, ["tecnico_control"]);
