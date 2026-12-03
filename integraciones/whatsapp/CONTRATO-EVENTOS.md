# Contrato interno de eventos del técnico (borrador)

Esta interfaz no es el payload de Meta. Un adaptador de entrada autenticado debe verificar firma sobre el cuerpo original, resolver el número a una identidad interna habilitada y normalizar los eventos. El simulador no autentica personas. No aceptar simulated_user ni identidades declaradas por el remitente en producción.

Ejemplo ficticio de acción normalizada:

```json
{
  "eventId": "test-event-001",
  "ticket": "DEMO-001",
  "action": "LLEGUE",
  "lat": 7.1,
  "lon": -73.1
}
```

La identidad del actor, la asignación activa, el estado y la hora confiable se suministran por el adaptador y el servidor, no desde el mensaje del cliente. Las coordenadas son datos declarados, no prueba de presencia física.

## Flujo de conversación propuesto

1. Notificar asignación con número de servicio y opciones permitidas.
2. Aceptar y confirmar el servicio explícitamente.
3. Reportar EN CAMINO.
4. Solicitar ubicación compartida para LLEGUE; mantener contexto del caso.
5. Recibir observaciones, evidencias y ubicación de salida; finalizar cuando corresponda.
6. Informar resultado confirmado por ERPNext; no devolver éxito por mera recepción del webhook.

Si existen varios servicios activos, exigir selección explícita. Las fotos y ubicación pueden llegar como mensajes distintos; no inferir ticket ambiguo. Las políticas de ventana y plantillas, medios y costos deben verificarse al conectar Meta.

## Respuestas internas

- 400: estructura o valores inválidos.
- 403: identidad no autorizada o sin asignación vigente.
- 409: transición incompatible o evento en conflicto.
- 200: operación confirmada o repetición idéntica ya procesada.

Un registro de eventos con clave única, comprobación de contenido y transacción de actualización será responsabilidad del servidor. El módulo local de validación no ofrece autenticación, persistencia ni deduplicación.
