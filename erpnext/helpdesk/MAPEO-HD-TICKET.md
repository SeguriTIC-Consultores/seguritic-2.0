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

## Verificación en VM 901, 4 de diciembre de 2026

- Se confirmaron los nueve campos personalizados de la tabla. Las cuatro fechas son `Datetime`, las cuatro coordenadas son `Float` y la observación es `Small Text`.
- El catálogo del clon contiene Asignado, Aceptado, En camino y En sitio en categoría Open. Finalizado Técnico y Closed están en categoría Resolved. En corrección no está en el catálogo. Revisar el efecto sobre SLA antes de agregar la devolución o cambiar categorías.
- Con un ticket sintético se probó el alta en Open y el guardado de los cinco estados operativos hasta Finalizado Técnico. Frappe rechazó un guardado con una versión anterior del documento; la prueba pasó al recargar antes de cada cambio. La transacción se revirtió y se verificó que el ticket ya no existía.

La prueba usó un perfil administrador y cambios nativos de estado. Quedan por validar la asignación activa, los permisos por rol y la devolución con motivo antes de conectar WhatsApp.
