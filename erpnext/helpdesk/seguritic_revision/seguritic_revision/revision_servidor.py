"""Revisión administrativa de servicios en Frappe Helpdesk."""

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
