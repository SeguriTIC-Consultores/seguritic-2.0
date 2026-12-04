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

La prueba inicial usó un perfil administrador. La segunda prueba usó Agent y Agent Manager con una regla temporal en consola. Verificó la devolución con motivo, el reenvío por el agente asignado y el cierre exclusivo del gestor después de la corrección, con reversión al terminar. [Resultado en #8](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/8#issuecomment-7414162820).

## Candidato para el sitio aislado

`revision_servidor.py` está listo para incorporar a una app Frappe del entorno de pruebas. En el `hooks.py` de esa app, agregar `<app>.revision_servidor.validar_guardado` al evento `validate` de `HD Ticket`, conservando los ganchos existentes. Configurar el estado En corrección antes de habilitar las acciones y verificar su efecto sobre SLA. El formulario debe enviar POST a `/api/method/<app>.revision_servidor.revisar` con `ticket`, `accion`, `version` (valor actual de `modified`) y `observacion` para devolución o corrección.

Antes de activar el candidato fuera del clon, comprobar el guardado directo desde portal y API, las acciones de Helpdesk que escriben por otras rutas, los permisos de escritura por rol y dos solicitudes contra la misma versión. Si hay que revertir, retirar el gancho y las acciones solo en el clon y restaurar su configuración de estados.
