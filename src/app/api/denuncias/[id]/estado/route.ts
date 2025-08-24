import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { headers } from 'next/headers';

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'default-secret-key');
  } catch (error) {
    return null;
  }
};

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const token = headers().get('Authorization')?.split(' ')[1];
    const decoded: any = token ? verifyToken(token) : null;
    if (!decoded) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    
    const denunciaId = params.id;
    const { estado } = await request.json();

    if (!Object.values(EstadoDenuncia).includes(estado)) {
      return NextResponse.json({ error: 'Estado no válido' }, { status: 400 });
    }

    const updatedDenuncia = await prisma.denuncia.update({
      where: { id: denunciaId },
      data: { estado: estado },
    });

    return NextResponse.json(updatedDenuncia);
  } catch (error) {
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}