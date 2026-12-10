# Demo local de servicios técnicos

Desde la raíz del repositorio, con Node.js 24:

```sh
node erpnext/helpdesk/demo.cjs
node --test pruebas/validar-accion.test.cjs pruebas/demo-helpdesk.test.cjs
```

Ejecuta las pruebas en otra terminal. Abre [el panel local](http://127.0.0.1:8787).

## Aceptación

1. Administración asigna DEMO-001 al Técnico A. El Técnico B ve su bandeja vacía.
2. El Técnico A acepta, marca en camino, registra llegada y finaliza con observaciones. La API valida coordenadas ficticias y observaciones obligatorias.
3. Administración ve el servicio en «Por revisar», lee las observaciones y aprueba. El panel cuenta un cerrado y el historial registra las seis transiciones.
4. Las pruebas HTTP comprueban acceso, errores, reintentos y acciones que compiten por la misma versión.

Para probar una devolución, en lugar de aprobar, Administración escribe un motivo y elige «Devolver para corrección». El servicio pasa a «En corrección» y conserva al técnico asignado. El técnico consulta el motivo en el historial, añade observaciones y envía la corrección a revisión. Administración puede aprobar después del nuevo envío. El historial conserva el motivo y las observaciones anteriores.

Coordinación debe validar esa regla y acordar qué observaciones bastan para cerrar, qué ocurre sin GPS y quién puede reasignar. Registren el resultado y la regla acordada en #6 o #8.

La demo reutiliza el validador de #15 y los grupos de estados del panel #16. La identidad se selecciona libremente en el navegador. SQLite local conserva estado, historial y deduplicación en una transacción. Usa solo datos ficticios. Para un piloto con identidades reales se requiere un proveedor autorizado, política de evidencias y revisión de excepciones.

## WhatsApp simulado

En los cuatro pasos del técnico, elige «WhatsApp simulado» como canal. El panel seguirá mostrando el mismo ticket y marcará el canal en el historial. Administración revisa y cierra desde el panel. La ubicación usada en la demo es ficticia.

El panel llama a `POST /api/demo/whatsapp` con un remitente ficticio (`sim-tech-a` o `sim-tech-b`), ticket, identificador del evento, versión y acción. El remitente se resuelve en el servidor. Para llegada y finalización se incluyen coordenadas y, al finalizar, observaciones. Los reintentos con el mismo contenido devuelven el resultado original. Una versión anterior o el mismo identificador con otro contenido se rechazan. La prueba HTTP verifica el recorrido y el historial compartido.

Esta ruta es exclusiva de la demo local. La conexión a WhatsApp oficial requiere una entrada verificada, el vínculo entre número y usuario en Helpdesk, contexto firmado de ticket y versión, y deduplicación transaccional en el servidor de destino.

## Reversión local

Detén el proceso con Ctrl+C. El archivo `erpnext/helpdesk/demo.sqlite` conserva el estado al reiniciar. Para una sesión nueva, conserva ese archivo y configura `SEGURITIC_DEMO_DB` con una ruta nueva. Puedes configurar `SEGURITIC_DEMO_PORT` para una segunda sesión local. La demo escucha exclusivamente en loopback, usa SQLite incluido en Node.js 24 y no se conecta a ERPNext ni a n8n.
