// app/api/denuncias/[id]/informe/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";
import { sanitizeText, sanitizeAndValidateLongText } from "@/lib/sanitize";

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

    // SEGURIDAD: Sanitizar campos de texto corto
    const destinatarioNombreSanitized = sanitizeText(destinatario_nombre || '');
    const destinatarioCargoSanitized = sanitizeText(destinatario_cargo || '');
    const referenciaSanitized = sanitizeText(referencia || '');

    // SEGURIDAD: Validar y sanitizar campos de texto largo
    const antecedentesCheck = sanitizeAndValidateLongText(antecedentes, 'Antecedentes');
    if (!antecedentesCheck.valid) return NextResponse.json({ error: antecedentesCheck.error }, { status: 400 });

    const marcoNormativoCheck = sanitizeAndValidateLongText(marco_normativo, 'Marco Normativo');
    if (!marcoNormativoCheck.valid) return NextResponse.json({ error: marcoNormativoCheck.error }, { status: 400 });

    const analisisCheck = sanitizeAndValidateLongText(analisis_desarrollo, 'Análisis');
    if (!analisisCheck.valid) return NextResponse.json({ error: analisisCheck.error }, { status: 400 });

    const conclusionesCheck = sanitizeAndValidateLongText(conclusiones, 'Conclusiones');
    if (!conclusionesCheck.valid) return NextResponse.json({ error: conclusionesCheck.error }, { status: 400 });

    const recomendacionesCheck = sanitizeAndValidateLongText(recomendaciones, 'Recomendaciones');
    if (!recomendacionesCheck.valid) return NextResponse.json({ error: recomendacionesCheck.error }, { status: 400 });

    const denuncia = await prisma.denuncia.findUnique({
      where: { id: denunciaId },
      include: { cronograma: { select: { estado: true } } },
    });
    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada." },
        { status: 404 }
      );
    }
    if (
      denuncia.estado === "admitida" &&
      !denuncia.fecha_creacion_personalizada &&
      denuncia.cronograma?.estado !== "APROBADO"
    ) {
      return NextResponse.json(
        { error: "El informe final se habilita cuando el cronograma está aprobado." },
        { status: 403 }
      );
    }
    if (denuncia.estado !== "admitida" && denuncia.estado !== "rechazada") {
      return NextResponse.json(
        {
          error:
            "Solo se pueden crear informes para denuncias admitidas o rechazadas.",
        },
        { status: 403 }
      );
    }

    const nuevoInforme = await prisma.$transaction(async (tx) => {
      const creado = await tx.informeFinal.create({
      data: {
        denuncia_id: denunciaId,
        creado_por_id: user.userId,
        destinatario_nombre: destinatarioNombreSanitized,
        destinatario_cargo: destinatarioCargoSanitized,
        referencia: referenciaSanitized,
        antecedentes: antecedentesCheck.sanitized,
        marco_normativo: marcoNormativoCheck.sanitized,
        analisis_desarrollo: analisisCheck.sanitized,
        conclusiones: conclusionesCheck.sanitized,
        recomendaciones: recomendacionesCheck.sanitized,
      },
      });
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: "INFORME_FINAL_REGISTRADO",
        descripcion: "Informe final registrado.",
      });
      return creado;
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

// SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
export const POST = withAuth(handlePOST, ['tecnico_control']);
