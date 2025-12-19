// app/api/denuncias/route.ts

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
    const JWT_SECRET = process.env.JWT_SECRET!;
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
};

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("Authorization")?.split(" ")[1];
    const decoded = token ? verifyToken(token) : null;

    if (!decoded) {
      return NextResponse.json(
        { error: "No autorizado: Token inválido" },
        { status: 401 }
      );
    }

    const fiscalizadorId = decoded.userId;
    const body = await request.json();
    const {
      ciudad,
      denunciantes,
      denunciados,
      relato_hechos,
      falta,
      fecha_creacion_personalizada,
    } = body;

    if (!denunciantes || !denunciados || !falta) {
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

    const dataToCreate = {
      codigo_denuncia,
      ciudad,
      denunciantes,
      denunciados,
      relato_hechos: relato_hechos || "",
      falta,
      fiscalizador_asignado_id: fiscalizadorId,
      fecha_creacion_personalizada: fecha_creacion_personalizada
        ? new Date(fecha_creacion_personalizada)
        : undefined,
    };

    const nuevaDenuncia = await prisma.denuncia.create({
      data: dataToCreate,
    });

    return NextResponse.json(nuevaDenuncia, { status: 201 });
  } catch (error) {
    console.error("Error al crear denuncia:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("Authorization")?.split(" ")[1];
    if (!token || !verifyToken(token)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const take = limitParam ? parseInt(limitParam, 10) : undefined;

    const denuncias = await prisma.denuncia.findMany({
      orderBy: { fecha_creacion: "desc" },
      take: take,
    });

    return NextResponse.json(denuncias);
  } catch (error) {
    console.error("Error al obtener denuncias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
