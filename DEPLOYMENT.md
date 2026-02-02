# Guía de Despliegue - SGSD en Ubuntu Server con Docker

Esta guía proporciona instrucciones paso a paso para desplegar exitosamente el sistema SGSD en un servidor Ubuntu usando Docker.

## Prerrequisitos

- Ubuntu Server 20.04 o superior
- Docker y Docker Compose instalados
- Acceso SSH al servidor
- Puerto 3001 disponible (o modificar en docker-compose.yml)
- Puerto 5434 disponible para PostgreSQL (o modificar en docker-compose.yml)

## Instalación de Docker (si no está instalado)

```bash
# Actualizar paquetes
sudo apt update

# Instalar dependencias
sudo apt install -y apt-transport-https ca-certificates curl software-properties-common

# Agregar clave GPG de Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Agregar repositorio de Docker
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Instalar Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Verificar instalación
sudo docker --version
sudo docker compose version
```

## Pasos de Despliegue

### 1. Clonar o Transferir el Proyecto

```bash
# Si usa Git
git clone <url-del-repositorio> sgsd
cd sgsd

# O transferir archivos con SCP desde su máquina local
scp -r /ruta/local/sgsd usuario@servidor:/home/usuario/
```

### 2. Verificar Configuración

Revisar el archivo `docker-compose.yml` y asegurar que los puertos y credenciales estén correctos:

```yaml
ports:
  - "3001:3000" # Puerto externo:interno

environment:
  - POSTGRES_USER=postgres
  - POSTGRES_PASSWORD=12345678 # ⚠️ CAMBIAR en producción
  - POSTGRES_DB=sgsd
```

### 3. Construir y Levantar los Contenedores

```bash
# Construir las imágenes (primera vez o después de cambios)
sudo docker compose build --no-cache

# Levantar los contenedores
sudo docker compose up -d

# Verificar que los contenedores estén corriendo
sudo docker compose ps
```

Deberías ver algo como:

```
NAME       COMMAND                  SERVICE   STATUS          PORTS
sgsd-db-1  "docker-entrypoint.s…"   db        Up 10 seconds   0.0.0.0:5434->5432/tcp
sgsd_app   "docker-entrypoint.s…"   app       Up 8 seconds    0.0.0.0:3001->3000/tcp
```

### 4. Verificar Logs de Inicio

```bash
# Ver logs del contenedor de la aplicación
sudo docker compose logs -f app
```

Deberías ver en los logs:

```
Waiting for database to be ready...
Database is ready!
Running Prisma migrations...
Running database seed...
Roles creados/verificados.
Usuario administrador creado/verificado.
Starting application...
```

