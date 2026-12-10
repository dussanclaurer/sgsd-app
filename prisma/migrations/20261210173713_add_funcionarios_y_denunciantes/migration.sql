-- CreateTable
CREATE TABLE "Funcionario" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "ci" TEXT,
    "cargo" TEXT NOT NULL,
    "dependencia" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "busqueda" TEXT NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Funcionario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DenunciaFuncionario" (
    "denuncia_id" TEXT NOT NULL,
    "funcionario_id" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "dependencia" TEXT NOT NULL,

    CONSTRAINT "DenunciaFuncionario_pkey" PRIMARY KEY ("denuncia_id","funcionario_id")
);

-- CreateTable
CREATE TABLE "Denunciante" (
    "id" TEXT NOT NULL,
    "ci" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "contacto" TEXT,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Denunciante_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Funcionario_ci_key" ON "Funcionario"("ci");

-- CreateIndex
CREATE INDEX "DenunciaFuncionario_funcionario_id_idx" ON "DenunciaFuncionario"("funcionario_id");

-- CreateIndex
CREATE UNIQUE INDEX "Denunciante_ci_key" ON "Denunciante"("ci");

-- AddForeignKey
ALTER TABLE "DenunciaFuncionario" ADD CONSTRAINT "DenunciaFuncionario_denuncia_id_fkey" FOREIGN KEY ("denuncia_id") REFERENCES "Denuncia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DenunciaFuncionario" ADD CONSTRAINT "DenunciaFuncionario_funcionario_id_fkey" FOREIGN KEY ("funcionario_id") REFERENCES "Funcionario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
