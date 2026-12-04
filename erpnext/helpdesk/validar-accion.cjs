'use strict';

// Regla pura para pruebas. NO es un endpoint autenticado ni una transacción.
// El contexto debe proceder del servidor tras autenticar al actor y consultar
// las asignaciones ACTIVAS. Nunca debe construirse a partir de datos del cliente.
const rules = Object.freeze({
  ACEPTAR: { from: ['Open', 'Asignado'], to: 'Aceptado', field: 'custom_fecha_aceptacion' },
  'EN CAMINO': { from: ['Aceptado'], to: 'En camino', field: 'custom_fecha_en_camino' },
  LLEGUE: { from: ['En camino'], to: 'En sitio', field: 'custom_fecha_llegada', gps: 'llegada' },
  FINALIZAR: { from: ['En sitio', 'En corrección'], to: 'Finalizado Técnico', field: 'custom_fecha_finalizacion_tecnica', gps: 'salida' }
});

class ValidationError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}
const fail = (status, code) => { throw new ValidationError(status, code); };
const nonempty = v => typeof v === 'string' && v.trim().length > 0;
const normal = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
const coord = (v, max) => typeof v === 'number' && Number.isFinite(v) && v >= -max && v <= max;

function bogotaTime(date) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) fail(500, 'RELOJ_INVALIDO');
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(date);
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute + ':' + p.second;
}

function validarAccion(event, context, now = new Date()) {
  if (!event || !nonempty(event.ticket) || !nonempty(event.action) || !nonempty(event.eventId)) {
    fail(400, 'EVENTO_INVALIDO');
  }
  if (!context || !nonempty(context.actor) || context.actorEnabled !== true ||
      !Array.isArray(context.activeAssignees) ||
      !context.activeAssignees.includes(context.actor)) {
    fail(403, 'ACCESO_DENEGADO');
  }
  if (context.ticket !== event.ticket) fail(403, 'ACCESO_DENEGADO');
  const action = normal(event.action);
  if (!Object.hasOwn(rules, action)) fail(400, 'ACCION_INVALIDA');
  const rule = rules[action];
  if (!rule.from.includes(context.status)) fail(409, 'TRANSICION_INVALIDA');
  const update = { status: rule.to, [rule.field]: bogotaTime(now) };
  if (rule.gps) {
    if (!coord(event.lat, 90) || !coord(event.lon, 180)) fail(400, 'GPS_INVALIDO');
    update['custom_latitud_' + rule.gps] = event.lat;
    update['custom_longitud_' + rule.gps] = event.lon;
  }
  if (action === 'FINALIZAR') {
    if (!nonempty(event.observaciones)) fail(400, 'OBSERVACIONES_REQUERIDAS');
    // Limite propuesto; revisar con operaciones antes de despliegue.
    if (event.observaciones.trim().length > 2000) fail(400, 'OBSERVACIONES_EXTENSAS');
    update.custom_observaciones_tecnicas = event.observaciones.trim();
  }
  return { ticket: context.ticket, actor: context.actor, eventId: event.eventId,
    action, previousStatus: context.status, update };
}
module.exports = { validarAccion, ValidationError };
