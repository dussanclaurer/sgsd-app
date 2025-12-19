// app/api/denuncias/[id]/cronograma/aprobar-ampliacion/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, EstadoAmpliacion } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();

interface JwtPayload {
  userId: string;
  nombre: string;
  rol: string;
}

const verifyToken = (token: string) => {
  try {
    // ✅ SEGURIDAD: JWT_SECRET validado en lib/init.ts
    return jwt.verify(
      token,
      process.env.JWT_SECRET!
    ) as JwtPayload;
  } catch {
    return null;
  }
};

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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (decoded.rol !== "encargado_fiscalizacion") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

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
        5
      );
    }

    const cronogramaActualizado = await prisma.cronograma.update({
      where: { denuncia_id: denunciaId },
      data: dataToUpdate,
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
