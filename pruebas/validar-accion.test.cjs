'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validarAccion } = require('../erpnext/helpdesk/validar-accion.cjs');
const actor = 'tecnico-demo@example.invalid';
const time = new Date('2026-10-06T19:00:44Z');
const ctx = (status, extra = {}) => ({ ticket: 'DEMO-001', actor, actorEnabled: true,
  activeAssignees: [actor], status, ...extra });
const ev = (action, extra = {}) => ({ eventId: 'demo-event', ticket: 'DEMO-001', action, ...extra });
const rejected = (e, c, status, code) => assert.throws(() => validarAccion(e,c,time),
  err => err.status === status && err.code === code);

test('aceptar ticket abierto con hora Bogota', () => {
  assert.deepEqual(validarAccion(ev('ACEPTAR'),ctx('Open'),time).update,
    { status:'Aceptado',custom_fecha_aceptacion:'2026-10-06 14:00:44' });
});
test('aceptar asignado', () => assert.equal(validarAccion(ev('ACEPTAR'),ctx('Asignado'),time).update.status,'Aceptado'));
test('en camino', () => assert.equal(validarAccion(ev('en camino'),ctx('Aceptado'),time).update.status,'En camino'));
test('llegada con acento y coordenadas cero', () => {
  const r = validarAccion(ev('LLEGUÉ',{lat:0,lon:0}),ctx('En camino'),time);
  assert.equal(r.update.custom_latitud_llegada,0);
  assert.equal(r.update.custom_longitud_llegada,0);
  assert.equal(r.update.status,'En sitio');
});
test('finalizar con GPS y observacion', () => {
  const r = validarAccion(ev('FINALIZAR',{lat:7.1,lon:-73.1,observaciones:' prueba '}),ctx('En sitio'),time);
  assert.equal(r.update.custom_observaciones_tecnicas,'prueba');
  assert.equal(r.update.custom_longitud_salida,-73.1);
  assert.equal(r.update.status,'Finalizado Técnico');
});
test('rechazar usuario no asignado', () => rejected(ev('ACEPTAR'),ctx('Open',{activeAssignees:[]}),403,'ACCESO_DENEGADO'));
test('rechazar usuario deshabilitado', () => rejected(ev('ACEPTAR'),ctx('Open',{actorEnabled:false}),403,'ACCESO_DENEGADO'));
test('no confiar en identidad autodeclarada', () => rejected(ev('ACEPTAR',{simulated_user:actor}),ctx('Open',{actor:'otro'}),403,'ACCESO_DENEGADO'));
test('rechazar caso distinto', () => rejected(ev('ACEPTAR',{ticket:'DEMO-002'}),ctx('Open'),403,'ACCESO_DENEGADO'));
test('rechazar salto de estado', () => rejected(ev('FINALIZAR'),ctx('Open'),409,'TRANSICION_INVALIDA'));
test('rechazar reaceptacion', () => rejected(ev('ACEPTAR'),ctx('Finalizado Técnico'),409,'TRANSICION_INVALIDA'));
test('rechazar GPS faltante', () => rejected(ev('LLEGUE'),ctx('En camino'),400,'GPS_INVALIDO'));
for (const value of [null, '', true, '7.1', NaN, Infinity, 91]) {
  test('rechazar latitud invalida ' + String(value), () => rejected(ev('LLEGUE',{lat:value,lon:0}),ctx('En camino'),400,'GPS_INVALIDO'));
}
test('rechazar longitud fuera de rango', () => rejected(ev('LLEGUE',{lat:0,lon:181}),ctx('En camino'),400,'GPS_INVALIDO'));
test('rechazar observacion vacia', () => rejected(ev('FINALIZAR',{lat:0,lon:0,observaciones:' '}),ctx('En sitio'),400,'OBSERVACIONES_REQUERIDAS'));
test('rechazar observacion extensa', () => rejected(ev('FINALIZAR',{lat:0,lon:0,observaciones:'x'.repeat(2001)}),ctx('En sitio'),400,'OBSERVACIONES_EXTENSAS'));
test('rechazar accion inexistente', () => rejected(ev('constructor'),ctx('Open'),400,'ACCION_INVALIDA'));
test('exigir identificador de evento', () => rejected(ev('ACEPTAR',{eventId:''}),ctx('Open'),400,'EVENTO_INVALIDO'));
