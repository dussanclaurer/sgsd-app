// app/api/denuncias/[id]/cronograma/solicitar-ampliacion/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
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

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (decoded.rol !== "tecnico_control") {
    return NextResponse.json({ error: "Acceso denegado" }, { status: 403 });
  }

  try {
    const { id: denunciaId } = await params; // ← await aquí
    const { justificacion } = await request.json();

    if (!justificacion) {
      return NextResponse.json(
        { error: "La justificación es requerida." },
        { status: 400 }
      );
    }
    const cronograma = await prisma.cronograma.findUnique({
      where: { denuncia_id: denunciaId },
    });
    if (!cronograma || cronograma.estado !== "APROBADO") {
      return NextResponse.json(
        { error: "El cronograma no está aprobado." },
        { status: 403 }
      );
    }
    if (cronograma.ampliacion_solicitada) {
      return NextResponse.json(
        { error: "Ya se ha solicitado una ampliación para este caso." },
        { status: 409 }
      );
    }
    const cronogramaActualizado = await prisma.cronograma.update({
      where: { denuncia_id: denunciaId },
      data: {
        ampliacion_solicitada: true,
        estado_ampliacion: "SOLICITADA",
        justificacion_ampliacion: justificacion,
      },
    });
    return NextResponse.json(cronogramaActualizado);
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}
