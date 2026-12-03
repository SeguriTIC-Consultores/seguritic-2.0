# VPN y ciberseguridad

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Administrar desde fuera de oficina sin exponer paneles administrativos a Internet.
## Decisión aprobada
VPN separada de n8n en una VM KVM: propuesta vpn-01, VMID 102, Debian minimal, 1 vCPU, 1024 MiB, disco 10 GB en local-lvm, inicio automático, Tailscale como subnet router. IP propuesta 192.168.0.230: no reservada ni comprobada. No se ha creado la VM.
## Seguridad
- Cuenta SSH separada en ambas VM existentes, clave ED25519 restringida, autenticación no interactiva confirmada manualmente; no pertenece a sudo ni docker. Clave privada sin frase de paso conservada fuera de Git en equipo autorizado; requiere protección y revisión de privilegios. No copiarla.
- La VPN no garantiza que desaparezcan los bloqueos de herramientas de ejecución. No usarla para eludir controles.
- Proponer MFA, aprobación de dispositivos, rutas /32 a servidores necesarios y permisos mínimos por IP y puerto. Aislar gateway mediante firewall/segmentación; no anunciar LAN completa ni abrir SSH/Proxmox al público.
- Para Proxmox se propuso API con token de auditoría restringido; no creado.
## Próximo paso exacto
Confirmar respaldos, ejecutar en pve01: `pvesm list local --content iso`, `ip -br addr`, `ip route`. Verificar VMID, IP libre/reserva DHCP, red y licenciamiento empresarial. Revisar política Tailscale antes de aprobar rutas; probar desde conexión externa y revocación. Referencias issue #2, #5; infraestructura/ACCESO-REMOTO.md.

## Inicio de nueva conversación
Continúa exclusivamente el tema «VPN y ciberseguridad» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
