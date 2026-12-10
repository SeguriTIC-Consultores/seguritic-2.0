"""Revisión administrativa de servicios en Frappe Helpdesk."""

import hashlib
import json
import math
import re
from html import escape

import frappe


FINALIZADO = "Finalizado Técnico"
CORRECCION = "En corrección"
CERRADO = "Closed"
_ESTADOS_EN_CAMPO = {"Asignado", "Aceptado", "En camino", "En sitio"}
_CIERRES_GENERALES = {"Closed", "Resolved"}
_REGLAS = {
    "devolver": (FINALIZADO, CORRECCION),
    "corregir": (CORRECCION, FINALIZADO),
    "aprobar": (FINALIZADO, CERRADO),
}

# Solo la función de servidor puede marcar un documento con este objeto.
_REVISION_AUTORIZADA = object()
_EVENTO_TECNICO = "SeguriTIC Evento Tecnico"
_PASOS = {
    "ACEPTAR": ("Asignado", "Aceptado", "custom_fecha_aceptacion"),
    "EN CAMINO": ("Aceptado", "En camino", "custom_fecha_en_camino"),
    "LLEGUE": ("En camino", "En sitio", "custom_fecha_llegada"),
    "FINALIZAR": ("En sitio", FINALIZADO, "custom_fecha_finalizacion_tecnica"),
}


def validar_guardado(doc, method=None):
    anterior = doc.get_doc_before_save()
    origen = anterior.status if anterior else None
    destino = doc.status
    if doc.flags.get("seguritic_revision") is _REVISION_AUTORIZADA:
        return
    if origen == destino:
        if origen in {FINALIZADO, CORRECCION} and doc.has_value_changed("custom_observaciones_tecnicas"):
            frappe.throw("Usa la acción de revisión para modificar las observaciones.", frappe.PermissionError)
        return
    if origen in {FINALIZADO, CORRECCION} or destino == CORRECCION:
        frappe.throw("Usa la acción de revisión de SeguriTIC.", frappe.PermissionError)
    if origen in _ESTADOS_EN_CAMPO and destino in _CIERRES_GENERALES:
        frappe.throw("Finaliza el servicio y envíalo a revisión antes de cerrarlo.", frappe.PermissionError)
    if destino == FINALIZADO and origen != "En sitio":
        frappe.throw("La finalización técnica requiere que el servicio esté en sitio.")


def _acciones(doc, actor, roles):
    if doc.status == FINALIZADO and (actor == "Administrator" or "Agent Manager" in roles):
        return ["devolver", "aprobar"]
    if doc.status == CORRECCION and "Agent" in roles and _asignacion(doc, actor):
        return ["corregir"]
    return []


def _asignacion(doc, actor, *, bloquear=False):
    return frappe.db.get_value("ToDo", {
        "reference_type": "HD Ticket",
        "reference_name": doc.name,
        "allocated_to": actor,
        "status": "Open",
    }, "name", for_update=bloquear)


@frappe.whitelist(methods=["GET", "POST"])
def acciones_disponibles(ticket: str):
    doc = frappe.get_doc("HD Ticket", ticket)
    doc.check_permission("read")
    actor = frappe.session.user
    return {
        "acciones": _acciones(doc, actor, set(frappe.get_roles(actor))) if doc.has_permission("write") else [],
        "version": str(doc.modified),
    }


