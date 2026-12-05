'use strict';
const { beforeEach, afterEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtempSync, rmSync, rmdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createDemoServer } = require('../erpnext/helpdesk/demo.cjs');

let server;
let origin;
beforeEach(async () => {
  server = createDemoServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
afterEach(async () => {
  server.close();
  await once(server, 'close');
});

async function call(actor, body, id = 'DEMO-001') {
  const headers = actor ? { 'X-Demo-Actor': actor } : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(origin + '/api/services' + (body === undefined ? '' : '/' + id + '/actions'), {
    headers, method: body === undefined ? 'GET' : 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
  return { status: response.status, data: await response.json() };
}

const assign = { action: 'ASIGNAR', eventId: 'assign', version: 0, assignee: 'tech-a' };
const event = (action, version, fields = {}) => ({ action, version, eventId: 'event-' + version, ...fields });

test('sirve el panel y completa la visita, revisión e historial por HTTP', async () => {
  const page = await fetch(origin);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Perfil de simulación/);
  assert.doesNotThrow(() => new (require('node:vm').Script)(html.split('<script>')[1].split('</script>')[0]));
  const steps = [
    ['admin', assign, 'Asignado'],
    ['tech-a', event('ACEPTAR', 1), 'Aceptado'],
    ['tech-a', event('EN CAMINO', 2), 'En camino'],
    ['tech-a', event('LLEGUE', 3, { lat: 0, lon: 0 }), 'En sitio'],
    ['tech-a', event('FINALIZAR', 4, { lat: 0, lon: 0, observaciones: ' Cámara verificada. ' }), 'Finalizado Técnico'],
    ['admin', event('APROBAR', 5), 'Closed']
  ];
  for (const [actor, body, status] of steps) {
    const result = await call(actor, body);
    assert.equal(result.status, 200, JSON.stringify(result));
    assert.equal(result.data.status, status);
  }
  const [ticket] = (await call('admin')).data;
  assert.equal(ticket.version, 6);
  assert.equal(ticket.custom_observaciones_tecnicas, 'Cámara verificada.');
  assert.equal(ticket.history.length, 6);
  assert.equal(ticket.history.at(-1).actor, 'admin');
});

test('aplica visibilidad por asignación y permisos de cada perfil', async () => {
  assert.equal((await call()).status, 401);
  assert.equal((await call('inventado')).status, 401);
  assert.deepEqual((await call('tech-a')).data, []);
  await call('admin', assign);
  assert.deepEqual((await call('tech-b')).data, []);
  assert.equal((await call('tech-b', event('ACEPTAR', 1))).status, 404);
  assert.equal((await call('admin', event('ACEPTAR', 1))).status, 403);
  assert.equal((await call('tech-a', event('APROBAR', 1))).status, 403);
});

test('Administración devuelve con motivo y el técnico corrige antes del cierre', async () => {
  const gps = { lat: 0, lon: 0 };
  const devolver = event('DEVOLVER', 5, { motivo: ' Falta confirmar grabación. ' });
  assert.equal((await call('admin', event('DEVOLVER', 0, { motivo: 'Anticipado' }))).status, 409);
  await call('admin', assign);
  await call('tech-a', event('ACEPTAR', 1));
  await call('tech-a', event('EN CAMINO', 2));
  await call('tech-a', event('LLEGUE', 3, gps));
  await call('tech-a', event('FINALIZAR', 4, { ...gps, observaciones: 'Cámara instalada.' }));
  assert.equal((await call('tech-a', devolver)).status, 403);
  assert.equal((await call('admin', { ...devolver, motivo: ' ' })).data.error, 'MOTIVO_INVALIDO');
  const returned = await call('admin', devolver);
  assert.equal(returned.status, 200);
  assert.equal(returned.data.status, 'En corrección');
  assert.equal(returned.data.assignee, 'tech-a');
  assert.equal(returned.data.history.at(-1).motivo, 'Falta confirmar grabación.');
  assert.deepEqual(await call('admin', devolver), returned);
  assert.equal((await call('admin', { ...devolver, motivo: 'Otro motivo' })).data.error, 'EVENTO_REUTILIZADO');
  assert.equal((await call('admin', event('APROBAR', 6))).status, 409);
  const corrected = event('FINALIZAR', 6, { ...gps, observaciones: 'Grabación confirmada.' });
  assert.equal((await call('tech-b', corrected)).status, 404);
  assert.equal((await call('tech-a', corrected)).data.status, 'Finalizado Técnico');
  const closed = await call('admin', event('APROBAR', 7));
  assert.equal(closed.data.status, 'Closed');
  assert.deepEqual(closed.data.history.filter(item => item.action === 'FINALIZAR').map(item => item.observaciones),
    ['Cámara instalada.', 'Grabación confirmada.']);
  assert.equal(closed.data.history.length, 8);
});

test('WhatsApp simulado recorre el servicio y comparte estado e historial con el panel', async () => {
  async function whatsapp(body, declaredActor = 'admin') {
    const response = await fetch(origin + '/api/demo/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Demo-Actor': declaredActor },
      body: JSON.stringify(body)
    });
    return { status: response.status, data: await response.json() };
  }

  const base = { sender: 'sim-tech-a', ticket: 'DEMO-001' };
  const accept = { ...base, ...event('ACEPTAR', 1) };
  assert.equal((await call('admin', assign)).status, 200);
  assert.equal((await whatsapp({ ...accept, sender: 'sim-admin' })).status, 403);
  assert.equal((await whatsapp({ ...accept, sender: 'sim-tech-b' }, 'tech-a')).status, 404);
  assert.equal((await whatsapp({ ...accept, ticket: undefined })).data.error, 'SERVICIO_REQUERIDO');
  assert.equal((await whatsapp({ ...accept, action: 'APROBAR' })).data.error, 'ACCION_INVALIDA');
  assert.equal((await whatsapp({ ...accept, action: 'EN CAMINO' })).data.error, 'TRANSICION_INVALIDA');
  const duplicates = await Promise.all([whatsapp(accept), whatsapp(accept)]);
  assert.deepEqual(duplicates, [
    { status: 200, data: { ticket: 'DEMO-001', estado: 'Aceptado', version: 2 } },
    { status: 200, data: { ticket: 'DEMO-001', estado: 'Aceptado', version: 2 } }
  ]);
  assert.equal((await whatsapp({ ...accept, action: 'EN CAMINO' })).data.error, 'EVENTO_REUTILIZADO');
  assert.equal((await whatsapp({ ...base, ...event('EN CAMINO', 1), eventId: 'anterior' })).data.error,
    'VERSION_DESACTUALIZADA');
  assert.equal((await whatsapp({ ...base, ...event('EN CAMINO', 2) })).data.estado, 'En camino');
  const arrival = { ...base, ...event('LLEGUE', 3, { lat: 0, lon: 0 }) };
  assert.equal((await whatsapp({ ...arrival, lat: 91 })).data.error, 'GPS_INVALIDO');
  assert.equal((await whatsapp(arrival)).data.estado, 'En sitio');
  const finish = { ...base, ...event('FINALIZAR', 4, { lat: 0, lon: 0 }) };
  assert.equal((await whatsapp(finish)).data.error, 'OBSERVACIONES_REQUERIDAS');
  assert.equal((await whatsapp({ ...finish, observaciones: 'Prueba terminada.' })).data.estado, 'Finalizado Técnico');
  assert.equal((await call('admin', event('APROBAR', 5))).data.status, 'Closed');
  assert.deepEqual(await whatsapp(accept), duplicates[0]);
  const [ticket] = (await call('admin')).data;
  assert.equal(ticket.version, 6);
  assert.equal(ticket.history.filter(entry => entry.channel === 'whatsapp-demo').length, 4);
  assert.equal(ticket.custom_observaciones_tecnicas, 'Prueba terminada.');
});

test('rechaza estados y entradas inválidos sin incrementar versión', async () => {
  assert.equal((await call('admin', event('APROBAR', 0))).data.error, 'TRANSICION_INVALIDA');
  assert.equal((await call('admin', { ...assign, assignee: 'admin' })).data.error, 'TECNICO_INVALIDO');
  assert.equal((await call('admin', '{')).data.error, 'JSON_INVALIDO');
  assert.equal((await call('admin', ' '.repeat(8193))).status, 413);
  assert.equal((await call('admin', assign, 'DEMO-999')).status, 404);
  await call('admin', assign);
  assert.equal((await call('tech-a', event('EN CAMINO', 1))).data.error, 'TRANSICION_INVALIDA');
  await call('tech-a', event('ACEPTAR', 1));
  await call('tech-a', event('EN CAMINO', 2));
  assert.equal((await call('tech-a', event('LLEGUE', 3, { lat: 91, lon: 0 }))).data.error, 'GPS_INVALIDO');
  await call('tech-a', event('LLEGUE', 3, { lat: 0, lon: 0 }));
  assert.equal((await call('tech-a', event('FINALIZAR', 4, { lat: 0, lon: 0 }))).data.error, 'OBSERVACIONES_REQUERIDAS');
  assert.equal((await call('admin')).data[0].version, 4);
});

test('deduplica reintentos simultáneos y rechaza reutilizar la clave con otro contenido', async () => {
  const results = await Promise.all([call('admin', assign), call('admin', assign)]);
  assert.equal(results[0].status, 200);
  assert.deepEqual(results[0], results[1]);
  assert.equal((await call('admin', { ...assign, assignee: 'tech-b' })).data.error, 'EVENTO_REUTILIZADO');
  await call('tech-a', event('ACEPTAR', 1));
  assert.deepEqual(await call('admin', assign), results[0]);
  assert.equal((await call('admin')).data[0].history.length, 2);
});

test('solo una operación distinta puede confirmar la misma versión', async () => {
  const results = await Promise.all([
    call('admin', assign), call('admin', { ...assign, assignee: 'tech-b', eventId: 'assign-other' })
  ]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  assert.equal(results.find(result => result.status === 409).data.error, 'VERSION_DESACTUALIZADA');
  assert.equal((await call('admin')).data[0].history.length, 1);
});

test('conserva el estado y los reintentos al reabrir la base local', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'seguritic-demo-'));
  const database = join(folder, 'demo.sqlite');
  let persistent;
  async function start() {
    persistent = createDemoServer({ database }).listen(0, '127.0.0.1');
    await once(persistent, 'listening');
    origin = 'http://127.0.0.1:' + persistent.address().port;
  }
  async function stop() {
    const closed = once(persistent, 'close');
    persistent.close();
    await closed;
  }
  try {
    await start();
    const assigned = await call('admin', assign);
    assert.equal(assigned.status, 200);
    await stop();
    await start();
    assert.deepEqual((await call('tech-a')).data, [assigned.data]);
    assert.deepEqual(await call('admin', assign), assigned);
    assert.equal((await call('tech-a', event('ACEPTAR', 1))).data.status, 'Aceptado');
  } finally {
    if (persistent?.listening) await stop();
    rmSync(database, { force: true });
    rmdirSync(folder);
  }
});

