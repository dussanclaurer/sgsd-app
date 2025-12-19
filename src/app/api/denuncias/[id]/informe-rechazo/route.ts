// app/api/denuncias/[id]/informe-rechazo/route.ts

import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();

interface JwtPayload {
  userId: string;
  nombre: string;
  rol: string;
}

function verifyToken(token: string): JwtPayload | null {
  try {
    // ✅ SEGURIDAD: JWT_SECRET validado en lib/init.ts
    return jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
  } catch {
    return null;
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { motivo_rechazo } = await request.json();
    if (!motivo_rechazo) {
      return NextResponse.json(
        { error: "El motivo del rechazo es requerido." },
        { status: 400 }
      );
    }

    const { id } = await context.params;

    const updatedDenuncia = await prisma.denuncia.update({
      where: { id },
      data: { motivo_rechazo },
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
