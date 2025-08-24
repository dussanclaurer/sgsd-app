import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { headers } from 'next/headers'; 

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
  try {
    const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

export async function POST(request: Request) {
  try {

    const authHeader = headers().get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No autorizado: Token no proporcionado' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decoded: any = verifyToken(token);

    if (!decoded) {
      return NextResponse.json({ error: 'No autorizado: Token inválido' }, { status: 401 });
    }
    
    const fiscalizadorId = decoded.userId; 

    const body = await request.json();
    const { denunciantes, denunciados, relato_hechos, falta } = body;

    const year = new Date().getFullYear();
    const count = await prisma.denuncia.count({ where: { fecha_creacion: { gte: new Date(`${year}-01-01`) } } });
    const codigo_denuncia = `DEN-${year}-${(count + 1).toString().padStart(3, '0')}`;

    const nuevaDenuncia = await prisma.denuncia.create({
      data: {
        codigo_denuncia,
        denunciantes,
        denunciados,
        relato_hechos,
        falta, 
        fiscalizador_asignado_id: fiscalizadorId, 
      },
    });

    return NextResponse.json(nuevaDenuncia, { status: 201 });

  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const authHeader = headers().get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    const token = authHeader.split(' ')[1];
    const decoded: any = verifyToken(token);

    if (!decoded) {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // 2. Obtener las denuncias
    const denuncias = await prisma.denuncia.findMany({
      // Ordenamos para ver las más recientes primero
      orderBy: {
        fecha_creacion: 'desc',
      },
    });

    return NextResponse.json(denuncias);

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}