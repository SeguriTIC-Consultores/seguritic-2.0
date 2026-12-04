# Inventario y mapeo de Helpdesk

Ejecutar en la consola Bench del **sitio ERPNext restaurado y aislado**, desde un directorio que contenga este archivo. Confirmar el sitio antes de abrir la consola.

```text
bench --site NOMBRE_DEL_SITIO_AISLADO console
```

Dentro de la consola:

```python
exec(open("/ruta/local/inventario-hd-ticket.py", encoding="utf-8").read())
```

El resultado incluye nombres técnicos y tipos de campos, además del catálogo de estados. No consulta tickets ni exporta datos de clientes, usuarios o credenciales. Revisar la salida antes de adjuntarla en #4 o #8.

| Necesidad | Buscar primero en la instancia | Verificar antes del piloto |
| --- | --- | --- |
| Registro y técnico asignado | `HD Ticket` y mecanismo de asignación de Helpdesk | Confirmar la asignación activa en el servidor en cada acción. |
| Aceptación y recorrido | `custom_fecha_aceptacion`, `custom_fecha_en_camino`, `custom_fecha_llegada` | Confirmar si ya existen como `Datetime`, y comprobar los estados Aceptado, En camino y En sitio. |
| Llegada y salida | `custom_latitud_llegada`, `custom_longitud_llegada`, `custom_latitud_salida`, `custom_longitud_salida` | Validar tipo numérico, acceso y tratamiento cuando no hay GPS. |
| Finalización técnica | `custom_fecha_finalizacion_tecnica`, `custom_observaciones_tecnicas` | Confirmar tipos y separar el fin técnico de la aprobación. |
| Devolución y cierre | Catálogo de estados y notas internas de Helpdesk | Verificar rol de aprobación, estado En corrección, motivo obligatorio, historial y efecto sobre SLA. |

Los nombres `custom_*` se tomaron del prototipo. Su existencia y sus tipos en el sitio siguen pendientes del inventario. Comparar los resultados antes de crear campos o estados. Probar las transiciones en la instancia aislada con un ticket sintético antes de conectar WhatsApp.
