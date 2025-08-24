-- CreateEnum
CREATE TYPE "public"."TipoFalta" AS ENUM ('leve', 'grave', 'gravisima');

-- CreateEnum
CREATE TYPE "public"."EstadoDenuncia" AS ENUM ('observacion', 'admitida', 'rechazada');

-- CreateTable
CREATE TABLE "public"."Denuncia" (
    "id" TEXT NOT NULL,
    "codigo_denuncia" TEXT NOT NULL,
    "denunciantes" JSONB NOT NULL,
    "denunciados" JSONB NOT NULL,
    "relato_hechos" TEXT NOT NULL,
    "falta" "public"."TipoFalta" NOT NULL,
    "estado" "public"."EstadoDenuncia" NOT NULL DEFAULT 'observacion',
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3),
    "fiscalizador_asignado_id" TEXT NOT NULL,

    CONSTRAINT "Denuncia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Denuncia_codigo_denuncia_key" ON "public"."Denuncia"("codigo_denuncia");

-- AddForeignKey
ALTER TABLE "public"."Denuncia" ADD CONSTRAINT "Denuncia_fiscalizador_asignado_id_fkey" FOREIGN KEY ("fiscalizador_asignado_id") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
