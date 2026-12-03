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

## Inicio de nueva conversación
Continúa exclusivamente el tema «Respaldos y recuperación» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
