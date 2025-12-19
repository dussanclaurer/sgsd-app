// app/api/denuncias/[id]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, EstadoDenuncia } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
  try {
    // ✅ SEGURIDAD: JWT_SECRET validado en lib/init.ts
    return jwt.verify(token, process.env.JWT_SECRET!);
  } catch {
    return null;
  }
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = request.headers.get("Authorization")?.split(" ")[1];

    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const denuncia = await prisma.denuncia.findUnique({
      where: { id },
    });

    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json(denuncia);
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  if (!token || !verifyToken(token)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { estado } = await request.json();
    if (!Object.values(EstadoDenuncia).includes(estado)) {
      return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
    }

    const { id } = await context.params;

    const updatedDenuncia = await prisma.denuncia.update({
      where: { id },
      data: { estado },
    });

    return NextResponse.json(updatedDenuncia);
  } catch {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
