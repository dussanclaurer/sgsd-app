// app/api/cronogramas/ampliaciones-pendientes/route.ts

import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET || 'default-secret-key');
    } catch (error) {
        return null;
    }
};

export async function GET(request: Request) {
    // 1. Autenticación y Autorización (igual que antes)
    const token = request.headers.get('Authorization')?.split(' ')[1];
    const decoded: any = token ? verifyToken(token) : null;
    if (!decoded) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    if (decoded.rol !== 'encargado_fiscalizacion') {
        return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
    }

    try {
        // 2. Búsqueda con una condición diferente
        const ampliacionesPendientes = await prisma.cronograma.findMany({
            where: {
                // La clave: buscamos solicitudes de ampliación pendientes
                estado_ampliacion: 'SOLICITADA',
            },
            include: {
                denuncia: {
                    select: {
                        id: true,
                        codigo_denuncia: true,
                    }
                }
            },
            orderBy: {
                fecha_creacion: 'asc',
            }
        });

        return NextResponse.json(ampliacionesPendientes);

    } catch (error) {
        console.error("Error al obtener ampliaciones pendientes:", error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}