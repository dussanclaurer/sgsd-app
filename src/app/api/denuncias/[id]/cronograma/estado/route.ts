// app/api/denuncias/[id]/cronograma/estado/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, EstadoCronograma } from "@prisma/client";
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
    const { id: denunciaId } = await params; // ← await aquí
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
