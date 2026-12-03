# Infraestructura y Proxmox

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Conservar una infraestructura reproducible y auditable.
## Inventario confirmado por consola (2026-12-03)
- pve01, 192.168.0.200, Proxmox 9.2.20, kernel 7.0.14-17-pve; Intel Core i5-4460, 4 núcleos, VT-x; 15 GiB RAM, 9.6 GiB disponibles al medir.
- VM 100 automation-01, 192.168.0.210, 4096 MiB, disco virtual 80 GB. Compose /opt/seguritic-automation/docker-compose.yml; n8n 2.38.7 y PostgreSQL rama 16; 2 servicios activos. Raíz 16% y swap sin uso.
- VM 101 erpnext-01, 192.168.0.220, 6144 MiB, disco virtual 80 GB. Compose /opt/frappe/gitops/erpnext-hrms.yml; ERPNext 16.35.0, Frappe 16.34.0, Helpdesk 1.30.1, HRMS 16.18.1, Telephony 0.0.1. MariaDB 11.8 y Redis 8.6 (etiquetas); 9 servicios activos, configurator finalizó con código 0. Raíz 55%, swap sin uso.
- sda 223.6 GiB: sistema y local-lvm (53.46% ocupado); sdb 931.5 GiB: ext4 /mnt/pve/DATA-HDD, ~865 GiB disponibles.
## Consultas de referencia
`pveversion`, `qm list`, `pvesm status`, `free -h`, `lscpu`, `lsblk`, `docker ps -a`, `docker compose ls`, `df -h`, `bench version`, `n8n --version`.
## Pendientes
Salud de discos, inventario de mounts, políticas de reinicio, digests, revisión de exposición y actualización planificada. No asumir que procesos activos garantizan salud completa. SSH manual verificado en las dos VM; ejecución por herramienta asistida bloqueada anteriormente.
## Próximo paso
Completar respaldo y recuperación de configuración; consultar issue #1 y #4.

## Continuidad del respaldo y la recuperación — 2026-12-03

Se revisaron los [issues #1](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/1) y [#4](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/4), ambos abiertos y sin comentarios. El inventario básico y las comprobaciones de servicio reflejan salidas históricas. La sesión asistida no pudo establecer TCP/22 con el nodo ni con las dos VM. Siguen por verificar los respaldos existentes, el montaje actual, la salud del disco y los trabajos programados. No se ejecutaron comandos remotos ni se modificó producción.

### Primera comprobación en pve01

Ejecutar desde la consola autorizada y registrar solo los resultados pertinentes.

```bash
findmnt --mountpoint /mnt/pve/DATA-HDD -o TARGET,SOURCE,FSTYPE
lsblk -o NAME,TYPE,SIZE,FSTYPE,MOUNTPOINTS
pvesm status
pvesm list DATA-HDD --content backup --vmid 100
pvesm list DATA-HDD --content backup --vmid 101
pvesh get /cluster/backup
```

Contrastar en **Datacenter → Storage** que DATA-HDD admite el contenido Backup. Confirmar el dispositivo físico antes de consultar su información SMART, si está disponible. Si el montaje falta o el dispositivo no corresponde al inventario, detener cualquier escritura a DATA-HDD hasta aclararlo. Para cada VM, registrar destino, fecha, tamaño y resultado del último respaldo, junto con programación y retención. Revisar también otros destinos activos que admitan Backup. Un archivo listado requiere una prueba de restauración para confirmar su utilidad. DATA-HDD es un candidato local y comparte el riesgo de pérdida del nodo físico. Verificar si existe una copia en un destino independiente.

### Elementos necesarios para recuperar cada servicio

| Sistema | Respaldo con acceso restringido | Configuración reproducible para Git |
| --- | --- | --- |
| Proxmox | Copia de las VM 100 y 101 y configuración necesaria para reconstruir el nodo, sus redes y almacenamientos. | Inventario saneado de redes, almacenamientos y asignación de recursos. |
| ERPNext | Por sitio, base de datos, archivos públicos y privados, y configuración del sitio con sus claves bajo custodia. Conservar la imagen personalizada o los insumos exactos para reconstruirla. | Compose saneado, plantilla de variables, insumos de compilación, revisiones de apps y personalizaciones exportables. |
| n8n | Respaldo consistente de PostgreSQL, clave de cifrado existente y almacenamiento persistente que se confirme en la VM, incluidos archivos binarios si corresponde. | Compose saneado, plantilla de variables y JSON de workflows revisados para retirar credenciales, cabeceras, URLs sensibles y datos fijados. |

Conservar las exportaciones originales en un área restringida fuera del árbol de Git. Revisar el diff completo antes de versionar archivos saneados. Registrar la imagen efectiva o su digest cuando esté disponible. El issue #4 sigue abierto hasta reconstruir ambos despliegues en un entorno de prueba con los archivos versionados y la configuración inyectada por separado.

### Criterios para dar por verificada la recuperación

Tras verificar destino, espacio, salud y carga, programar cualquier respaldo nuevo con el control de cambios de producción. Restaurar en un entorno aislado, con identificadores distintos y la red desconectada o con salida bloqueada antes del primer arranque. Mantener deshabilitadas las integraciones externas durante la prueba para evitar correos, webhooks o ejecuciones duplicadas.

- **ERPNext**. Validar API, acceso al sitio y lectura de una muestra de registros y adjuntos públicos y privados.
- **n8n**. Validar healthcheck, presencia de workflows, acceso a credenciales restauradas sin exponer su contenido y ejecución controlada con datos de prueba y destinos simulados.
- **Evidencia**. Registrar fecha del respaldo, duración, resultado por VM y aplicación, fallas y correcciones. Publicar en GitHub únicamente evidencia saneada.

Referencias: [Proxmox Backup and Restore](https://pve.proxmox.com/pve-docs/chapter-vzdump.html), [Frappe bench backup](https://docs.frappe.io/framework/user/en/bench/reference/backup), [Frappe bench restore](https://docs.frappe.io/framework/user/en/bench/reference/restore), [clave de cifrado de n8n](https://docs.n8n.io/hosting/configuration/configuration-examples/encryption-key/).

## Inicio de nueva conversación
Continúa exclusivamente el tema «Infraestructura y Proxmox» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
