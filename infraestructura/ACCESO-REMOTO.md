# Acceso remoto seguro (diseño pendiente)

Objetivo: administrar la infraestructura desde fuera de la oficina sin publicar los paneles de Proxmox, ERPNext o n8n.

Evaluar WireGuard y Tailscale según firewall, router, identidad, licenciamiento empresarial, facilidad de revocación y requisitos de auditoría. No se ha elegido ni instalado una solución.

Criterios de aceptación:
- Revisar topología y acceso disponible en oficina antes de instalar.
- Definir usuarios, dispositivos autorizados, rutas y servicios estrictamente necesarios.
- Evitar acceso general a toda la LAN cuando no haga falta.
- Validar autenticación, revocación, conexión desde red externa y registro de actividad.
- Documentar procedimiento de recuperación y reversión.
- No abrir SSH ni paneles administrativos al público.

Dependencia: acceso autorizado a la oficina y aprobación de la solución. No se ejecuta ningún cambio de red desde este documento.
