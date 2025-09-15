// app/api/usuarios/[id]/route.ts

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

export async function PUT(request: Request, context: { params: { id: string } }) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    const decoded: any = token ? verifyToken(token) : null;
    if (!decoded || decoded.rol !== 'administrador') {
        return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
    }

    try {
        const userId = context.params.id;
        const body = await request.json();
        const { activo } = body; 

        if (typeof activo !== 'boolean') {
            return NextResponse.json({ error: "El campo 'activo' debe ser un booleano." }, { status: 400 });
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { activo: activo },
        });

        const { password_hash, ...userWithoutPassword } = updatedUser;
        return NextResponse.json(userWithoutPassword);

    } catch (error) {
        console.error("Error al actualizar usuario:", error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}