**Si ves errores**, revisa la sección de [Troubleshooting](#troubleshooting) más abajo.

### 5. Verificar la Base de Datos

```bash
# Conectarse a la base de datos para verificar el seed
sudo docker compose exec db psql -U postgres -d sgsd

# Dentro de psql, ejecutar:
SELECT id, nombre, nombre_usuario, rol_id, activo FROM users;

# Deberías ver el usuario administrador:
# id | nombre             | nombre_usuario | rol_id | activo
# ---|--------------------|--------------------|--------|--------
# 1  | Marcos Rosas Callau| mrosas            | 1      | t

# Salir de psql
\q
```

### 6. Acceder a la Aplicación

1. Abrir navegador web
2. Navegar a: `http://<IP_DEL_SERVIDOR>:3001`
3. Iniciar sesión con las credenciales del seed:
   - **Usuario**: `mrosas`
   - **Contraseña**: `axel04`

## Verificación Post-Despliegue

### Checklist de Verificación

- [ ] Los contenedores están corriendo (`sudo docker compose ps`)
- [ ] No hay errores en los logs (`sudo docker compose logs app`)
- [ ] La aplicación responde en el puerto 3001
- [ ] El login funciona correctamente
- [ ] El dashboard de administrador se carga sin errores
- [ ] No hay errores 401 en la consola del navegador (F12)
- [ ] La lista de usuarios y roles se carga correctamente

### Comandos Útiles

```bash
# Ver estado de los contenedores
sudo docker compose ps

# Ver logs en tiempo real
sudo docker compose logs -f app

# Ver logs solo de la base de datos
sudo docker compose logs -f db

# Reiniciar un contenedor específico
sudo docker compose restart app

# Detener todos los contenedores
sudo docker compose down

# Detener y eliminar volúmenes (⚠️ ELIMINA LA BD)
sudo docker compose down -v

# Reconstruir después de cambios en el código
sudo docker compose build --no-cache app
sudo docker compose up -d

# Acceder al shell del contenedor de la app
sudo docker compose exec app sh

# Ejecutar comandos dentro del contenedor
sudo docker compose exec app npx prisma studio  # Abrir Prisma Studio
```

## Troubleshooting

### Error: "Application error: a client-side exception has occurred"

**Síntomas:**

- El login parece exitoso
- Se muestra brevemente el dashboard
- Aparece el mensaje de error
- En consola del navegador: errores 401 en `/api/auth/me` y `/api/roles`

**Causas:**

1. JWT_SECRET mal configurado o con caracteres especiales problemáticos
2. El seed no se ejecutó correctamente
3. Problema con las cookies httpOnly entre dominios

**Soluciones:**

```bash
# 1. Verificar que el JWT_SECRET sea correcto
sudo docker compose exec app printenv JWT_SECRET
# Debe mostrar el secret sin caracteres especiales al inicio

# 2. Re-ejecutar el seed manualmente
sudo docker compose exec app npx prisma db seed

# 3. Verificar que el usuario existe
sudo docker compose exec db psql -U postgres -d sgsd -c "SELECT * FROM users WHERE nombre_usuario='mrosas';"

# 4. Limpiar cookies del navegador
# Ir a Configuración > Privacidad > Borrar datos de navegación > Cookies

# 5. Reconstruir con nuevo JWT_SECRET
# Editar docker-compose.yml con un nuevo JWT_SECRET
sudo docker compose down
sudo docker compose build --no-cache
sudo docker compose up -d
```

### Error: "Error al cargar roles: No autorizado"

**Causa:** El usuario autenticado no tiene el rol de administrador.

**Solución:**

```bash
# Verificar el rol del usuario
sudo docker compose exec db psql -U postgres -d sgsd -c "SELECT u.nombre_usuario, r.nombre FROM users u JOIN roles r ON u.rol_id = r.id WHERE u.nombre_usuario='mrosas';"

# Si no es 'administrador', actualizar:
sudo docker compose exec db psql -U postgres -d sgsd -c "UPDATE users SET rol_id=1 WHERE nombre_usuario='mrosas';"
```

### Error: "Database connection failed"

**Síntomas:**

- La aplicación no puede conectarse a la base de datos
- Logs muestran errores de conexión

**Soluciones:**

```bash
# 1. Verificar que el contenedor de BD está corriendo
sudo docker compose ps

# 2. Ver logs de la BD
sudo docker compose logs db

# 3. Verificar conectividad desde la app
sudo docker compose exec app nc -zv db 5432

# 4. Reiniciar ambos contenedores
sudo docker compose restart
```

### Regenerar JWT_SECRET

Si necesitas generar un nuevo JWT_SECRET seguro:

```bash
# En tu máquina local con Node.js instalado:
node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"

# O en el servidor Ubuntu:
sudo docker compose exec app node -e "console.log(require('crypto').randomBytes(64).toString('base64'))"

# Copiar el resultado y actualizar docker-compose.yml
# Luego reconstruir:
sudo docker compose down
sudo docker compose build --no-cache
sudo docker compose up -d
```

## Seguridad en Producción

> [!CAUTION]
> Antes de usar en producción real, implementar las siguientes mejoras de seguridad:

### 1. Cambiar Credenciales por Defecto

```yaml
# En docker-compose.yml
environment:
  - POSTGRES_USER=sgsd_user
  - POSTGRES_PASSWORD=<CONTRASEÑA_SEGURA_AQUÍ>
  - POSTGRES_DB=sgsd
```

### 2. Usar Variables de Entorno

En lugar de hardcodear valores en docker-compose.yml:

```bash
# Crear archivo .env
cat > .env << 'EOF'
POSTGRES_USER=sgsd_user
POSTGRES_PASSWORD=tu_password_super_seguro_aquí
POSTGRES_DB=sgsd
JWT_SECRET=tu_jwt_secret_generado
DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}?connect_timeout=300
EOF

# Proteger el archivo
chmod 600 .env
```

Modificar docker-compose.yml para usar las variables:

```yaml
environment:
  - POSTGRES_USER=${POSTGRES_USER}
  - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
  - POSTGRES_DB=${POSTGRES_DB}
```

### 3. Configurar Nginx como Proxy Reverso

```nginx
# /etc/nginx/sites-available/sgsd
server {
    listen 80;
    server_name tu-dominio.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 4. Configurar SSL con Let's Encrypt

```bash
# Instalar Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtener certificado
sudo certbot --nginx -d tu-dominio.com

# Renovación automática ya está configurada
```

### 5. Configurar Firewall

```bash
# Permitir solo puertos necesarios
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable

# Bloquear acceso directo al puerto 3001
sudo ufw deny 3001/tcp
```

## Backups

### Backup Manual de la Base de Datos

```bash
# Crear backup
sudo docker compose exec db pg_dump -U postgres sgsd > backup_$(date +%Y%m%d_%H%M%S).sql

# Restaurar backup
sudo docker compose exec -T db psql -U postgres sgsd < backup_20260202_153000.sql
```

### Backup Automático con Cron

```bash
# Crear script de backup
cat > /home/usuario/backup-sgsd.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/home/usuario/backups"
mkdir -p $BACKUP_DIR
cd /home/usuario/sgsd
sudo docker compose exec -T db pg_dump -U postgres sgsd | gzip > $BACKUP_DIR/sgsd_$(date +%Y%m%d_%H%M%S).sql.gz
# Mantener solo backups de los últimos 7 días
find $BACKUP_DIR -name "sgsd_*.sql.gz" -mtime +7 -delete
EOF

chmod +x /home/usuario/backup-sgsd.sh

# Agregar a crontab (backup diario a las 3 AM)
(crontab -l 2>/dev/null; echo "0 3 * * * /home/usuario/backup-sgsd.sh") | crontab -
```

## Monitoreo

### Verificar Uso de Recursos

```bash
# Ver uso de recursos de contenedores
sudo docker stats

# Ver tamaño de imágenes
sudo docker images

# Ver tamaño de volúmenes
sudo docker system df -v
```

### Logs Persistentes

```bash
# Configurar rotación de logs en docker-compose.yml
services:
  app:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

## Actualización del Sistema

```bash
# 1. Hacer backup de la base de datos
./backup-sgsd.sh

# 2. Descargar nueva versión del código
git pull  # O transferir archivos nuevos

# 3. Reconstruir contenedores
sudo docker compose build --no-cache

# 4. Actualizar contenedores
sudo docker compose up -d

# 5. Verificar logs
sudo docker compose logs -f app
```

## Soporte y Contacto

Para reportar problemas o solicitar ayuda:

1. Revisar los logs: `sudo docker compose logs app`
2. Verificar el estado: `sudo docker compose ps`
3. Consultar esta guía de troubleshooting
4. Contactar al equipo de desarrollo con los logs relevantes
