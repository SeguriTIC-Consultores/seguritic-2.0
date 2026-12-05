'use strict';

const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { validarAccion, ValidationError } = require('./validar-accion.cjs');

const identities = new Map([
  ['admin', { id: 'admin', role: 'admin' }],
  ['tech-a', { id: 'tech-a', role: 'technician' }],
  ['tech-b', { id: 'tech-b', role: 'technician' }]
]);
const technicalActions = ['ACEPTAR', 'EN CAMINO', 'LLEGUE', 'FINALIZAR'];
const simulatedSenders = new Map([
  ['sim-tech-a', 'tech-a'],
  ['sim-tech-b', 'tech-b']
]);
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

function createDemoServer({ database = ':memory:' } = {}) {
  const page = readFileSync(require.resolve('./demo.html'));
  const db = new DatabaseSync(database);
  db.exec(`
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS services (id TEXT PRIMARY KEY, snapshot TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events (key TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, result TEXT NOT NULL);
  `);
  const seed = {
    id: 'DEMO-001', subject: 'Revisión de cámara IP', status: 'Open',
    assignee: null, version: 0, history: []
  };
  db.prepare('INSERT OR IGNORE INTO services VALUES (?, ?)').run(seed.id, JSON.stringify(seed));
  const findTicket = db.prepare('SELECT snapshot FROM services WHERE id = ?');
  const listTickets = db.prepare('SELECT snapshot FROM services ORDER BY id');
  const findEvent = db.prepare('SELECT fingerprint, result FROM events WHERE key = ?');
  const saveTicket = db.prepare('UPDATE services SET snapshot = ? WHERE id = ?');
  const saveEvent = db.prepare('INSERT INTO events VALUES (?, ?, ?)');
  const canRead = (actor, ticket) => actor.role === 'admin' || ticket.assignee === actor.id;

  function applyTransition(id, actor, body, channel) {
    if (!body || typeof body.eventId !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(body.eventId) ||
        !Number.isSafeInteger(body.version) || body.version < 0) {
      fail(400, 'EVENTO_INVALIDO');
    }
    const row = findTicket.get(id);
    const ticket = row && JSON.parse(row.snapshot);
    if (!ticket || !canRead(actor, ticket)) fail(404, 'SERVICIO_NO_ENCONTRADO');
    const { action, eventId, version, assignee, lat, lon, observaciones, motivo } = body;
    const key = JSON.stringify(channel ? [channel, eventId] : [actor.id, eventId]);
    const fields = [id, action, version, assignee, lat, lon, observaciones];
    if (channel) fields.push(actor.id);
    if (action === 'DEVOLVER') fields.push(motivo);
    const fingerprint = JSON.stringify(fields);
    const previous = findEvent.get(key);
    if (previous) {
      if (previous.fingerprint !== fingerprint) fail(409, 'EVENTO_REUTILIZADO');
      return JSON.parse(previous.result);
    }
    if (ticket.version !== version) fail(409, 'VERSION_DESACTUALIZADA');
    const now = new Date();
    let update;
    if (action === 'ASIGNAR' || action === 'APROBAR' || action === 'DEVOLVER') {
      if (actor.role !== 'admin') fail(403, 'ACCESO_DENEGADO');
      if (action === 'ASIGNAR') {
        if (ticket.status !== 'Open') fail(409, 'TRANSICION_INVALIDA');
        if (identities.get(assignee)?.role !== 'technician') fail(400, 'TECNICO_INVALIDO');
        update = { status: 'Asignado', assignee };
      } else {
        if (ticket.status !== 'Finalizado Técnico') fail(409, 'TRANSICION_INVALIDA');
        if (action === 'DEVOLVER') {
          if (typeof motivo !== 'string' || !motivo.trim() || motivo.trim().length > 2000) {
            fail(400, 'MOTIVO_INVALIDO');
          }
          update = { status: 'En corrección' };
        } else {
          update = { status: 'Closed' };
        }
      }
    } else {
      if (!technicalActions.includes(action)) fail(400, 'ACCION_INVALIDA');
      if (actor.role !== 'technician') fail(403, 'ACCESO_DENEGADO');
      ({ update } = validarAccion({ ticket: id, action, eventId, lat, lon, observaciones }, {
        ticket: id, status: ticket.status, actor: actor.id, actorEnabled: true,
        activeAssignees: [ticket.assignee]
      }, now));
    }
    const entry = { action, actor: actor.id, at: now.toISOString(), status: update.status };
    if (channel) entry.channel = channel;
    if (action === 'DEVOLVER') {
      entry.motivo = motivo.trim();
      entry.observaciones = ticket.custom_observaciones_tecnicas;
    }
    if (action === 'FINALIZAR') entry.observaciones = update.custom_observaciones_tecnicas;
    const result = {
      ...ticket, ...update, version: ticket.version + 1,
      history: [...ticket.history, entry]
    };
    const snapshot = JSON.stringify(result);
    saveTicket.run(snapshot, id);
    saveEvent.run(key, fingerprint, snapshot);
    return result;
  }

  function transition(id, actor, body, channel) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = applyTransition(id, actor, body, channel);
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  const server = createServer(async (req, res) => {
    try {
      if (req.method === 'GET' && req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(page);
      }
      if (req.method === 'POST' && req.url === '/api/demo/whatsapp') {
        if (req.headers['content-type'] !== 'application/json') fail(415, 'FORMATO_INVALIDO');
        const message = await readBody(req);
        const actor = identities.get(simulatedSenders.get(message?.sender));
        if (!actor) fail(403, 'REMITENTE_DEMO_DESCONOCIDO');
        const { ticket, eventId, version, action, lat, lon, observaciones } = message;
        if (typeof ticket !== 'string' || !/^[A-Z0-9-]{1,40}$/.test(ticket)) fail(400, 'SERVICIO_REQUERIDO');
        if (!technicalActions.includes(action)) fail(400, 'ACCION_INVALIDA');
        const result = transition(ticket, actor, { eventId, version, action, lat, lon, observaciones }, 'whatsapp-demo');
        return send(res, 200, { ticket, estado: result.status, version: result.version });
      }
      const actor = identities.get(req.headers['x-demo-actor']);
      if (!actor) fail(401, 'IDENTIDAD_DEMO_REQUERIDA');
      if (req.method === 'GET' && req.url === '/api/services') {
        const tickets = listTickets.all().map(row => JSON.parse(row.snapshot));
        return send(res, 200, tickets.filter(ticket => canRead(actor, ticket)));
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
  server.once('close', () => db.close());
  return server;
}

if (require.main === module) {
  const database = process.env.SEGURITIC_DEMO_DB || join(__dirname, 'demo.sqlite');
  const port = Number(process.env.SEGURITIC_DEMO_PORT || 8787);
  createDemoServer({ database }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}
module.exports = { createDemoServer };
