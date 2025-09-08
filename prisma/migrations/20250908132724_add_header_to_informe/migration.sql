-- AlterTable
ALTER TABLE "public"."InformeFinal" ADD COLUMN     "destinatario_cargo" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "destinatario_nombre" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "referencia" TEXT NOT NULL DEFAULT '';
