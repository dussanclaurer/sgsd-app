import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { checkLoginRateLimit, resetLoginAttempts } from "@/lib/rateLimit";
import { validateOrigin, invalidOriginResponse } from "@/lib/auth";

export async function POST(request: NextRequest) {
  // PROTECCIÓN CSRF: validar el origen de la solicitud
  if (!validateOrigin(request)) {
    return invalidOriginResponse();
  }

  try {
    // SEGURIDAD: Obtener IP del cliente
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    // SEGURIDAD: Verificar rate limit ANTES de procesar credenciales
    const rateLimitResult = checkLoginRateLimit(ip);

    if (!rateLimitResult.allowed) {
      const minutesRemaining = Math.ceil(
        (rateLimitResult.blockedUntil! - Date.now()) / 60000,
      );

      return NextResponse.json(
        {
          error: `Demasiados intentos fallidos. Intente nuevamente en ${minutesRemaining} minutos.`,
          retryAfter: rateLimitResult.blockedUntil,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.ceil((rateLimitResult.blockedUntil! - Date.now()) / 1000),
            ),
          },
        },
      );
    }

    const body = await request.json();
    const { nombre_usuario, password } = body;

    if (typeof nombre_usuario !== "string" || typeof password !== "string") {
      return NextResponse.json(
        { error: "Credenciales inválidas" },
        { status: 401 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { nombre_usuario },
      include: {
        rol: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Credenciales inválidas" },
        { status: 401 },
      );
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password_hash,
    );

    if (!isPasswordCorrect) {
      return NextResponse.json(
        { error: "Credenciales inválidas" },
        { status: 401 },
      );
    }

    if (!user.activo) {
      return NextResponse.json(
        { error: "La cuenta de este usuario está desactivada." },
        { status: 403 },
      );
    }

    // SEGURIDAD: Generar token
    const JWT_SECRET = process.env.JWT_SECRET!;
    const token = jwt.sign(
      { userId: user.id, nombre: user.nombre, rol: user.rol.nombre },
      JWT_SECRET,
      { expiresIn: "8h" },
    );

    // PROTECCIÓN CSRF: Establecer JWT en httpOnly cookie
    const response = NextResponse.json({
      user: {
        id: user.id,
        nombre: user.nombre,
        nombre_usuario: user.nombre_usuario,
        rol: user.rol.nombre,
      },
    });

    // Establecer cookie httpOnly con el token
    response.cookies.set("authToken", token, {
      httpOnly: true,
      // IMPORTANTE: 'secure: true' solo funciona con HTTPS.
      // Si el sistema corre sobre HTTP (acceso por IP sin SSL), debe ser false.
      // Activar solo cuando se configure SSL/HTTPS en el servidor.
      secure: process.env.SECURE_COOKIE === "true",
      sameSite: "lax", // 'lax' permite navegación normal; 'strict' bloqueaba la cookie tras redirect
      maxAge: 8 * 60 * 60, // 8 horas
      path: "/",
    });

    // SEGURIDAD: Resetear contador de intentos tras login exitoso
    resetLoginAttempts(ip);

    return response;
  } catch (error) {
    console.error("❌ Error en login:", error);
    return NextResponse.json(
      { error: "Error en el servidor" },
      { status: 500 },
    );
  }
}

