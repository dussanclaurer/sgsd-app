// app/api/denuncias/route.ts

import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { headers } from "next/headers";
import { toast } from "sonner";

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
  try {
    const JWT_SECRET = process.env.JWT_SECRET || "default-secret-key";
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

export async function POST(request: Request) {
  try {
    const token = request.headers.get("Authorization")?.split(" ")[1];
    const decoded: any = token ? verifyToken(token) : null;

    if (!decoded) {
      return NextResponse.json(
        { error: "No autorizado: Token inválido" },
        { status: 401 }
      );
    }

    const fiscalizadorId = decoded.userId;

    const body = await request.json();
    const { ciudad, denunciantes, denunciados, relato_hechos, falta } = body;

    if (!ciudad || !denunciantes || !denunciados || !relato_hechos || !falta) {
      return NextResponse.json(
        { error: "Faltan campos requeridos del acta." },
        { status: 400 }
      );
    }

    const year = new Date().getFullYear();
    const count = await prisma.denuncia.count({
      where: { fecha_creacion: { gte: new Date(`${year}-01-01`) } },
    });
    const codigo_denuncia = `DEN-${year}-${(count + 1)
      .toString()
      .padStart(3, "0")}`;

    const nuevaDenuncia = await prisma.denuncia.create({
      data: {
        codigo_denuncia,
        ciudad,
        denunciantes,
        denunciados,
        relato_hechos,
        falta,
        fiscalizador_asignado_id: fiscalizadorId,
      },
    });

    return NextResponse.json(nuevaDenuncia, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      toast.error(error.message);
    } else {
      toast.error("Ocurrió un error inesperado.");
    }
  }
}

export async function GET(request: Request) {
  try {
    const authHeaders = await headers();
    const authHeader = authHeaders.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");

    const take = limitParam ? parseInt(limitParam, 10) : undefined;

    const denuncias = await prisma.denuncia.findMany({
      orderBy: {
        fecha_creacion: "desc",
      },
      take: take,
    });

    return NextResponse.json(denuncias);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
