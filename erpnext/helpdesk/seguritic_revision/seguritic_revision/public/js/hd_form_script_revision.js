function setupForm({ doc, call, $dialog, toast }) {
  if (!doc.name || !['Finalizado Técnico', 'En corrección'].includes(doc.status)) return { actions: [] };
  const prefix = 'seguritic_revision.revision_servidor.';
  const ticket = doc.name;
  const version = doc.modified;
  let busy = false;

  function action(label, operation, confirmation, fieldLabel) {
    return {
      label,
      async onClick() {
        if (busy) return;
        busy = true;
        try {
          const available = await call(prefix + 'acciones_disponibles', { ticket });
          if (available.version !== version) {
            toast.error('El servicio cambió. Recarga el ticket antes de continuar.');
            return;
          }
          if (!available.acciones.includes(operation)) {
            toast.error('Esta acción no está disponible para tu perfil.');
            return;
          }
          const noteId = 'seguritic-review-note';
          $dialog({
            title: label,
            message: confirmation,
            html: fieldLabel
              ? `<label for="${noteId}">${fieldLabel}</label><textarea id="${noteId}" maxlength="2000" rows="4" required></textarea>`
              : undefined,
            actions: [{
              label: 'Confirmar',
              variant: 'solid',
              async onClick({ close }) {
                if (busy) return;
                const observacion = fieldLabel ? document.getElementById(noteId)?.value.trim() : '';
                if (fieldLabel && !observacion) {
                  toast.error('Escribe una observación antes de continuar.');
                  return;
                }
                busy = true;
                try {
                  await call(prefix + 'revisar', { ticket, accion: operation, version, observacion });
                  close();
                  window.location.reload();
                } catch {
                  toast.error('No se pudo guardar la revisión. Recarga el ticket y vuelve a intentarlo.');
                } finally {
                  busy = false;
                }
              }
            }]
          });
        } catch {
          toast.error('No se pudieron comprobar los permisos de revisión.');
        } finally {
          busy = false;
        }
      }
    };
  }

  const options = doc.status === 'En corrección'
    ? [action('Enviar corrección', 'corregir', '', 'Observaciones de corrección')]
    : [
        action('Devolver para corrección', 'devolver', '', 'Motivo de devolución'),
        action('Aprobar y cerrar', 'aprobar', '¿Confirmas que el servicio está listo para cerrar?')
      ];
  return { actions: [{ group: 'Revisión SeguriTIC', options }] };
}
