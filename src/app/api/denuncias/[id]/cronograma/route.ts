// app/api/denuncias/[id]/cronograma/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, Prisma } from "@prisma/client";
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
    const cronograma = await prisma.cronograma.findUnique({
      where: { denuncia_id: id },
    });
    if (!cronograma) {
      return NextResponse.json(
        { error: "Cronograma no encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json(cronograma);
  } catch {
    return NextResponse.json(
      { error: "Error al obtener el cronograma" },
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
    const { descripcion_actividades } = await request.json();

    if (!descripcion_actividades) {
      return NextResponse.json(
        { error: "La descripción de actividades es requerida." },
        { status: 400 }
      );
    }
    const denuncia = await prisma.denuncia.findUnique({
      where: { id: denunciaId },
    });
    if (denuncia?.estado !== "admitida") {
      return NextResponse.json(
        { error: "Solo se pueden crear cronogramas para denuncias admitidas." },
        { status: 403 }
      );
    }
    const nuevoCronograma = await prisma.cronograma.create({
      data: {
        denuncia_id: denunciaId,
        descripcion_actividades,
      },
    });
    return NextResponse.json(nuevoCronograma, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Ya existe un cronograma para esta denuncia." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Error al crear el cronograma." },
      { status: 500 }
    );
  }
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

  try {
    const { id: denunciaId } = await params;
    const { descripcion_actividades } = await request.json();

    if (!descripcion_actividades) {
      return NextResponse.json(
        { error: "La descripción es requerida para reenviar." },
        { status: 400 }
      );
    }
    const cronogramaExistente = await prisma.cronograma.findUnique({
      where: { denuncia_id: denunciaId },
    });
    if (!cronogramaExistente || cronogramaExistente.estado !== "RECHAZADO") {
      return NextResponse.json(
        { error: "Solo se puede editar un cronograma rechazado." },
        { status: 403 }
      );
    }
    const cronogramaActualizado = await prisma.cronograma.update({
      where: { denuncia_id: denunciaId },
      data: {
        descripcion_actividades: descripcion_actividades,
        estado: "PENDIENTE",
      },
    });
    return NextResponse.json(cronogramaActualizado);
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al actualizar cronograma:", error.message);
    }
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}
