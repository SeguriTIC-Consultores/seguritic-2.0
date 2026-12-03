# Dashboard gerencial — prototipo

Abrir `index.html` directamente en un navegador moderno. No requiere servidor, Internet ni credenciales. Los filtros de fecha de solicitud, técnico y estado funcionan sobre 12 servicios ficticios. Los demás módulos de navegación son conceptuales.

## Indicadores de esta demostración
- Total: registros que cumplen filtros.
- Sin iniciar: Open. Operación: Asignado, Aceptado, En camino y En sitio.
- Por validar: Finalizado Técnico. Cerrado: Closed.
- Carga: tickets en operación por técnico. No representa disponibilidad ni horas trabajadas.
- Traslado y duración en sitio: media de mediciones no nulas, en minutos; se muestra el denominador.
- No incluye SLA, facturación, ubicación real, productividad individual ni permisos reales.

## Próxima integración
Definir endpoint de lectura autenticado, permisos por rol y alcance de clientes, paginación, fechas de corte, zona America/Bogota y cálculo a partir de timestamps reales. Validar con coordinación cómo tratar cancelados, reprogramados y reaperturas. No almacenar tokens en navegador ni permitir consultas directas con credenciales de integración.

Este prototipo no es un despliegue, no accede a ERPNext y no acredita funcionalidad de integración. Relacionado con issue #13.
