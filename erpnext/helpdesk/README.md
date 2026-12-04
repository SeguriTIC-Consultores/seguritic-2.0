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

La demo reutiliza el validador de #15 y los grupos de estados del panel #16. La identidad se selecciona libremente en el navegador y la simulación mantiene los datos y las claves de idempotencia en memoria de un único proceso. Usa solo datos ficticios. Para un piloto se requieren autenticación real, persistencia transaccional, política de evidencias y revisión de excepciones.

## Reversión local

Detén el proceso con Ctrl+C. Al reiniciar se recupera el ticket inicial. La demo escucha exclusivamente en loopback y no tiene dependencias, migraciones ni integración con ERPNext o n8n.
