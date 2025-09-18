// app/api/denuncias/[id]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || "default-secret-key");
  } catch (error) {
    return null;
  }
};

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = request.headers.get("Authorization")?.split(" ")[1];

    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const denunciaId = params.id;
    const denuncia = await prisma.denuncia.findUnique({
      where: { id: denunciaId },
    });

    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json(denuncia);
  } catch (error) {
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
