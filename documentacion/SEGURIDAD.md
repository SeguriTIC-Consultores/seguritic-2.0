# Reglas de seguridad

- Repositorio privado, MFA, acceso mínimo y revisión periódica de miembros y aplicaciones conectadas.
- No versionar secretos, tokens, contraseñas, claves privadas, archivos de entorno reales, bases de datos, nóminas ni evidencias de clientes.
- Revisar contenido y diff antes de cada commit; .gitignore no elimina secretos ya rastreados.
- Exportar configuraciones en un área excluida de Git; sanear datos de ejemplo, encabezados de autenticación, URLs sensibles y referencias privadas antes de incorporar.
- Si se expone una clave, revocarla o rotarla; evaluar historial y accesos afectados.
- No desactivar la verificación de identidad SSH/TLS ni abrir interfaces administrativas a Internet.
- Evaluar VPN con identidad individual, MFA cuando aplique, ACL mínimas, registro y revocación.
- Realizar respaldos cifrados, separados del repositorio, con restauración de prueba antes de cambios de riesgo.
- Usar datos ficticios en desarrollo y validar permisos de ERPNext por documento y archivo.
- Verificar firma de WhatsApp y asociar número autorizado a técnico; no confiar en identificadores autodeclarados.
- Validar transición y asignación del ticket en una operación segura; controlar concurrencia, idempotencia y auditoría.
- GPS solo durante eventos del servicio y con información al personal; no rastreo continuo. Definir retención y acceso a evidencias.
