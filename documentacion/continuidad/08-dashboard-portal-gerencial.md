# Dashboard y portal gerencial

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Portal responsive para gerencia, administración y técnicos según permisos.
## Desarrollo comprobado
PR #16, rama feat/dashboard-gerencial: prototipos/dashboard/index.html y README. HTML/CSS/JS autónomo con 12 servicios ficticios, filtros por fecha de solicitud, técnico y estado, conteos, carga, promedio de traslado y duración en sitio. Sintaxis y cálculo verificados con Node; prueba visual/móvil real pendiente.
- El HTML es responsive por CSS; tabla requiere scroll horizontal en móvil. Propuesta pendiente: tarjetas, navegación móvil, detalle, simulación de aprobación/devolución.
- Abrir el HTML local no necesita Internet; WhatsApp/visor móvil puede no ejecutar JavaScript.
## Integración propuesta
ERPNext/Frappe API autenticada, lectura inicial, permisos por usuario y paginación. No conectar navegador directo a MariaDB ni incluir API secret en HTML. Datos de tickets, fechas, asignaciones y archivos con permiso; cálculos de tiempos solo cuando existan medidas válidas. URL corporativa de portal es propuesta, no desplegada.
## Próximo paso
Revisión del gerente con demo ficticia, optimizar móvil, definir KPIs y alcance por rol, luego conectar lectura a ERPNext en entorno controlado. Issue #13 y PR #16.

## Inicio de nueva conversación
Continúa exclusivamente el tema «Dashboard y portal gerencial» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
