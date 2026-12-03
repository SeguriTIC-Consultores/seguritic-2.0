# Diseño operativo de servicios técnicos

Propuesta para validación de coordinación. Basada en el simulador histórico; no desplegada.

## Roles y pantallas

| Rol | Vista propuesta | Operaciones |
| --- | --- | --- |
| Administración | Bandeja de solicitudes y agenda | Crear, priorizar, asignar, reasignar y revisar cierre |
| Técnico | Mis servicios, detalle y evidencias | Aceptar, reportar traslado, llegada y finalización de casos propios |
| Coordinación | Servicios en curso, incidencias y revisión | Supervisar, resolver excepciones y aprobar según permisos |
| Gerencia | Indicadores y detalle autorizado | Consultar métricas y validar cuando corresponda |

El portal Helpdesk será la primera opción; confirmar si sus componentes admiten los campos y acciones antes de desarrollar una interfaz adicional.

## Estados

| Origen | Acción | Destino | Requisitos |
| --- | --- | --- | --- |
| Open o Asignado | ACEPTAR | Aceptado | Técnico con asignación activa |
| Aceptado | EN CAMINO | En camino | Asignación activa |
| En camino | LLEGUE | En sitio | Ubicación compartida y válida |
| En sitio | FINALIZAR | Finalizado Técnico | Ubicación de salida y observaciones |
| Finalizado Técnico | Validar | Closed | Revisor autorizado; política de evidencias aprobada |

La última transición es una propuesta no implementada. Acordar excepciones: sin GPS, reprogramación, rechazo, reasignación, reapertura y falta de conectividad. No resetear estados ni borrar evidencia histórica para resolverlas.

## Evidencias y privacidad

Adjuntar archivos privados a través de la integración autorizada. Validar tipo real, tamaño, asignación, acceso por documento y rol; registrar autor y hora. No guardar archivos ni GPS reales en Git. Definir cantidad de fotos exigida, retención y procedimiento de excepción con coordinación.

## Consistencia y SLA

ERPNext es la fuente de verdad. Aplicar autorización, comprobación de asignación vigente, transición, deduplicación y actualización en una transacción del servidor. Una lectura seguida de PUT desde n8n no garantiza exclusión mutua. Registrar actor, acción, fecha y evento idempotente. Revisar si la categoría Resolved de Finalizado Técnico detiene SLA antes de la revisión administrativa.

## Indicadores propuestos

- Pendientes, asignados y servicios en sitio.
- Tiempo asignación a aceptación; aceptación a salida; salida a llegada.
- Duración en sitio y tiempo hasta cierre administrativo.
- Casos sin evidencia o con excepción autorizada.
- Cumplimiento SLA conforme a reglas aprobadas.

Excluir tiempos faltantes de promedios y mostrar cantidad de casos excluidos. No usar coordenadas para seguimiento continuo ni evaluación fuera del servicio.
