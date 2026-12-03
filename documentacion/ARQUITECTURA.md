# Arquitectura de referencia

Diseño basado en el trabajo previo; topología y versiones actuales pendientes de verificar.

```mermaid
flowchart LR
  U[Administracion y gerencia] --> H[ERPNext Helpdesk]
  T[Tecnicos] --> W[WhatsApp oficial - pendiente]
  W --> N[n8n]
  N <--> H
  H --> F[Evidencias privadas - pendiente]
  H --> D[Panel gerencial - pendiente]
  subgraph Infraestructura de oficina
    H
    N
    F
  end
  G[GitHub privado] --> C[Estacion de desarrollo]
  C -. acceso remoto autorizado pendiente .-> N
  C -. acceso remoto autorizado pendiente .-> H
```

ERPNext es la fuente de verdad operativa. n8n orquesta eventos y acciones; GitHub conserva código y documentación saneada, no registros de operación.

Proxmox aloja las máquinas virtuales; los respaldos completos se almacenan por separado. No exponer interfaces administrativas a Internet. La entrada HTTPS de WhatsApp, cuando exista, debe limitarse al endpoint previsto y validar firmas.

Las líneas de desarrollo no representan despliegue automático.
