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

## Aplicación para el sitio aislado

La carpeta `seguritic_revision` contiene el paquete Frappe. Incluye el gancho de validación de `HD Ticket`, las acciones del formulario de Desk y una API autenticada. La versión 0.1.1 incluye además el script para el portal interno de agentes. WhatsApp todavía requiere su propia integración.

En el clon, incorporar el paquete al Bench usando la imagen de pruebas y registrar `seguritic_revision` como app del Bench. Los contenedores que comparten el sitio deben usar la misma imagen. Crear o verificar el estado En corrección con un gestor, decidir su categoría de SLA, ejecutar `bench --site SITIO_AISLADO install-app seguritic_revision` y comprobar la disponibilidad de los archivos públicos. La instalación no crea estados ni modifica permisos de usuarios.

| Acción | API | Comprobación |
| --- | --- | --- |
| Consultar acciones | GET `/api/method/seguritic_revision.revision_servidor.acciones_disponibles` | Enviar `ticket`. Devuelve acciones para la sesión y la versión actual. |
| Ejecutar acción | POST `/api/method/seguritic_revision.revision_servidor.revisar` | Enviar `ticket`, `accion`, `version` y `observacion` para devolución o corrección. |
| Probar cierre o edición directa | Formulario Desk y API de documentos | Verificar que el flujo protegido exige las acciones de revisión, mientras un ticket de soporte común conserva su comportamiento. |

Para la aceptación en el clon, usar un agente asignado, un segundo agente y un gestor. Probar que dos solicitudes con la misma versión no confirmen dos cambios y verificar en el historial el motivo y las observaciones anteriores. Comprobar los caminos de escritura propios de Helpdesk y el efecto sobre SLA antes de extender el uso. Para volver atrás, restaurar el clon previo a la instalación y su configuración de estados.

Pruebas locales desde la raíz: `python pruebas/test_revision_servidor.py`. Usan Frappe simulado y comprueban el flujo, visibilidad, permisos, versión anterior y guardado directo.

## Reconstrucción y aceptación autenticada

