# ERPNext — Helpdesk

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Seguimiento del servicio desde asignación hasta cierre administrativo.
## Trabajo histórico comprobado (octubre)
Estados estándar Open, Replied, Resolved, Closed; se añadieron Asignado, Aceptado, En camino, En sitio y Finalizado Técnico. Simulador con usuario asignado aceptado y usuario no asignado rechazado. Se almacenaron fechas, coordenadas simuladas y observaciones; no se considera prueba de presencia física.
Campos de HD Ticket: custom_fecha_aceptacion, custom_fecha_en_camino, custom_fecha_llegada, custom_fecha_finalizacion_tecnica; custom_latitud_llegada, custom_longitud_llegada, custom_latitud_salida, custom_longitud_salida, custom_observaciones_tecnicas.
## Aprendizajes
GET de documento no devolvió _assign; consulta REST de colección con fields y filters JSON sí lo devolvió en prueba. Validar identidad, asignación vigente y estado. No permitir reaceptar caso finalizado. Los permisos generales de File no demuestran autorización sobre archivos privados concretos.
## Desarrollo
PR #15 (borrador) feat/helpdesk-diseno-validacion: diseño, reglas puras JavaScript y 24 pruebas unitarias aprobadas según registro previo. No integrado. La categoría Resolved de Finalizado Técnico puede detener SLA antes de revisión; revisar.
## Pendientes
Carga y acceso de fotos privadas, cierre administrativo, excepciones/reasignación, concurrencia, deduplicación y transacción en servidor; visualización web y pruebas de integración. No usar tickets reales para pruebas destructivas.
## Próximo paso
Recuperar workflows y metadatos saneados; ejecutar pruebas en entorno aislado. Issues #6–#8; PR #15.

## Inicio de nueva conversación
Continúa exclusivamente el tema «ERPNext — Helpdesk» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
