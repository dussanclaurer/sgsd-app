// src/lib/bitacora.ts
/**
 * Bitácora de acciones por denuncia.
 *
 * Cada acción relevante sobre una denuncia (registro, cambios de estado, cronograma,
 * ampliaciones, evidencias, informes) deja un registro con quién la hizo y cuándo.
 *
 * Las acciones que modifican datos deben registrar la bitácora DENTRO de la misma
 * transacción (prisma.$transaction), de modo que la acción y su registro se guardan
 * juntos o no se guarda ninguno. La tabla solo admite inserciones: un trigger de
 * PostgreSQL impide modificar registros existentes.
 */

import { AccionBitacora, Prisma, PrismaClient } from "@prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface RegistroBitacora {
  denunciaId: string;
  usuarioId: string;
  accion: AccionBitacora;
  descripcion: string;
  detalle?: Prisma.InputJsonValue;
}

export async function registrarBitacora(db: DbClient, registro: RegistroBitacora) {
  return db.bitacoraDenuncia.create({
    data: {
      denuncia_id: registro.denunciaId,
      usuario_id: registro.usuarioId,
      accion: registro.accion,
      descripcion: registro.descripcion,
      detalle: registro.detalle,
    },
  });
}