La versión 0.1.0 se instaló manualmente en los seis contenedores Frappe del clon. La prueba desde consola pasó con perfil de gestor y dos técnicos. El sitio también respondió por HTTP y rechazó la consulta de acciones sin sesión. [Evidencia de la instalación](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/8#issuecomment-7415032786).

Para recrear esos contenedores, preparar un directorio de compilación que contenga exclusivamente el archivo `Dockerfile.pruebas` y el wheel verificado `seguritic_revision-0.1.0-py3-none-any.whl`. En la VM 901, usar la imagen base local del clon y su huella del paquete publicada. El comando instala el wheel sin llegar a Internet.

```sh
docker build --network none --pull=false -f Dockerfile.pruebas \
  --build-arg REVISION_SHA256=55e1aa4da4a9ffdf2acd36691812f2114ba4e34af88e6cf47077d30ac9288eb8 \
  -t seguritic-frappe:revision-pruebas-0.1.0 .
```

Desde `/opt/frappe/gitops` **en la VM 901**, usar la configuración de pruebas junto al archivo base. Solo se recrean los seis servicios Frappe. Conservar fuera del clon el respaldo y la configuración previos.

```sh
docker compose -p erpnext -f erpnext-hrms.yml -f erpnext-revision-pruebas.override.yml \
  up -d --no-deps --pull never backend frontend queue-short queue-long scheduler websocket
```

Se ejecutó en la VM 901 y se comprobó que los seis servicios usan la imagen local. MariaDB siguió saludable y el ticket cerrado se conservó. Después de recrear los contenedores volvieron a responder el ping, Desk y la carga autenticada del formulario con su script.

Desde la VM sin red, preparar un ticket ficticio finalizado y asignarlo al técnico de prueba. Su asunto debe empezar por `SeguriTIC ensayo API - `. Configurar las credenciales de prueba de gestor, técnico asignado y segundo técnico en `SEGURITIC_GESTOR`, `SEGURITIC_TECNICO` y `SEGURITIC_OTRO_TECNICO`, respectivamente, usando el formato `api_key:api_secret`. Mantener las credenciales fuera de Git y de la línea de comandos. El guion se conecta exclusivamente al servicio local, ejecuta el recorrido y deja el ticket ficticio cerrado. Si falla después de una escritura, inspeccionar el caso y comenzar de nuevo con otro ticket ficticio.

```sh
python3 pruebas/aceptacion_revision_api.py --sitio SITIO_AISLADO --ticket ID_FICTICIO --solo-lectura
python3 pruebas/aceptacion_revision_api.py --sitio SITIO_AISLADO --ticket ID_FICTICIO
```

El primer comando comprueba que las tres credenciales abren sesiones de cuentas distintas, que el ticket es de prueba y que el gestor y el técnico ven las acciones iniciales esperadas. El segundo repite esa comprobación y ejecuta el flujo completo.

En Desk, comprobar botones según el rol e historial. Para medir SLA, repetir con un ticket ficticio que tenga una política de respuesta y resolución activa. Registrar los tiempos antes de la devolución, durante En corrección y después del cierre, y decidir si debe reanudarse el reloj durante la corrección.

### Verificación autenticada en la VM 901

Con sesiones temporales del gestor y dos agentes existentes, la app instalada completó devolución, corrección y cierre por HTTP. Se rechazaron el cierre directo y la aprobación por el técnico, la corrección por otro técnico y el cierre anticipado del gestor. Dos solicitudes simultáneas sobre una versión devolvieron HTTP 200 y 417. El historial conservó el motivo y las observaciones; el ticket ficticio 0006 quedó cerrado.

Desk respondió HTTP 200 con sesión iniciada y entregó el script de revisión al cargar el formulario de HD Ticket. Queda la comprobación visual de los botones. Con una política SLA activa, los límites de respuesta y resolución siguieron informados durante la prueba. La marca de resolución estaba presente en Finalizado Técnico, desapareció en En corrección y volvió al cerrar. Esto no mide cuánto tiempo se vuelve a contabilizar al devolver.

### Portal interno de agentes, versión 0.1.1

En el clon con la app 0.1.1 instalada, crear un `HD Form Script` para `HD Ticket`, con aplicación en Form y acceso solo al portal de agentes. Usar el contenido de `public/js/hd_form_script_revision.js` de la app. Si ya hay un script activo para el formulario, conservarlo e incorporar las acciones al `setupForm` existente. No habilitar el script para el portal de clientes ni la pantalla de creación.

Para construir la imagen 0.1.1, indicar `REVISION_WHEEL` con el archivo de esa versión y calcular su SHA-256. Usar un tag de pruebas nuevo y actualizar los seis servicios del override del clon para apuntar a él. La configuración 0.1.0 se mantiene como referencia de la última recreación verificada.

Pruebas de las interfaces con contexto simulado: `node --test pruebas/revision-interfaz.test.cjs`. Después de instalar, recorrer devolución, corrección y cierre en el portal real con los roles del clon. Comprobar también el guardado directo a Closed y Resolved desde los estados operativos.

Verificación de 0.1.1 en VM 901: el paquete se instaló mediante la imagen local de pruebas y el override `erpnext-revision-011.override.yml`. El único formulario activo para agentes de HD Ticket es «SeguriTIC Revision de agentes». La consulta autenticada de un ticket por la API nativa de Helpdesk devolvió HTTP 200 e incluyó el script de SeguriTIC. La consulta de acciones por POST también respondió HTTP 200. En una transacción revertida, Helpdesk rechazó los saltos directos de En sitio a Closed y Resolved. Queda pendiente el recorrido visual con los botones del portal.

### Enlace candidato de n8n, versión 0.1.2

En una copia del flujo «WhatsApp - Simulador Tecnicos», el nodo de actualización debe enviar POST a `/api/method/seguritic_revision.revision_servidor.registrar_accion_tecnica`. Usar una sesión o credencial del agente asignado en pruebas. Enviar `ticket`, `accion`, `version` (el valor de `modified` del contexto original), `evento` (identificador estable), y `lat`, `lon`, `observacion` cuando se requieran. Un reintento debe conservar la versión y el contenido originales. El servidor verifica permiso de escritura y asignación activa, y guarda la huella del evento y su respuesta en la misma transacción del ticket.

La versión de pruebas necesita migrar el esquema para instalar `SeguriTIC Evento Tecnico`. Probar en VM 901 con un ticket sintético y las identidades de pruebas antes de enlazar el clon de n8n. El canal oficial queda sujeto a verificar firma y resolver la identidad del remitente sin aceptar identificadores de usuario declarados en mensajes.
