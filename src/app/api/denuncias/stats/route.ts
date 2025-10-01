// app/api/denuncias/stats/route.ts

import { NextResponse, NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { info } from 'console';

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET || 'default-secret-key');
    } catch (error) {
        return null;
    }
};

export async function GET(request: NextRequest) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    if (!token || !verifyToken(token)) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    try {
        const [total, en_observacion, admitida, rechazada,informes_finales] = await Promise.all([
            prisma.denuncia.count(),
            prisma.denuncia.count({ where: { estado: 'observacion' } }),
            prisma.denuncia.count({ where: { estado: 'admitida' } }),
            prisma.denuncia.count({ where: { estado: 'rechazada' } }),
            prisma.informeFinal.count(), 

        ]);

        return NextResponse.json({
            total,
            en_observacion,
            admitida,
            rechazada,
            informes_finales,
        });

    } catch (error) {
        console.error("Error al obtener estadísticas:", error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}