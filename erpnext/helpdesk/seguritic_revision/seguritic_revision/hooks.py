app_name = "seguritic_revision"
app_title = "SeguriTIC Revision"
app_publisher = "SeguriTIC Consultores"
app_description = "Revisión administrativa de servicios técnicos"
required_apps = ["helpdesk"]

doc_events = {
    "HD Ticket": {"validate": "seguritic_revision.revision_servidor.validar_guardado"},
}
doctype_js = {"HD Ticket": "public/js/hd_ticket_revision.js"}
