// app/api/denuncias/[id]/informe/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma, PrismaClient } from "@prisma/client";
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  if (!token || !verifyToken(token)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const informe = await prisma.informeFinal.findUnique({
      where: { denuncia_id: id },
    });
    if (!informe) {
      return new NextResponse(null, { status: 204 });
    }
    return NextResponse.json(informe);
  } catch {
    return NextResponse.json(
      { error: "Error al obtener el informe" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;

  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { id: denunciaId } = await params;
    const {
      destinatario_nombre,
      destinatario_cargo,
      referencia,
      antecedentes,
      marco_normativo,
      analisis_desarrollo,
      conclusiones,
      recomendaciones,
    } = await request.json();

    if (!destinatario_nombre || !referencia || !antecedentes || !conclusiones) {
      return NextResponse.json(
        { error: "Faltan campos requeridos del informe." },
        { status: 400 }
      );
    }

    const denuncia = await prisma.denuncia.findUnique({
      where: { id: denunciaId },
    });
    if (denuncia?.estado !== "admitida" && denuncia?.estado !== "rechazada") {
      return NextResponse.json(
        {
          error:
            "Solo se pueden crear informes para denuncias admitidas o rechazadas.",
        },
        { status: 403 }
      );
    }

    const nuevoInforme = await prisma.informeFinal.create({
      data: {
        denuncia_id: denunciaId,
        creado_por_id: decoded.userId,
        destinatario_nombre,
        destinatario_cargo,
        referencia,
        antecedentes,
        marco_normativo,
        analisis_desarrollo,
        conclusiones,
        recomendaciones,
      },
    });

    return NextResponse.json(nuevoInforme, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Ya existe un informe final para esta denuncia." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Error al crear el informe." },
      { status: 500 }
    );
  }
}
