# ERPNext — Recursos humanos y nómina

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Configurar nómina colombiana, empleados y novedades con trazabilidad y aprobación contable.
## Evidencia histórica recuperada
- ERPNext 16.35.0, Frappe 16.34.0 y HRMS 16.18.1 instalados.
- Se configuró una estructura salarial mensual en COP, marcada activa y predeterminada, con salario básico por fórmula base y otros componentes. La captura histórica de la estructura muestra docstatus 0, por lo que no demuestra aprobación.
- Se investigaron salario básico, auxilio, extras/recargos, deducciones, anticipos, contribuciones patronales y cuentas del PUC. Existe cuenta 2505 de salarios por pagar; se inspeccionaron cuentas de gastos y pasivos.
- Se creó un proceso de nómina de prueba en borrador y se observó un comprobante en Draft sin vínculo al proceso en una consulta. No hay evidencia de nómina enviada/contabilizada con éxito.
- Se inspeccionó código de HRMS: al enviar comprobantes vía Payroll Entry se genera asiento de causación; contribuciones patronales tienen tabla separada y requieren verificar tratamiento contable.
## Pendientes y decisiones
Validar reglas colombianas vigentes por periodo con contador, exoneraciones y tasas aplicables; mapear componentes, anticipos y cuentas; probar liquidación y contabilización en entorno aislado. No modificar asientos confirmados para solucionar pruebas. No publicar datos de empleados, nómina individual ni certificados.
## Próximo paso
Confirmar estado actual de estructura, asignaciones, procesos y asientos usando consultas agregadas o ficticias; comparar resultados con cálculo aprobado por contador. Referencia issue #12.

## Inicio de nueva conversación
Continúa exclusivamente el tema «ERPNext — Recursos humanos y nómina» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
