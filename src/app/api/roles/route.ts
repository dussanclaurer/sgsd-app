// app/api/roles/route.ts

import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const prisma = new PrismaClient();

// Definimos la estructura del token
interface JwtPayload {
  userId: string;
  nombre: string;
  rol: string;
}

const verifyToken = (token: string) => {
  try {
    return jwt.verify(
      token,
      process.env.JWT_SECRET || "default-secret-key"
    ) as JwtPayload;
  } catch {
    return null;
  }
};

export async function GET(request: Request) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (decoded.rol !== "administrador") {
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  try {
    const roles = await prisma.role.findMany({
      where: {
        nombre: {
          not: "administrador",
        },
      },
    });

    return NextResponse.json(roles);
  } catch (error) {
    console.error("Error al obtener los roles:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
