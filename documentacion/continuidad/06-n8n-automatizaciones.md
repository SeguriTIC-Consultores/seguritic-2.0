# n8n y automatizaciones

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Orquestar eventos sin convertir n8n en fuente de verdad.
## Instalación verificada
automation-01, n8n 2.38.7, PostgreSQL 16-alpine, Compose seguritic-automation. Puerto web 5678 publicado; base de datos sin puerto publicado. Versiones exactas de parche de PostgreSQL pendientes.
## Flujo histórico
Webhook POST whatsapp-simulator → Interpretar Accion → Consultar ticket ERPNext → Validar transicion → Actualizar ticket ERPNext. Header Auth en webhook de prueba; GET/PUT de API con usuario de integración. El webhook de test se registra temporalmente al escuchar; respuesta inmediata de inicio no confirma escritura.
Errores resueltos en pruebas: 404 por webhook no registrado, 403 de permiso documental, nodo referenciado inexistente, filtro JSON literal en lugar de expresión y ausencia de _assign en consulta individual. La consulta por colección devolvió asignación y permitió diferenciar técnicos.
## Pendientes
Exportar workflows saneados, fijar versión/digest de imagen, respaldar PostgreSQL y clave de cifrado, rotar claves de prueba expuestas, migrar tokens a credenciales seguras, validar autenticación y respuestas finales. No exportar credenciales en claro ni incluir .env. Conservar origen del evento y deduplicar.
## Próximo paso
Tras backups, inventariar workflows y dependencias en entorno autorizado. Issues #4–#6 y #9; PR #15.

## Inicio de nueva conversación
Continúa exclusivamente el tema «n8n y automatizaciones» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
