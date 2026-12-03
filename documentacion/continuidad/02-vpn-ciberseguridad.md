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

## Prevalidación del piloto — 2026-12-03

Se revisaron los issues [#2](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/2) y [#5](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/5), ambos abiertos y sin comentarios. La decisión registrada en este hilo es Tailscale para el piloto en una VM dedicada. La evaluación abierta en [ACCESO-REMOTO.md](../../infraestructura/ACCESO-REMOTO.md) corresponde a un estado anterior del diseño. El alcance, los permisos y el plan comercial siguen pendientes de validación. El issue #5 conserva sus pendientes de credenciales, webhooks y permisos de integraciones.

El inventario histórico del [hilo de infraestructura](01-infraestructura-proxmox.md) identifica a pve01 y las VM 100 y 101. La sesión actual no pudo establecer TCP/22 con pve01. La existencia de respaldos recuperables, la disponibilidad de VMID 102, la ISO, el almacenamiento y la IP propuesta siguen sin verificación en consola. No hubo cambios en producción.

### Verificaciones en la consola autorizada de pve01

```bash
pvesm list local --content iso
pvesm status
pvesh get /cluster/resources --type vm
ip -br addr
ip route
```

- Confirmar que el inventario de VM y contenedores no incluya el ID 102 y que local-lvm admita discos de VM y tenga capacidad para el piloto. Identificar la ISO Debian y verificarla contra el checksum oficial si se requiere cargar una nueva.
- Identificar el bridge, VLAN si aplica, prefijo y puerta de enlace de la red prevista. En el router o servidor DHCP, revisar el rango, las reservas y las concesiones. Contrastar 192.168.0.230 con inventario de IP fijas y tabla de vecinos antes de asignarla. La ausencia de respuesta a ping es insuficiente para declararla libre.
- Registrar fecha, destino y estado del último respaldo de las VM 100 y 101. Usar el hilo de infraestructura para comprobar recuperación y mantener acceso local autorizado disponible para el piloto.
- Confirmar propietario del tailnet, MFA para cuentas administrativas, aprobación de dispositivos, titular de facturación y plan empresarial compatible con usuarios, dispositivos y requisitos de auditoría. Registrar la decisión sin publicar credenciales.

### Alcance y aceptación del piloto

1. Definir una identidad administrativa y un dispositivo autorizado de prueba. Como alcance inicial propuesto, usar solo la ruta /32 de pve01 con su puerto HTTPS de administración verificado. ERPNext, n8n y SSH requieren una justificación y una regla explícita antes de incorporarse.
2. Revisar permisos efectivos de la política del tailnet, incluidas reglas amplias existentes. Limitar por identidad, destino y puerto. Aprobar manualmente solo la ruta del piloto después de validar la política. Limitar también el tráfico del gateway hacia la LAN a los destinos y servicios aprobados mediante segmentación o firewall.
3. Desde una red externa, verificar acceso al destino y puerto autorizados, bloqueo a otros destinos o puertos y bloqueo desde una identidad no autorizada. Revocar el dispositivo de prueba y confirmar que pierde el acceso al reconectar. Registrar resultados, fecha y operador sin secretos.
4. Si falla una prueba de aislamiento o revocación, retirar la aprobación de la ruta y deshabilitar el gateway del piloto desde la consola local. Confirmar que el acceso remoto queda bloqueado y que los servicios de oficina siguen accesibles localmente.

El siguiente paso operativo es obtener la evidencia de consola y DHCP antes de crear vpn-01. Dejar el issue #2 abierto hasta validar el piloto y la reversión.

Referencias oficiales: [Proxmox VE](https://pve.proxmox.com/pve-docs/pve-admin-guide.html), [rutas de subred](https://tailscale.com/docs/features/subnet-routers), [permisos de acceso](https://tailscale.com/docs/features/access-control/grants), [aprobación de dispositivos](https://tailscale.com/docs/features/access-control/device-management/device-approval) y [planes Tailscale](https://tailscale.com/pricing).

## Inicio de nueva conversación
Continúa exclusivamente el tema «VPN y ciberseguridad» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
