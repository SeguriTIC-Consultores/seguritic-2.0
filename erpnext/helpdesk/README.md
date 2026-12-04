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

Para la revisión con coordinación, comprueben quién puede asignar y aprobar, qué observaciones bastan para aceptar el trabajo y qué debe ocurrir cuando hay devolución, falta de GPS o reasignación. Registren cada decisión pendiente en #6 o #8 con el resultado observado y la regla que esperan.

La demo reutiliza el validador de #15 y los grupos de estados del panel #16. La identidad se selecciona libremente en el navegador. SQLite local conserva estado, historial y deduplicación en una transacción. Usa solo datos ficticios. Para un piloto con identidades reales se requiere un proveedor autorizado, política de evidencias y revisión de excepciones.

## Reversión local

Detén el proceso con Ctrl+C. El archivo `erpnext/helpdesk/demo.sqlite` conserva el estado al reiniciar. Para una sesión nueva, conserva ese archivo y configura `SEGURITIC_DEMO_DB` con una ruta nueva. Puedes configurar `SEGURITIC_DEMO_PORT` para una segunda sesión local. La demo escucha exclusivamente en loopback, usa SQLite incluido en Node.js 24 y no se conecta a ERPNext ni a n8n.
