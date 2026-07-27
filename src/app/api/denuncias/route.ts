// app/api/denuncias/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuthSimple, JwtPayload } from "@/lib/auth";
import {
  sanitizeText,
  sanitizeJSON,
  validatePersonaArray,
  sanitizeAndValidateLongText,
} from "@/lib/sanitize";

/**
 * POST /api/denuncias
 * -----------------------------------------------------
 * Crea una nueva denuncia en el sistema.
 * -----------------------------------------------------
 * Requiere: autenticación (middleware)
 */
async function handlePOST(request: NextRequest, user: JwtPayload) {
  try {
    // 1. Recepción y Extracción de Datos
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

    // 2. Validación Inicial: Campos Obligatorios
    if (!denunciantes || !denunciados || !falta) {
      return NextResponse.json(
        { error: "Faltan campos requeridos del acta." },
        { status: 400 },
      );
    }

    // 3. Validación Profunda: Estructura de nombres (3 a 200 caracteres)
    if (!validatePersonaArray(denunciantes)) {
      return NextResponse.json(
        {
          error:
            "Los denunciantes deben tener nombres válidos (entre 3 y 200 caracteres).",
        },
        { status: 400 },
      );
    }

    if (!validatePersonaArray(denunciados)) {
      return NextResponse.json(
        {
          error:
            "Los denunciados deben tener nombres válidos (entre 3 y 200 caracteres).",
        },
        { status: 400 },
      );
    }

    // 4. Sanitización de Textos (Prevención XSS e inyecciones de código)
    const relatoResult = sanitizeAndValidateLongText(
      relato_hechos,
      "Relato de hechos",
    );
    if (!relatoResult.valid) {
      return NextResponse.json({ error: relatoResult.error }, { status: 400 });
    }

    // 5. Sanitización adicional para campos JSON y de texto corto
    const ciudadSanitizada = sanitizeText(ciudad || "");
    const denunciantesSanitizados = sanitizeJSON(denunciantes);
    const denunciadosSanitizados = sanitizeJSON(denunciados);

    // 6. Generación del Código Único de Denuncia (Ej: DEN-2024-001)
    const year = new Date().getFullYear();
    const count = await prisma.denuncia.count({
      where: { fecha_creacion: { gte: new Date(`${year}-01-01`) } },
    });
    const codigo_denuncia = `DEN-${year}-${(count + 1)
      .toString()
      .padStart(3, "0")}`;

    // 7. Construcción del Payload y Guardado en Base de Datos (Prisma ORM)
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
      { status: 500 },
    );
  }
}

/**
 * GET /api/denuncias
 * -----------------------------------------------------
 * Obtiene el listado de todas las denuncias.
 * -----------------------------------------------------
 * Requiere: autenticación (middleware)
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
    // 1. Recepción de parámetros opcionales (Paginación)
    const searchParams = request.nextUrl.searchParams;
    const limitParam = searchParams.get("limit");
    const take = limitParam ? parseInt(limitParam, 10) : undefined;

    // 2. Consulta a Base de Datos (Ordenadas por más recientes)
    const denuncias = await prisma.denuncia.findMany({
      orderBy: { fecha_creacion: "desc" },
      take: take,
    });

    return NextResponse.json(denuncias);
  } catch (error) {
    console.error("Error al obtener denuncias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}

// -----------------------------------------------------
// Enlace de Controladores con el Middleware de Seguridad
// -----------------------------------------------------
export const POST = withAuthSimple(handlePOST);
export const GET = withAuthSimple(handleGET);
