// app/api/cronogramas/ampliaciones-pendientes/route.ts

import { NextResponse, NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { withAuthSimple, JwtPayload } from '@/lib/auth';

const prisma = new PrismaClient();

/**
 * GET /api/cronogramas/ampliaciones-pendientes
 * Obtiene solicit solicitudes de ampliación pendientes
 * Requiere: rol encargado_fiscalizacion
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
    try {
        const ampliacionesPendientes = await prisma.cronograma.findMany({
            where: { estado_ampliacion: 'SOLICITADA' },
            include: { denuncia: { select: { id: true, codigo_denuncia: true } } },
            orderBy: { fecha_creacion: 'asc' }
        });
        return NextResponse.json(ampliacionesPendientes);
    } catch (error) {
        console.error("Error al obtener ampliaciones pendientes:", error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}

// ✅ SEGURIDAD: Middleware centralizado con restricción de rol
export const GET = withAuthSimple(handleGET, ['encargado_fiscalizacion']);