# GitHub y DevOps

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Versionar documentación y código sin datos operativos ni secretos.
## Estado verificado
Repositorio privado SeguriTIC-Consultores/seguritic-2.0, rama main, CLI autenticada y copia local SeguriTIC-2.0-sync; 14 issues históricos. PR #15 Helpdesk y #16 dashboard continúan abiertos en borrador según consulta del 03/12/2026.
## Metodología
Issue con aceptación → rama corta feat/fix/docs → diff y pruebas → PR → revisión → integración aprobada. Main no equivale a producción. Protección técnica de main pendiente de confirmar según plan. No habilitar despliegue automático.
## Seguridad
No versionar .env, claves SSH, tokens, volcados de BD, archivos privados, nóminas, datos de clientes. Revisar cada diff y no depender solo de .gitignore. Rotar secretos expuestos; mantener backups separados. No forzar push, borrar ramas ni fusionar PR sin revisión.
## Próximo paso
Revisar PR de continuidad, #15 y #16; luego recuperación de configuraciones y primera versión reproducible v0.1.0 tras prueba de restauración. Issues #4 y #14. Referencias CONTRIBUTING.md, documentacion/SEGURIDAD.md.

## Inicio de nueva conversación
Continúa exclusivamente el tema «GitHub y DevOps» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
