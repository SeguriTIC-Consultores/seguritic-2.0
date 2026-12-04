# Respaldos y recuperación

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Recuperar aplicaciones, datos y configuración tras incidentes.
## Hallazgos confirmados
- ERPNext: dos juegos de copias locales del 15/09/2026, última encontrada con 79 días de antigüedad al 03/12/2026. SQL comprimido, archivos públicos, privados y configuración. No se verificó restauración.
- n8n: compose y .env con permisos 600 en directorio de despliegue; no se encontró dump en ese directorio. Pendiente identificar mounts, PostgreSQL y conservación de clave de cifrado.
- DATA-HDD es disco físico independiente montado; admite backup. No había respaldos listados allí ni jobs de clúster listados.
## Procedimiento propuesto, no confirmado como ejecutado
- Proteger las copias históricas antes de generar nueva copia ERPNext: `bench --site erp.seguriticonsultores.com backup --with-files` dentro del backend.
- Identificar mounts con `docker inspect --format '{{range .Mounts}}{{println .Type .Source .Destination}}{{end}}'` aplicado a n8n y PostgreSQL. No imprimir .env ni secretos.
- En Proxmox, respaldar VM 100 y 101 de una en una: `vzdump 100 --storage DATA-HDD --mode snapshot --compress zstd --prune-backups keep-all=1`; repetir con 101. Validar espacio, carga y logs; no sustituye dump consistente de BD.
- Verificar `pvesm list DATA-HDD --content backup`, `qm list`, tamaños, integridad y restauración aislada.
## Política provisional
Diario a las 02:00 (zona por verificar), 7 diarios, 4 semanales, 3 mensuales según tamaño real. Copia externa cifrada y prueba de restauración. DATA-HDD no protege contra pérdida del host. GitHub no es repositorio de datos ni secretos.
## Próximo paso
Obtener salidas de respaldos y mounts; verificar copias antes de modificar producción. Issue #3.

## Continuidad del issue #3 — 2026-12-03

Se contrastó el historial con el [issue #3](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/3) y el [inventario de infraestructura](01-infraestructura-proxmox.md). La VM 100 aloja n8n y PostgreSQL. La VM 101 aloja ERPNext y MariaDB. DATA-HDD tenía ~865 GiB libres al medir. El listado vacío de ese destino y la ausencia de trabajos de clúster corresponden a la consulta histórica. Falta comprobar otros destinos y la salud del disco.

Desde ING-PROYECTOS se comprobó que TCP/22 responde en pve01 y en ambas VM. El inicio de sesión SSH no interactivo en pve01 con la cuenta de administración probada fue rechazado. Las consultas remotas quedaron sin ejecutar. Sigue pendiente obtener evidencia actual mediante una sesión administrativa autorizada.

### Inventario de solo lectura

En la consola de pve01:

```bash
findmnt --mountpoint /mnt/pve/DATA-HDD -o TARGET,SOURCE,FSTYPE
df -h /mnt/pve/DATA-HDD
pvesm status --content backup
pvesm list DATA-HDD --content backup
pvesh get /cluster/backup
```

Interpretar el espacio de `df` únicamente si `findmnt` confirma el montaje. Revisar cada otro destino activo con contenido Backup y registrar fecha, tamaño y VM de la última copia. Verificar el dispositivo físico y su salud antes de escribir en DATA-HDD.

En automation-01, desde el directorio del despliegue:

```bash
cd /opt/seguritic-automation
docker compose -f docker-compose.yml ps --all
```

Para cada contenedor identificado como n8n o PostgreSQL, sustituir CONTAINER por su ID:

```bash
docker inspect --type container --format '{{range .Mounts}}{{println .Type .Source .Destination}}{{end}}' CONTAINER
```

Registrar los montajes y el destino de los datos de PostgreSQL y de n8n. Confirmar localmente dónde se custodia la clave de cifrado existente y si hay datos binarios persistentes. Publicar solo el estado de custodia y los resultados saneados. [Docker Compose ps](https://docs.docker.com/reference/cli/docker/compose/ps/) · [Docker inspect](https://docs.docker.com/reference/cli/docker/inspect/) · [Clave de cifrado de n8n](https://docs.n8n.io/hosting/configuration/configuration-examples/encryption-key/).

En erpnext-01, confirmar desde el backend del despliegue el sitio y el directorio efectivo de respaldos. Inventariar por juego el SQL, los archivos públicos y privados y la configuración, con fecha, tamaño, ubicación y permisos. Proteger ambos juegos históricos antes de generar una nueva copia.

### Condiciones para pasar al primer respaldo y cerrar el issue

1. Confirmar montaje, salud, capacidad y carga. Acordar la ventana de ejecución y conservar las copias históricas. Mantener la política horaria y de retención como provisional hasta medir tamaño y duración de los primeros respaldos.
2. Generar copias a nivel de aplicación y de VM. En n8n, preservar el respaldo consistente de PostgreSQL y la clave de cifrado existente bajo custodia, junto con los datos persistentes identificados. Verificar logs, inventariar tamaños y comprobar integridad tras la transferencia al destino externo cifrado.
3. Restaurar con identificadores distintos y red aislada antes del primer arranque. En ERPNext, validar acceso, registros y adjuntos públicos y privados. En n8n, verificar workflows y uso controlado de una credencial restaurada con integraciones externas bloqueadas. Registrar punto recuperado y duración real, además del resultado de cada prueba.

El issue sigue abierto. En esta sesión no se generaron copias, no se ejecutaron restauraciones y no se hicieron cambios en producción.

## Inicio de nueva conversación
Continúa exclusivamente el tema «Respaldos y recuperación» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
