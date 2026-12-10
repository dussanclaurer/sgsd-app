// app/api/denuncias/[id]/bitacora/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";

/**
 * GET /api/denuncias/[id]/bitacora
 * Devuelve el historial de acciones de una denuncia, de la más reciente a la más antigua.
 * Solo lectura: la bitácora no se edita ni se elimina.
 * Requiere: rol tecnico_control o encargado_fiscalizacion
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id } = await params;
    const registros = await prisma.bitacoraDenuncia.findMany({
      where: { denuncia_id: id },
      orderBy: { fecha: "desc" },
      select: {
        id: true,
        fecha: true,
        accion: true,
        descripcion: true,
        detalle: true,
        usuario: { select: { nombre: true, rol: { select: { nombre: true } } } },
      },
    });
    return NextResponse.json(registros);
  } catch {
    return NextResponse.json(
      { error: "Error al obtener la bitácora" },
      { status: 500 }
    );
  }
}

export const GET = withAuth(handleGET, ["tecnico_control", "encargado_fiscalizacion"]);
