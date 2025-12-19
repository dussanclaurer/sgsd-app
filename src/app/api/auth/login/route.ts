// app/api/auth/login/route.ts

import { NextResponse, NextRequest } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nombre_usuario, password } = body;

    const user = await prisma.user.findUnique({
      where: { nombre_usuario },
      include: {
        rol: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordCorrect) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    if (!user.activo) {
      return NextResponse.json({ error: 'La cuenta de este usuario está desactivada.' }, { status: 403 }); 
    }
    
    // ✅ SEGURIDAD: JWT_SECRET validado en lib/init.ts
    // No necesitamos fallback porque la app no inicia sin él
    const JWT_SECRET = process.env.JWT_SECRET!;

    const token = jwt.sign(
      { userId: user.id, 
        nombre: user.nombre,
        rol: user.rol.nombre
      },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    return NextResponse.json({ token });

  } catch {
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 });
  }
}