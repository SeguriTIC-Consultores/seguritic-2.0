# WhatsApp empresarial

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Permitir que técnicos reciban asignaciones y reporten acciones desde WhatsApp oficial.
## Estado
El simulador HTTP histórico funciona para acciones controladas; no demuestra integración con Meta. No hay canal oficial confirmado ni credenciales oficiales validadas.
## Diseño propuesto
Notificar asignación, seleccionar ticket explícito, aceptar, salir, llegar, compartir ubicación, enviar observaciones/fotos y finalizar. ERPNext confirma estado. Si varios casos activos, pedir selección; no inferir identidad del texto recibido.
Validar firma del proveedor sobre cuerpo original y resolver identidad real del remitente con mapeo autorizado. No aceptar simulated_user en producción. Dedupe por identificador de evento; conservar auditoría y no responder éxito antes de confirmar operación.
## Pendientes
Revisar políticas actuales de Meta, plantillas, ventanas, costes, alta empresarial y privacidad; diseñar endpoint HTTPS público limitado al webhook, no exponer panel administrativo. Pruebas con datos ficticios, ubicación y archivos por separado. No rastreo continuo.
## Próximo paso
Aprobar flujo con coordinación y revisar contrato de eventos del PR #15. Issue #9. No dar de alta una cuenta ni publicar el endpoint sin autorización.

## Inicio de nueva conversación
Continúa exclusivamente el tema «WhatsApp empresarial» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
