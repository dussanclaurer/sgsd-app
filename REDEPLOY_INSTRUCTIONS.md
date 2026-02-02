# Instrucciones Rápidas - Redeploy SGSD

## Comandos para Redeployar con los Cambios

Ejecutar estos comandos en orden en el servidor Ubuntu:

```bash
# 1. Ir al directorio del proyecto
cd ~/sgsd  # O la ruta donde está el proyecto

# 2. Detener los contenedores actuales
sudo docker compose down

# 3. Actualizar los archivos (transferir nuevos docker-compose.yml, docker-entrypoint.sh, etc.)
# Si usa Git:
git pull

# Si transfiere manualmente, usar SCP desde su máquina local:
# scp docker-compose.yml usuario@servidor:~/sgsd/
# scp docker-entrypoint.sh usuario@servidor:~/sgsd/
# scp -r src usuario@servidor:~/sgsd/

# 4. Reconstruir las imágenes desde cero
sudo docker compose build --no-cache

# 5. Levantar los contenedores
sudo docker compose up -d

# 6. Verificar los logs
sudo docker compose logs -f app
```

## Qué Esperar en los Logs

Deberías ver:

```
Waiting for database to be ready...
Database is ready!
Running Prisma migrations...
Running database seed...
Roles creados/verificados.
Usuario administrador creado/verificado.
Proceso de seed finalizado.
Starting application...
```

## Verificar que Funcione

1. Abrir navegador: `http://<IP_SERVIDOR>:3001`
2. Iniciar sesión con:
   - Usuario: `mrosas`
   - Contraseña: `axel04`
3. Verificar que el dashboard carga sin errores

## Si Hay Problemas

```bash
# Ver estado de contenedores
sudo docker compose ps

# Ver logs completos
sudo docker compose logs app

# Verificar usuario en base de datos
sudo docker compose exec db psql -U postgres -d sgsd -c "SELECT * FROM users WHERE nombre_usuario='mrosas';"

# Re-ejecutar seed manualmente si es necesario
sudo docker compose exec app npx prisma db seed
```

## Cambios Realizados

1. ✅ JWT_SECRET corregido (sin carácter "/" al inicio)
2. ✅ Seed se ejecuta automáticamente al desplegar
3. ✅ Mejor manejo de errores en frontend
4. ✅ Logs más informativos

## Archivos Modificados

- `docker-compose.yml` - Nuevo JWT_SECRET
- `docker-entrypoint.sh` - Ejecución automática del seed
- `src/app/admin/usuarios/page.tsx` - Manejo de errores
- `DEPLOYMENT.md` - Guía completa de despliegue (nuevo)
