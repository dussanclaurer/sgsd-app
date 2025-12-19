// app/api/denuncias/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { withAuthSimple, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

/**
 * POST /api/denuncias
 * Crea una nueva denuncia
 * Requiere: autenticación
 */
async function handlePOST(request: NextRequest, user: JwtPayload) {
  try {
    const fiscalizadorId = user.userId;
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

/**
 * GET /api/denuncias
 * Obtiene todas las denuncias con paginación opcional
 * Requiere: autenticación
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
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

// ✅ SEGURIDAD: Middleware centralizado
export const POST = withAuthSimple(handlePOST);
export const GET = withAuthSimple(handleGET);
