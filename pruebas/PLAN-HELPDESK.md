# Plan de pruebas de Helpdesk

Ejecutar el prototipo local con Node.js 22 o superior:

```bash
node --test pruebas/validar-accion.test.cjs
```

No requiere credenciales ni conexión a servidores. El código modela reglas puras, no sustituye los workflows ni el backend.

Pruebas de integración pendientes, en ambiente aislado y con datos ficticios:
- Asignación vigente y permisos efectivos de usuario de integración.
- Repetición del mismo evento y eventos concurrentes; una sola transición y fecha.
- Reasignación simultánea y revocación de acceso.
- Carga privada: MIME real, tamaño, acceso no autorizado y errores de almacenamiento.
- Cierre administrativo, reapertura, SLA y excepción sin GPS.
- Visibilidad de campos en Helpdesk y exactitud de indicadores.
- Firma de Meta, notificación de error y selección inequívoca de servicio.

No declarar éxito de integración hasta ejecutar estas pruebas.