test('revierte el cambio si falla el registro del evento y permite reintentar', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'seguritic-demo-'));
  const database = join(folder, 'demo.sqlite');
  const persistent = createDemoServer({ database }).listen(0, '127.0.0.1');
  await once(persistent, 'listening');
  origin = 'http://127.0.0.1:' + persistent.address().port;
  const db = new DatabaseSync(database);
  const log = t.mock.method(console, 'error', () => {});
  try {
    db.exec(`
      CREATE TRIGGER fail_event BEFORE INSERT ON events
      BEGIN SELECT RAISE(ABORT, 'fallo de escritura simulado'); END;
    `);
    assert.deepEqual(await call('admin', assign), {
      status: 500, data: { error: 'ERROR_INTERNO' }
    });
    assert.equal(log.mock.callCount(), 1);
    const [ticket] = (await call('admin')).data;
    assert.equal(ticket.status, 'Open');
    assert.equal(ticket.version, 0);
    assert.deepEqual(ticket.history, []);

    db.exec('DROP TRIGGER fail_event');
    const retried = await call('admin', assign);
    assert.equal(retried.status, 200);
    assert.equal(retried.data.history.length, 1);
    assert.deepEqual(await call('admin', assign), retried);
  } finally {
    db.close();
    const closed = once(persistent, 'close');
    persistent.close();
    await closed;
    rmSync(database, { force: true });
    rmdirSync(folder);
  }
});
