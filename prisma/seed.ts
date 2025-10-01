import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('Iniciando el proceso de seed...');

    const adminRole = await prisma.role.upsert({
        where: { nombre: 'administrador' },
        update: {},
        create: { id: 1, nombre: 'administrador' },
    });
    const encargadoRole = await prisma.role.upsert({
        where: { nombre: 'encargado_fiscalizacion' },
        update: {},
        create: { id: 2, nombre: 'encargado_fiscalizacion' },
    });
    const tecnicoRole = await prisma.role.upsert({
        where: { nombre: 'tecnico_control' },
        update: {},
        create: { id: 3, nombre: 'tecnico_control' },
    });
    console.log('Roles creados/verificados.');

    const salt = await bcrypt.genSalt(10);
    const adminPassword = await bcrypt.hash('axel04', salt); 

    const adminUser = await prisma.user.upsert({
        where: { nombre_usuario: 'mrosas' }, 
        update: {},
        create: {
            nombre: 'Marcos Rosas Callau', 
            nombre_usuario: 'mrosas', 
            password_hash: adminPassword,
            rol_id: adminRole.id,
            activo: true,
        },
    });
    console.log('Usuario administrador creado/verificado.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        console.log('Proceso de seed finalizado.');
        await prisma.$disconnect();
    });