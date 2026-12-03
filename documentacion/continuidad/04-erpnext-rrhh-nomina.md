# ERPNext — Recursos humanos y nómina

Corte: 2026-12-03. Documento de continuidad basado en historial disponible y resultados aportados; no es certificación del estado presente. Revisar contra GitHub y servidores antes de ejecutar cambios.

## Objetivo
Configurar nómina colombiana, empleados y novedades con trazabilidad y aprobación contable.
## Evidencia histórica recuperada
- ERPNext 16.35.0, Frappe 16.34.0 y HRMS 16.18.1 instalados.
- Se configuró una estructura salarial mensual en COP, marcada activa y predeterminada, con salario básico por fórmula base y otros componentes. La captura histórica de la estructura muestra docstatus 0, por lo que no demuestra aprobación.
- Se investigaron salario básico, auxilio, extras/recargos, deducciones, anticipos, contribuciones patronales y cuentas del PUC. Existe cuenta 2505 de salarios por pagar; se inspeccionaron cuentas de gastos y pasivos.
- Se creó un proceso de nómina de prueba en borrador y se observó un comprobante en Draft sin vínculo al proceso en una consulta. La evidencia inicial no demostraba el envío definitivo de comprobantes ni su contabilización. Los reportes posteriores se detallan en la validación de septiembre.
- Se inspeccionó código de HRMS: al enviar comprobantes vía Payroll Entry se genera asiento de causación; contribuciones patronales tienen tabla separada y requieren verificar tratamiento contable.
## Pendientes y decisiones
Validar reglas colombianas vigentes por periodo con contador, exoneraciones y tasas aplicables; mapear componentes, anticipos y cuentas; probar liquidación y contabilización en entorno aislado. No modificar asientos confirmados para solucionar pruebas. No publicar datos de empleados, nómina individual ni certificados.
## Próximo paso
Ejecutar la verificación de solo lectura de septiembre sobre el lote y los asientos existentes. Entregar los resultados agregados a Contabilidad para el cotejo con su cálculo aprobado.

## Validación de septiembre de 2026

### Evidencia histórica recuperada el 3 de diciembre de 2026

- El 30 de septiembre se reportó una prueba con un asiento balanceado y un abono a un anticipo. El 3 de octubre se reportó que el proceso de septiembre se recreó, quedó enviado y se identificó un asiento de causación. Esos reportes amplían la evidencia inicial del borrador.
- Sigue pendiente confirmar el estado de los comprobantes y del asiento en ERPNext, sus vínculos y el efecto final sobre el saldo del anticipo. Un Payroll Entry enviado puede tener comprobantes aún en borrador. Frappe documenta que la causación se genera al enviar los comprobantes desde el Payroll Entry. [Documentación de Frappe HR](https://docs.frappe.io/hr/payroll-entry)
- El [issue #12](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/12) sigue abierto. Además de nómina y controles, abarca la definición del sistema contable oficial, las responsabilidades y la evaluación de Cuenti.

### Verificación de solo lectura

Aplicar los filtros de compañía y periodo a los registros ya existentes. Registrar fecha de consulta, entorno, conteos y resultado por control. Mantener las referencias que permitan identificar comprobantes individuales en la evidencia interna de Contabilidad.

| Control | Evidencia requerida | Criterio de aceptación |
| --- | --- | --- |
| Estructura y asignaciones | Estado de la estructura, fechas efectivas, moneda, frecuencia y conteo de empleados incluidos con asignación vigente | Estructura enviada, mensual en COP y asignación aplicable a cada empleado incluido. Revisar faltantes y solapamientos antes de liquidar. |
| Proceso y comprobantes | Estado del Payroll Entry y conteos de Salary Slips en borrador, enviados y cancelados. Revisar vínculo al proceso y cobertura del lote | Todos los comprobantes esperados están enviados y vinculados al proceso correcto. Cada excepción o duplicado queda explicado. |
| Causación y pago | Estado y vínculos de los asientos, totales débito/crédito, centro de costo, movimiento de 2505 y cuentas de deducciones | Asiento de causación enviado y balanceado. Conciliar 2505 contra el neto por pagar con el redondeo aprobado. Si hubo pago, verificar su asiento y referencia por separado. |
| Anticipo | Saldo previo, movimiento del periodo, saldo posterior y cuenta usada | El descuento del comprobante coincide con un único abono contabilizado y con la reducción del saldo. |
| Revisión contable | Comparativo por componente con el cálculo aprobado para septiembre y mapa de cuentas | Contabilidad valida devengos, deducciones, redondeo, contribuciones patronales, tratamiento de exoneraciones y diferencias del periodo. |

Sin acceso autenticado de solo lectura ni un exporte agregado del periodo disponible para esta revisión, los controles quedan pendientes de ejecución. Cualquier repetición que genere comprobantes o asientos debe hacerse en un entorno aislado con datos ficticios y cálculo de referencia aprobado por Contabilidad. El caso mínimo cubre nómina mensual con un anticipo y verifica que el descuento, la causación y el saldo se concilien al final.

## Inicio de nueva conversación
Continúa exclusivamente el tema «ERPNext — Recursos humanos y nómina» del proyecto SeguriTIC 2.0. Usa este documento como contexto, revisa referencias y no repitas tareas confirmadas sin motivo. Distingue pruebas de producción. No solicites secretos ni modifiques producción sin control de cambios.
