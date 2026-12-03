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

## Inicio de nueva conversación
Continúa exclusivamente el tema «Infraestructura y Proxmox» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
