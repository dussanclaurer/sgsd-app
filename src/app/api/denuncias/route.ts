// app/api/denuncias/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuthSimple, JwtPayload } from "@/lib/auth";
import { sanitizeText, sanitizeJSON, validatePersonaArray, sanitizeAndValidateLongText } from "@/lib/sanitize";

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

    // ✅ SEGURIDAD: Validar campos requeridos
    if (!denunciantes || !denunciados || !falta) {
      return NextResponse.json(
        { error: "Faltan campos requeridos del acta." },
        { status: 400 }
      );
    }

    // ✅ SEGURIDAD: Validar estructura de denunciantes y denunciados
    if (!validatePersonaArray(denunciantes)) {
      return NextResponse.json(
        { error: "Los denunciantes deben tener nombres válidos (entre 3 y 200 caracteres)." },
        { status: 400 }
      );
    }

    if (!validatePersonaArray(denunciados)) {
      return NextResponse.json(
        { error: "Los denunciados deben tener nombres válidos (entre 3 y 200 caracteres)." },
        { status: 400 }
      );
    }

    // ✅ SEGURIDAD: Validar y sanitizar relato_hechos
    const relatoResult = sanitizeAndValidateLongText(relato_hechos, 'Relato de hechos');
    if (!relatoResult.valid) {
      return NextResponse.json(
        { error: relatoResult.error },
        { status: 400 }
      );
    }

    // ✅ SEGURIDAD: Sanitizar todos los campos de texto
    const ciudadSanitizada = sanitizeText(ciudad || '');
    const denunciantesSanitizados = sanitizeJSON(denunciantes);
    const denunciadosSanitizados = sanitizeJSON(denunciados);

    const year = new Date().getFullYear();
    const count = await prisma.denuncia.count({
      where: { fecha_creacion: { gte: new Date(`${year}-01-01`) } },
    });
    const codigo_denuncia = `DEN-${year}-${(count + 1)
      .toString()
      .padStart(3, "0")}`;

    const dataToCreate = {
      codigo_denuncia,
      ciudad: ciudadSanitizada,
      denunciantes: denunciantesSanitizados,
      denunciados: denunciadosSanitizados,
      relato_hechos: relatoResult.sanitized,
      falta, // Enum de Prisma, no sanitizar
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
