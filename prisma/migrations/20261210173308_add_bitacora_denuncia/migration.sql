-- CreateEnum
CREATE TYPE "AccionBitacora" AS ENUM ('DENUNCIA_REGISTRADA', 'DENUNCIA_ADMITIDA', 'DENUNCIA_RECHAZADA', 'INFORME_RECHAZO_REGISTRADO', 'CRONOGRAMA_CREADO', 'CRONOGRAMA_CORREGIDO', 'CRONOGRAMA_APROBADO', 'CRONOGRAMA_RECHAZADO', 'AMPLIACION_SOLICITADA', 'AMPLIACION_APROBADA', 'AMPLIACION_RECHAZADA', 'EVIDENCIA_SUBIDA', 'EVIDENCIA_DESCARGADA', 'INFORME_FINAL_REGISTRADO', 'INFORME_FINAL_EXPORTADO');

-- CreateTable
CREATE TABLE "BitacoraDenuncia" (
    "id" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accion" "AccionBitacora" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "detalle" JSONB,
    "denuncia_id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,

    CONSTRAINT "BitacoraDenuncia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BitacoraDenuncia_denuncia_id_fecha_idx" ON "BitacoraDenuncia"("denuncia_id", "fecha");

-- AddForeignKey
ALTER TABLE "BitacoraDenuncia" ADD CONSTRAINT "BitacoraDenuncia_denuncia_id_fkey" FOREIGN KEY ("denuncia_id") REFERENCES "Denuncia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BitacoraDenuncia" ADD CONSTRAINT "BitacoraDenuncia_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
