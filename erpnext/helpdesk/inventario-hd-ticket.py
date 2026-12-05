"""Ejecutar en bench console del sitio aislado. Exporta solo metadatos."""

import json

import frappe


def inventory():
    meta = frappe.get_meta("HD Ticket")
    fields = [
        {"fieldname": field.fieldname, "fieldtype": field.fieldtype}
        for field in meta.fields
        if field.fieldname and field.fieldtype
    ]
    status_doctype = "HD Ticket Status"
    if frappe.db.exists("DocType", status_doctype):
        status_meta = frappe.get_meta(status_doctype)
        columns = ["name"]
        for optional in ("category", "enabled", "disabled"):
            if status_meta.has_field(optional):
                columns.append(optional)
        statuses = frappe.get_all(status_doctype, fields=columns, order_by="name")
        status_source = status_doctype
    else:
        status_field = meta.get_field("status")
        options = status_field.options if status_field and status_field.fieldtype == "Select" else ""
        statuses = [{"name": value.strip()} for value in (options or "").splitlines() if value.strip()]
        status_source = "HD Ticket.status (Select)"
    return {"doctype": meta.name, "fields": fields, "statuses": statuses, "status_source": status_source}


print(json.dumps(inventory(), ensure_ascii=False, indent=2))
