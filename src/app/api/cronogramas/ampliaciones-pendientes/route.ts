// app/api/cronogramas/ampliaciones-pendientes/route.ts

import { NextResponse, NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

interface JwtPayload {
    userId: string;
    nombre: string;
    rol: string;
}

const verifyToken = (token: string) => {
    try {
        // ✅ SEGURIDAD: JWT_SECRET validado en lib/init.ts
        return jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    } catch {
        return null;
    }
};

export async function GET(request: NextRequest) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    const decoded = token ? verifyToken(token) : null;
    if (!decoded) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    if (decoded.rol !== 'encargado_fiscalizacion') {
        return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
    }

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