@frappe.whitelist(methods=["POST"])
def revisar(ticket: str, accion: str, version: str, observacion: str = ""):
    """Devuelve, reenvía o aprueba un ticket usando la sesión de Frappe."""
    if accion not in _REGLAS:
        frappe.throw("Acción de revisión inválida.")
    actor = frappe.session.user
    if not actor or actor == "Guest":
        frappe.throw("Inicia sesión para revisar el servicio.", frappe.PermissionError)
    doc = frappe.get_doc("HD Ticket", ticket, for_update=True)
    doc.check_permission("write")
    roles = set(frappe.get_roles(actor))
    if accion == "corregir":
        if "Agent" not in roles or not _asignacion(doc, actor, bloquear=True):
            frappe.throw("La corrección corresponde al técnico asignado.", frappe.PermissionError)
    elif actor != "Administrator" and "Agent Manager" not in roles:
        frappe.throw("La revisión requiere el rol Agent Manager.", frappe.PermissionError)

    if str(doc.modified) != version:
        frappe.throw("El servicio cambió. Recarga antes de reintentar.", frappe.TimestampMismatchError)
    origen, destino = _REGLAS[accion]
    if doc.status != origen:
        frappe.throw("El estado actual no permite esta acción.")
    if accion in {"devolver", "corregir"}:
        observacion = observacion.strip() if isinstance(observacion, str) else ""
        if not observacion or len(observacion) > 2000:
            frappe.throw("Escribe una observación de entre 1 y 2000 caracteres.")

    if accion == "corregir":
        doc.custom_observaciones_tecnicas = observacion
    doc.status = destino
    doc.flags.seguritic_revision = _REVISION_AUTORIZADA
    try:
        doc.save()
    finally:
        doc.flags.pop("seguritic_revision", None)

    if accion in {"devolver", "corregir"}:
        detalle = escape(observacion).replace("\n", "<br>")
        anterior = doc.get_doc_before_save()
        if accion == "corregir" and anterior and anterior.custom_observaciones_tecnicas:
            previo = escape(anterior.custom_observaciones_tecnicas).replace("\n", "<br>")
            detalle = f"Observación anterior: {previo}<br>Corrección: {detalle}"
        doc.add_comment("Comment", text=detalle)
    doc.reload()
    return {"ticket": doc.name, "status": doc.status, "version": str(doc.modified)}


@frappe.whitelist(methods=["POST"])
def registrar_accion_tecnica(ticket, accion, version, evento, lat=None, lon=None, observacion=""):
    """Punto de entrada de pruebas para sesiones vinculadas al técnico."""
    if (not all(isinstance(value, str) and value for value in (ticket, accion, version, evento))
            or accion not in _PASOS or not re.fullmatch(r"[A-Za-z0-9._:-]{1,160}", evento)):
        frappe.throw("Evento técnico inválido.")

    update = {}
    if accion in {"LLEGUE", "FINALIZAR"}:
        for value, maximum in ((lat, 90), (lon, 180)):
            if type(value) not in (int, float) or not -maximum <= value <= maximum or not math.isfinite(value):
                frappe.throw("Las coordenadas del servicio son inválidas.")
        suffix = "llegada" if accion == "LLEGUE" else "salida"
        update[f"custom_latitud_{suffix}"] = lat
        update[f"custom_longitud_{suffix}"] = lon
    if accion == "FINALIZAR":
        observacion = observacion.strip() if isinstance(observacion, str) else ""
        if not observacion or len(observacion) > 2000:
            frappe.throw("Escribe una observación técnica de entre 1 y 2000 caracteres.")
        update["custom_observaciones_tecnicas"] = observacion

    actor = frappe.session.user
    if not actor or actor == "Guest" or "Agent" not in frappe.get_roles(actor):
        frappe.throw("La acción requiere una sesión de agente.", frappe.PermissionError)
    doc = frappe.get_doc("HD Ticket", ticket, for_update=True)
    doc.check_permission("write")
    if not _asignacion(doc, actor, bloquear=True):
        frappe.throw("La acción corresponde al técnico asignado.", frappe.PermissionError)

    event_key = hashlib.sha256(evento.encode()).hexdigest()
    payload = json.dumps([ticket, actor, accion, version, update], sort_keys=True, ensure_ascii=False)
    fingerprint = hashlib.sha256(payload.encode()).hexdigest()
    previous = frappe.db.get_value(_EVENTO_TECNICO, event_key,
                                   ["huella", "respuesta"], as_dict=True, for_update=True)
    if previous:
        if previous.huella != fingerprint:
            frappe.throw("El identificador ya se utilizó para otro evento.", frappe.ValidationError)
        return json.loads(previous.respuesta)
    if str(doc.modified) != version:
        frappe.throw("El servicio cambió. Recarga antes de reintentar.", frappe.TimestampMismatchError)
    origen, destino, fecha = _PASOS[accion]
    if doc.status != origen:
        frappe.throw("El estado actual no permite esta acción.")
    doc.update(update)
    doc.set(fecha, frappe.utils.now_datetime())
    doc.status = destino
    doc.save()
    doc.add_comment("Comment", text=f"Acción técnica desde n8n: {escape(accion)}")
    doc.reload()
    result = {"ticket": doc.name, "status": doc.status, "version": str(doc.modified)}
    frappe.get_doc({
        "doctype": _EVENTO_TECNICO,
        "huella": fingerprint,
        "respuesta": json.dumps(result, ensure_ascii=False),
    }).insert(set_name=event_key, ignore_permissions=True)
    return result
