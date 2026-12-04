'use strict';

const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { validarAccion, ValidationError } = require('./validar-accion.cjs');

const identities = new Map([
  ['admin', { id: 'admin', role: 'admin' }],
  ['tech-a', { id: 'tech-a', role: 'technician' }],
  ['tech-b', { id: 'tech-b', role: 'technician' }]
]);
const technicalActions = ['ACEPTAR', 'EN CAMINO', 'LLEGUE', 'FINALIZAR'];
const fail = (status, code) => { throw new ValidationError(status, code); };

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= 8192) chunks.push(chunk);
  }
  if (size > 8192) fail(413, 'CUERPO_EXTENSO');
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    fail(400, 'JSON_INVALIDO');
  }
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function createDemoServer() {
  const page = readFileSync(require.resolve('./demo.html'));
  const tickets = new Map([['DEMO-001', {
    id: 'DEMO-001', subject: 'Revisión de cámara IP', status: 'Open',
    assignee: null, version: 0, history: []
  }]]);
  const events = new Map();
  const canRead = (actor, ticket) => actor.role === 'admin' || ticket.assignee === actor.id;

  // Synchronous read, validation and commit in one process. No await inside this section.
  function transition(id, actor, body) {
    if (!body || !/^[a-zA-Z0-9-]{1,80}$/.test(body.eventId ?? '') ||
        typeof body.eventId !== 'string' || !Number.isSafeInteger(body.version)) {
      fail(400, 'EVENTO_INVALIDO');
    }
    const ticket = tickets.get(id);
    if (!ticket || !canRead(actor, ticket)) fail(404, 'SERVICIO_NO_ENCONTRADO');
    const { action, eventId, version, assignee, lat, lon, observaciones } = body;
    const key = JSON.stringify([actor.id, eventId]);
    const fingerprint = JSON.stringify([id, action, version, assignee, lat, lon, observaciones]);
    const previous = events.get(key);
    if (previous) {
      if (previous.fingerprint !== fingerprint) fail(409, 'EVENTO_REUTILIZADO');
      return previous.result;
    }
    if (ticket.version !== version) fail(409, 'VERSION_DESACTUALIZADA');
    const now = new Date();
    let update;
    if (action === 'ASIGNAR' || action === 'APROBAR') {
      if (actor.role !== 'admin') fail(403, 'ACCESO_DENEGADO');
      if (action === 'ASIGNAR') {
        if (ticket.status !== 'Open') fail(409, 'TRANSICION_INVALIDA');
        if (identities.get(assignee)?.role !== 'technician') fail(400, 'TECNICO_INVALIDO');
        update = { status: 'Asignado', assignee };
      } else {
        if (ticket.status !== 'Finalizado Técnico') fail(409, 'TRANSICION_INVALIDA');
        update = { status: 'Closed' };
      }
    } else {
      if (!technicalActions.includes(action)) fail(400, 'ACCION_INVALIDA');
      if (actor.role !== 'technician') fail(403, 'ACCESO_DENEGADO');
      ({ update } = validarAccion({ ticket: id, action, eventId, lat, lon, observaciones }, {
        ticket: id, status: ticket.status, actor: actor.id, actorEnabled: true,
        activeAssignees: [ticket.assignee]
      }, now));
    }
    const result = {
      ...ticket, ...update, version: ticket.version + 1,
      history: [...ticket.history, { action, actor: actor.id, at: now.toISOString(), status: update.status }]
    };
    tickets.set(id, result);
    events.set(key, { fingerprint, result });
    return result;
  }

  return createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(page);
      }
      const actor = identities.get(req.headers['x-demo-actor']);
      if (!actor) fail(401, 'IDENTIDAD_DEMO_REQUERIDA');
      if (req.method === 'GET' && req.url === '/api/services') {
        return send(res, 200, [...tickets.values()].filter(ticket => canRead(actor, ticket)));
      }
      const match = /^\/api\/services\/([A-Z0-9-]+)\/actions$/.exec(req.url);
      if (req.method === 'POST' && match) {
        if (req.headers['content-type'] !== 'application/json') fail(415, 'FORMATO_INVALIDO');
        return send(res, 200, transition(match[1], actor, await readBody(req)));
      }
      fail(404, 'RUTA_NO_ENCONTRADA');
    } catch (error) {
      if (!(error instanceof ValidationError)) console.error(error);
      send(res, error instanceof ValidationError ? error.status : 500, {
        error: error instanceof ValidationError ? error.code : 'ERROR_INTERNO'
      });
    }
  });
}

if (require.main === module) {
  createDemoServer().listen(8787, '127.0.0.1', () => console.log('http://127.0.0.1:8787'));
}
module.exports = { createDemoServer };
