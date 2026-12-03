# Dirección estratégica — CTO / CEO

Corte: 2026-12-03 (Bogotá). Estado consolidado a partir de GitHub y de las salidas de consola registradas en los issues. Las comprobaciones de infraestructura corresponden a las fechas de sus evidencias.

## Objetivo

Mejorar la operación interna de SeguriTIC Consultores. ERPNext será la fuente operativa, n8n la capa de automatización y GitHub la fuente de código y documentación. La mejora del sitio web corporativo sigue como línea histórica con despliegue pendiente de verificar.

## Contexto y situación actual

- El [roadmap](../ROADMAP.md) ordena el trabajo en P0 (base técnica y seguridad), P1 (Helpdesk y WhatsApp) y P2 (obras, comercio, administración e indicadores).
- En octubre se probaron con simulador webhooks de tickets, validación del técnico asignado y registro de transiciones. [Estado técnico de referencia](../ESTADO-ACTUAL.md).
- El 3 de diciembre quedó documentado el inventario básico de Proxmox, ERPNext y n8n, con conectividad y respuestas de aplicaciones comprobadas desde una estación autorizada. Quedan pendientes verificaciones de salud física, persistencia y reinicios. [Issue #1](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/1).
- Se revisaron los 14 issues abiertos. Seis corresponden a P0: #1–#5 y #14. Los borradores #15 (Helpdesk) y #16 (dashboard) constan en [GitHub y DevOps](09-github-devops.md).
- ERPNext tiene copias locales encontradas del 15 de septiembre. Para n8n no se encontró un respaldo de PostgreSQL en el directorio revisado. Proxmox reportó espacio disponible en DATA-HDD, sin respaldos listados allí ni tareas de backup de clúster. La copia externa y la restauración efectiva siguen sin confirmar. [Issue #3](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/3).

## Prioridad P0 y criterios propuestos

**Orden de trabajo:** recuperación primero, VPN después de confirmar respaldos. En paralelo se pueden preparar el inventario restante, los criterios para sanear configuraciones y la revisión de GitHub. La VPN en VM independiente con Tailscale ya figura como decisión de diseño aprobada. Su implementación sigue pendiente de las comprobaciones de red y recuperación. La aprobación operativa de P0, los responsables nominales y las ventanas de cambio quedan con gerencia.

| Orden | Trabajo | Responsable propuesto | Evidencia para aceptar |
| --- | --- | --- | --- |
| 1 | [Respaldos y recuperación](03-respaldos-recuperacion.md), issue #3 | Infraestructura con responsables de ERPNext y n8n | Dos VM respaldadas, copias actuales de ambas aplicaciones con sus datos y configuración recuperable, copia externa cifrada y una restauración aislada exitosa por aplicación. Registrar fecha, destino, resultado y tiempos de recuperación. |
| 2 | [Inventario y salud](01-infraestructura-proxmox.md), issue #1 | Infraestructura | Inventario fechado de los tres servidores con revisiones de discos, persistencia y políticas de reinicio registradas. |
| 3 | [Acceso remoto](02-vpn-ciberseguridad.md), issue #2 | Infraestructura y seguridad | Política de acceso mínimo, prueba desde red externa con dispositivo autorizado, prueba de revocación y reversión documentada. |
| 4 | Configuración e integraciones, issues #4 y #5 | Responsables de ERPNext, n8n y seguridad | Exportaciones saneadas, revisión del diff, configuración reproducible en pruebas y registro de rotación y validación de permisos efectivos. |
| 5 | Control de cambios, issue #14 | Administración de GitHub | Revisión de protección de main, revisores designados y evidencia de que fusionar cambios no despliega a producción automáticamente. |

El hito **v0.1.0** requiere inventario verificable, configuración reproducible y restauración validada. El seguimiento de gerencia se basa en evidencias de aceptación y bloqueos por issue. Se propone una revisión semanal con responsables, fechas objetivo y decisiones pendientes. Gerencia y administración aún deben acordar el sistema contable oficial y el alcance de Cuenti, conciliación y nómina en el issue #12. El [Kanban administrativo](10-kanban-administrativo.md) permanece como propuesta de piloto.

## Próximo paso

Completar en el tema 03 el diagnóstico de solo lectura sobre destinos de respaldo, salud del disco y persistencia de n8n. Con esos resultados, gerencia puede designar al responsable y confirmar la ventana para generar y validar los primeros respaldos actuales. Llevar la preparación de VPN al tema 02 y la revisión de GitHub al tema 09. Usar el [índice](README.md) para continuar cada frente y registrar su evidencia en el issue correspondiente.

## Inicio de nueva conversación

Continúa exclusivamente «Dirección estratégica — CTO / CEO» de SeguriTIC 2.0. Revisa las referencias, usa la evidencia más reciente, distingue pruebas de producción y aplica control de cambios antes de intervenir producción.
