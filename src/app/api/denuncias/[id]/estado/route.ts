// app/api/denuncias/[id]/estado/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient, EstadoDenuncia } from "@prisma/client";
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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: denunciaId } = await params;
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split(" ")[1];
    const decoded = token ? verifyToken(token) : null;

    if (!decoded) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { estado } = await request.json();

    if (!Object.values(EstadoDenuncia).includes(estado)) {
      return NextResponse.json({ error: "Estado no válido" }, { status: 400 });
    }

    const updatedDenuncia = await prisma.denuncia.update({
      where: { id: denunciaId },
      data: { estado },
    });

    return NextResponse.json(updatedDenuncia);
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al actualizar estado:", error.message);
    }
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
