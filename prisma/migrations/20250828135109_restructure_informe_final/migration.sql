/*
  Warnings:

  - You are about to drop the column `contenido` on the `InformeFinal` table. All the data in the column will be lost.
  - Added the required column `analisis_desarrollo` to the `InformeFinal` table without a default value. This is not possible if the table is not empty.
  - Added the required column `antecedentes` to the `InformeFinal` table without a default value. This is not possible if the table is not empty.
  - Added the required column `conclusiones` to the `InformeFinal` table without a default value. This is not possible if the table is not empty.
  - Added the required column `marco_normativo` to the `InformeFinal` table without a default value. This is not possible if the table is not empty.
  - Added the required column `recomendaciones` to the `InformeFinal` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."InformeFinal" DROP COLUMN "contenido",
ADD COLUMN     "analisis_desarrollo" TEXT NOT NULL,
ADD COLUMN     "antecedentes" TEXT NOT NULL,
ADD COLUMN     "conclusiones" TEXT NOT NULL,
ADD COLUMN     "marco_normativo" TEXT NOT NULL,
ADD COLUMN     "recomendaciones" TEXT NOT NULL;
