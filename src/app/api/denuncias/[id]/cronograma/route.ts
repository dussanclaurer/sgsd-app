// app/api/denuncias/[id]/cronograma/route.ts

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

export async function GET(request: Request, context: { params: { id: string } }) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    if (!token || !verifyToken(token)) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    try {
        const cronograma = await prisma.cronograma.findUnique({
            where: { denuncia_id: context.params.id },
        });

        if (!cronograma) {
            return NextResponse.json({ error: 'Cronograma no encontrado.' }, { status: 404 });
        }

        return NextResponse.json(cronograma);
    } catch (error) {
        return NextResponse.json({ error: 'Error al obtener el cronograma' }, { status: 500 });
    }
}

export async function POST(request: Request, context: { params: { id: string } }) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    const decoded: any = token ? verifyToken(token) : null;
    if (!decoded) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    try {
        const denunciaId = context.params.id;
        const { descripcion_actividades } = await request.json();

        if (!descripcion_actividades) {
            return NextResponse.json({ error: 'La descripción de actividades es requerida.' }, { status: 400 });
        }

        const denuncia = await prisma.denuncia.findUnique({ where: { id: denunciaId } });
        if (denuncia?.estado !== 'admitida') {
            return NextResponse.json({ error: 'Solo se pueden crear cronogramas para denuncias admitidas.' }, { status: 403 });
        }

        const nuevoCronograma = await prisma.cronograma.create({
            data: {
                denuncia_id: denunciaId,
                descripcion_actividades,
            },
        });

        return NextResponse.json(nuevoCronograma, { status: 201 });

    } catch (error: any) {
        if (error.code === 'P2002') {
            return NextResponse.json({ error: 'Ya existe un cronograma para esta denuncia.' }, { status: 409 });
        }
        return NextResponse.json({ error: 'Error al crear el cronograma.' }, { status: 500 });
    }
}