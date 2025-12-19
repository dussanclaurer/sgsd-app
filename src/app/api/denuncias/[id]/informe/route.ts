// app/api/denuncias/[id]/informe/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma, PrismaClient } from "@prisma/client";
import { withAuth, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

/**
 * GET /api/denuncias/[id]/informe
 * Obtiene el informe final de una denuncia
 * Requiere: autenticación
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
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

/**
 * POST /api/denuncias/[id]/informe
 * Crea un nuevo informe final para una denuncia
 * Requiere: autenticación
 */
async function handlePOST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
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
        creado_por_id: user.userId,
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

// ✅ SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
export const POST = withAuth(handlePOST);
