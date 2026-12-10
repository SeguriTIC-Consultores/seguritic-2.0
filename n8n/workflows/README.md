# Workflows n8n

Incorporar únicamente JSON revisados y saneados. Sustituir credenciales literales por referencias seguras. Mantener los flujos de prueba separados de producción.

## WhatsApp - Simulador Tecnicos

- `whatsapp-simulador-tecnicos.exportado.json`: exportación saneada de la instancia vigente, con los cinco nodos y sus conexiones. Se omitieron credenciales, encabezados con valores, identificadores de la instancia y datos fijados. El destino y la ruta del webhook se sustituyeron por valores de pruebas.
- `whatsapp-simulador-tecnicos.pruebas.json`: variante que conserva el flujo y cambia la escritura del ticket por la acción autenticada de Helpdesk 0.1.2. El remitente del mensaje no determina el usuario: el servidor usa la sesión o credencial del agente y comprueba la asignación. El webhook responde después de la acción final.

Importar la variante únicamente en n8n de pruebas, como flujo inactivo. Cambiar ambos destinos `helpdesk-pruebas.invalid` por el Helpdesk aislado y asociar las credenciales de pruebas en los nodos. Instalar y migrar la app 0.1.2 en el clon antes de ejecutar. La prueba requiere conectividad privada entre los clones y una credencial del técnico asignado. Probar con ubicación y observaciones ficticias, usando el mismo `eventId` y `version` para repetir exactamente un evento. La variante no conecta con Meta ni resuelve teléfonos reales.

Al activar la variante en el entorno aislado, usar `POST /webhook/seguritic-whatsapp-helpdesk-pruebas` con el encabezado configurado en la credencial del webhook. Para el primer evento, enviar `ticket`, `action: "ACEPTAR"`, `eventId` y `version` (el valor `modified` del ticket asignado). Para cada acción posterior, usar un `eventId` nuevo y la versión devuelta por la acción anterior. `LLEGUÉ` y `FINALIZAR` requieren `lat` y `lon` numéricos. `FINALIZAR` también requiere `observaciones`.
