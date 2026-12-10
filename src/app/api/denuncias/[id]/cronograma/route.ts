// app/api/denuncias/[id]/cronograma/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";
import { sanitizeAndValidateLongText } from "@/lib/sanitize";

/**
 * GET /api/denuncias/[id]/cronograma
 * Obtiene el cronograma de una denuncia
 * Requiere: autenticación
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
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

/**
 * POST /api/denuncias/[id]/cronograma
 * Crea un nuevo cronograma para una denuncia
 * Requiere: autenticación
 */
async function handlePOST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params;
    const { descripcion_actividades } = await request.json();

    // SEGURIDAD: Validar y sanitizar descripción
    const validationResult = sanitizeAndValidateLongText(
      descripcion_actividades,
      'Descripción de actividades'
    );
    
    if (!validationResult.valid) {
      return NextResponse.json(
        { error: validationResult.error },
        { status: 400 }
      );
    }

    const denuncia = await prisma.denuncia.findUnique({
      where: { id: denunciaId },
    });
    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada." },
        { status: 404 }
      );
    }
    if (denuncia.estado !== "admitida") {
      return NextResponse.json(
        { error: "Solo se pueden crear cronogramas para denuncias admitidas." },
        { status: 403 }
      );
    }
    const nuevoCronograma = await prisma.$transaction(async (tx) => {
      const creado = await tx.cronograma.create({
        data: {
          denuncia_id: denunciaId,
          descripcion_actividades: validationResult.sanitized,
        },
      });
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: "CRONOGRAMA_CREADO",
        descripcion: "Cronograma de trabajo enviado para aprobación.",
      });
      return creado;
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

/**
 * PATCH /api/denuncias/[id]/cronograma
 * Actualiza un cronograma rechazado
 * Requiere: autenticación
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params;
    const { descripcion_actividades } = await request.json();

    // SEGURIDAD: Validar y sanitizar descripción
    const validationResult = sanitizeAndValidateLongText(
      descripcion_actividades,
      'Descripción de actividades'
    );
    
    if (!validationResult.valid) {
      return NextResponse.json(
        { error : validationResult.error },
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
    const cronogramaActualizado = await prisma.$transaction(async (tx) => {
      const actualizado = await tx.cronograma.update({
        where: { denuncia_id: denunciaId },
        data: {
          descripcion_actividades: validationResult.sanitized,
          estado: "PENDIENTE",
        },
      });
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: "CRONOGRAMA_CORREGIDO",
        descripcion: "Cronograma corregido y reenviado para aprobación.",
      });
      return actualizado;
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

// SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
export const POST = withAuth(handlePOST, ['tecnico_control']);
export const PATCH = withAuth(handlePATCH, ['tecnico_control']);
