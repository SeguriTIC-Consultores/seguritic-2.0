# Forma de trabajo

1. Registrar la tarea en GitHub Issues con objetivo, prioridad y criterios de aceptación.
2. Crear una rama corta desde main actualizada: feat/<tema>, fix/<tema> o docs/<tema>.
3. Usar cambios pequeños, datos ficticios y mensajes de commit claros.
4. Revisar diff y comprobar ausencia de credenciales y datos operativos.
5. Abrir pull request a main, documentar pruebas y obtener revisión autorizada antes de integrar.
6. Separar aprobación de código y autorización de despliegue. Respaldar y preparar reversión antes de modificar producción.
7. Cerrar la tarea solo con evidencia de aceptación y actualizar documentación.

main representa la base revisada, no implica que el contenido esté desplegado. No se crean ramas permanentes de desarrollo por ahora; se propone usar ramas por tarea. Configurar protección de main si el plan y los permisos lo permiten. La política descrita aún no está impuesta técnicamente.
