// app/api/funcionarios/importar/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuthSimple } from "@/lib/auth";
import { validarFuncionario, DatosFuncionario } from "@/lib/funcionarios";

const MAX_FILAS = 5000;

/**
 * POST /api/funcionarios/importar
 * Importa la lista de funcionarios entregada por la Unidad (filas ya leídas del CSV).
 * Body: { filas: [{ ci, nombre, cargo, dependencia }], confirmar: boolean }
 * - confirmar=false: solo valida y devuelve la vista previa (nuevos, actualizados, errores).
 * - confirmar=true: guarda las filas válidas. Se identifica a cada funcionario por su CI,
 *   así que importar la lista otra vez actualiza los datos en lugar de duplicarlos.
 * Requiere: rol administrador
 */
async function handlePOST(request: NextRequest) {
  try {
    const { filas, confirmar } = await request.json();
    if (!Array.isArray(filas) || filas.length === 0) {
      return NextResponse.json({ error: "El archivo no contiene filas." }, { status: 400 });
    }
    if (filas.length > MAX_FILAS) {
      return NextResponse.json(
        { error: `El archivo supera el máximo de ${MAX_FILAS} filas.` },
        { status: 400 }
      );
    }

    const errores: { fila: number; error: string }[] = [];
    const validas = new Map<string, DatosFuncionario>(); // por CI: la última fila repetida prevalece
    filas.forEach((fila: unknown, i: number) => {
      const numero = i + 2; // fila 1 = encabezados del CSV
      if (!fila || typeof fila !== "object") {
        errores.push({ fila: numero, error: "Fila no válida." });
        return;
      }
      const v = validarFuncionario(fila as Record<string, unknown>);
      if (!v.ok) {
        errores.push({ fila: numero, error: v.error });
      } else if (!v.datos.ci) {
        errores.push({ fila: numero, error: "Para importar, cada funcionario debe tener CI." });
      } else {
        validas.set(v.datos.ci, v.datos);
      }
    });

    const cis = [...validas.keys()];
    const existentes = new Set(
      (await prisma.funcionario.findMany({ where: { ci: { in: cis } }, select: { ci: true } }))
        .map((f) => f.ci as string)
    );
    const nuevos = cis.filter((ci) => !existentes.has(ci)).length;
    const actualizados = cis.length - nuevos;

    if (confirmar) {
      await prisma.$transaction(
        [...validas.values()].map((datos) =>
          prisma.funcionario.upsert({
            where: { ci: datos.ci as string },
            create: datos,
            update: { nombre: datos.nombre, cargo: datos.cargo, dependencia: datos.dependencia, busqueda: datos.busqueda },
          })
        )
      );
    }

    return NextResponse.json({ confirmado: !!confirmar, nuevos, actualizados, errores });
  } catch (error) {
    console.error("Error al importar funcionarios:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

export const POST = withAuthSimple(handlePOST, ["administrador"]);
