'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const scripts = path.join(__dirname, '../erpnext/helpdesk/seguritic_revision/seguritic_revision/public/js');
const source = name => fs.readFileSync(path.join(scripts, name), 'utf8');

test('Desk muestra las acciones del servidor y envía la versión presentada', async () => {
  let refresh, prompt;
  const requests = [];
  const buttons = new Map();
  const frm = {
    doc: { name: 'DEMO-001', status: 'Finalizado Técnico', modified: 'v1' },
    is_new: () => false,
    add_custom_button: (label, handler) => buttons.set(label, handler),
    reload_doc: () => requests.push('reload')
  };
  const frappe = {
    ui: { form: { on: (_, form) => { refresh = form.refresh; } } },
    call: async request => {
      requests.push(request);
      return { message: { acciones: ['devolver', 'aprobar'], version: 'v1' } };
    },
    prompt: (_, handler) => { prompt = handler; }
  };
  vm.runInNewContext(source('hd_ticket_revision.js'), { frappe, __: word => word });
  await refresh(frm);
  assert.deepEqual([...buttons.keys()], ['Devolver para corrección', 'Aprobar y cerrar']);
  buttons.get('Devolver para corrección')();
  await prompt({ observacion: 'Verificar grabación' });
  assert.equal(requests[1].type, 'POST');
  assert.equal(requests[1].args.version, 'v1');
  assert.equal(requests[1].args.accion, 'devolver');
  assert.equal(requests[2], 'reload');
});

test('el portal consulta permisos, pide observación y vuelve a cargar el ticket', async () => {
  let dialog, note = '', version = 'v1', allowed = false, reloaded = false, closed = false;
  const errors = [];
  const writes = [];
  const context = {
    document: { getElementById: () => ({ value: note }) },
    window: { location: { reload: () => { reloaded = true; } } }
  };
  const setupForm = vm.runInNewContext(source('hd_form_script_revision.js') + '\nsetupForm;', context);
  const { actions } = setupForm({
    doc: { name: 'DEMO-001', status: 'En corrección', modified: 'v1' },
    call: async (method, args) => {
      if (method.endsWith('acciones_disponibles')) return { version, acciones: allowed ? ['corregir'] : [] };
      writes.push(args);
    },
    $dialog: config => { dialog = config; },
    toast: { error: error => errors.push(error) }
  });
  const open = actions[0].options[0].onClick;
  await open();
  assert.match(errors.pop(), /perfil/);
  allowed = true;
  version = 'v2';
  await open();
  assert.match(errors.pop(), /cambió/);
  assert.equal(dialog, undefined);
  version = 'v1';
  await open();
  const confirm = () => dialog.actions[0].onClick({ close: () => { closed = true; } });
  await confirm();
  assert.match(errors.pop(), /observación/);
  assert.equal(writes.length, 0);
  note = '  Grabación confirmada  ';
  await confirm();
  assert.equal(writes[0].observacion, 'Grabación confirmada');
  assert.equal(writes[0].version, 'v1');
  assert.equal(writes[0].accion, 'corregir');
  assert.equal(closed && reloaded, true);
});
