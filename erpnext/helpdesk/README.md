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

## Reversión local

Detén el proceso con Ctrl+C. El archivo `erpnext/helpdesk/demo.sqlite` conserva el estado al reiniciar. Para una sesión nueva, conserva ese archivo y configura `SEGURITIC_DEMO_DB` con una ruta nueva. Puedes configurar `SEGURITIC_DEMO_PORT` para una segunda sesión local. La demo escucha exclusivamente en loopback, usa SQLite incluido en Node.js 24 y no se conecta a ERPNext ni a n8n.
