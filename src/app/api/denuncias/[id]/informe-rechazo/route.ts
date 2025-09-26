// app/api/denuncias/[id]/informe-rechazo/route.ts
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
    return jwt.verify(
      token,
      process.env.JWT_SECRET || "default-secret-key"
    ) as JwtPayload;
  } catch {
    return null;
  }
};

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    const decoded = token ? verifyToken(token) : null;
    if (!decoded) { return NextResponse.json({ error: 'No autorizado' }, { status: 401 }); }

    try {
        const { motivo_rechazo } = await request.json();
        if (!motivo_rechazo) {
            return NextResponse.json({ error: 'El motivo del rechazo es requerido.' }, { status: 400 });
        }

        const updatedDenuncia = await prisma.denuncia.update({
            where: { id: params.id },
            data: { motivo_rechazo: motivo_rechazo },
        });

        return NextResponse.json(updatedDenuncia);
    } catch (error) { 
    return NextResponse.json(
      { error: "Error en el servidor" },
      { status: 500 }
    ); }
}