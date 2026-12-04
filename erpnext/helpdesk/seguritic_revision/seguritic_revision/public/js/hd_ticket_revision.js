frappe.ui.form.on('HD Ticket', {
  async refresh(frm) {
    if (frm.is_new() || !['Finalizado Técnico', 'En corrección'].includes(frm.doc.status)) return;
    const ticket = frm.doc.name;
    const version = frm.doc.modified;
    const prefix = 'seguritic_revision.revision_servidor.';
    const { message } = await frappe.call({
      method: prefix + 'acciones_disponibles', type: 'GET', args: { ticket }
    });
    if (frm.doc.name !== ticket || frm.doc.modified !== version || message.version !== version) return;

    const labels = {
      devolver: 'Devolver para corrección',
      corregir: 'Enviar corrección a revisión',
      aprobar: 'Aprobar y cerrar'
    };
    let enviando = false;
    async function enviar(accion, observacion = '') {
      if (enviando) return;
      enviando = true;
      try {
        await frappe.call({
          method: prefix + 'revisar', type: 'POST', freeze: true,
          args: { ticket, accion, version, observacion }
        });
        await frm.reload_doc();
      } finally {
        enviando = false;
      }
    }

    for (const accion of message.acciones) {
      frm.add_custom_button(__(labels[accion]), () => {
        if (accion === 'aprobar') {
          frappe.confirm(__('¿Aprobar y cerrar este servicio?'), () => enviar(accion));
          return;
        }
        frappe.prompt([{
          fieldname: 'observacion', fieldtype: 'Small Text', reqd: 1,
          label: __(accion === 'devolver' ? 'Motivo de devolución' : 'Observaciones de corrección')
        }], ({ observacion }) => enviar(accion, observacion), __(labels[accion]), __('Enviar'));
      }, __('Revisión SeguriTIC'));
    }
  }
});
