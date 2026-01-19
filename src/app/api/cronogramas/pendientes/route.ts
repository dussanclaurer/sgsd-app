// app/api/cronogramas/pendientes/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuthSimple, JwtPayload } from "@/lib/auth";

/**
 * GET /api/cronogramas/pendientes
 * Obtiene cronogramas pendientes de aprobación
 * Requiere: rol encargado_fiscalizacion
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
    try {
        const cronogramasPendientes = await prisma.cronograma.findMany({
            where: { estado: 'PENDIENTE' },
            include: { denuncia: { select: { id: true, codigo_denuncia: true } } },
            orderBy: { fecha_creacion: 'asc' }
        });
        return NextResponse.json(cronogramasPendientes);
    } catch (error) {
        console.error("Error al obtener cronogramas pendientes:", error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}

// ✅ SEGURIDAD: Middleware centralizado con restricción de rol
export const GET = withAuthSimple(handleGET, ['encargado_fiscalizacion']);