import runpy
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch


MODULE = (
    Path(__file__).resolve().parents[1] / "erpnext" / "helpdesk"
    / "seguritic_revision" / "seguritic_revision" / "revision_servidor.py"
)


class Invalid(Exception):
    pass


class Stale(Exception):
    pass


class Flags(dict):
    __setattr__ = dict.__setitem__


class Ticket:
    def __init__(self, app):
        self.app = app
        self.name = "DEMO-001"
        self.status = app["FINALIZADO"]
        self.modified = "1"
        self.custom_observaciones_tecnicas = "Instalación inicial"
        self.comments = []
        self.flags = Flags()
        self.can_write = True
        self.snapshot()

    def update(self, values):
        self.__dict__.update(values)

    def set(self, field, value):
        setattr(self, field, value)

    def snapshot(self):
        self.previous = SimpleNamespace(
            status=self.status,
            custom_observaciones_tecnicas=self.custom_observaciones_tecnicas,
        )

    def check_permission(self, permission):
        if not self.has_permission(permission):
            raise PermissionError

    def has_permission(self, permission):
        return permission == "read" or self.can_write

    def get_doc_before_save(self):
        return self.previous

    def has_value_changed(self, field):
        return getattr(self, field) != getattr(self.previous, field)

    def save(self):
        self.app["validar_guardado"](self)
        self.modified = str(int(self.modified) + 1)

    def reload(self):
        pass

    def add_comment(self, kind, text):
        assert kind == "Comment"
        self.comments.append(text)


class RevisionTest(unittest.TestCase):
    def setUp(self):
        self.session = SimpleNamespace(user="gestor")
        self.roles = {"gestor": ["Agent Manager"], "tecnico": ["Agent"], "otro": ["Agent"]}
        self.assignee = "tecnico"
        self.lock_checks = []
        self.events = {}
        frappe = SimpleNamespace(
            whitelist=lambda **options: lambda fn: fn,
            throw=self.throw,
            PermissionError=PermissionError,
            TimestampMismatchError=Stale,
            ValidationError=Invalid,
            session=self.session,
            get_roles=lambda actor: self.roles.get(actor, []),
            get_doc=self.get_doc,
            db=SimpleNamespace(get_value=self.get_assignment),
            utils=SimpleNamespace(now_datetime=lambda: "ahora"),
        )
        with patch.dict(sys.modules, {"frappe": frappe}):
            self.app = runpy.run_path(str(MODULE))
        self.ticket = Ticket(self.app)

    @staticmethod
    def throw(message, error=Invalid):
        raise error(message)

    def get_doc(self, doctype, ticket=None, *, for_update=False):
        if isinstance(doctype, dict):
            self.assertEqual(doctype["doctype"], "SeguriTIC Evento Tecnico")
            def insert(*, set_name, ignore_permissions):
                self.assertTrue(ignore_permissions)
                self.assertNotIn(set_name, self.events)
                self.events[set_name] = SimpleNamespace(**doctype)
            return SimpleNamespace(insert=insert)
        self.assertEqual((doctype, ticket), ("HD Ticket", "DEMO-001"))
        self.lock_checks.append(for_update)
        self.ticket.snapshot()
        return self.ticket

    def get_assignment(self, doctype, filters, field, *, for_update, as_dict=False):
        if doctype == "SeguriTIC Evento Tecnico":
            self.assertTrue(for_update and as_dict)
            return self.events.get(filters)
        self.assertEqual((doctype, field), ("ToDo", "name"))
        self.assertEqual(filters["reference_name"], self.ticket.name)
        self.assertEqual(filters["status"], "Open")
        self.lock_checks.append(for_update)
        return "ToDo-DEMO" if filters["allocated_to"] == self.assignee else None

    def act(self, action, version="1", note=""):
        return self.app["revisar"](self.ticket.name, action, version, note)

    def available(self):
        return self.app["acciones_disponibles"](self.ticket.name)["acciones"]

    def test_review_round_trip_and_history(self):
        self.assertEqual(self.available(), ["devolver", "aprobar"])
        self.assertEqual(self.act("devolver", note="<verificar>")["status"], self.app["CORRECCION"])
        self.session.user = "tecnico"
        self.assertEqual(self.available(), ["corregir"])
        self.assertEqual(self.act("corregir", "2", "Revisado")["status"], self.app["FINALIZADO"])
        self.assertTrue(all(self.lock_checks[-2:]))
        self.session.user = "gestor"
        self.assertEqual(self.act("aprobar", "3")["status"], "Closed")
        self.assertEqual(self.ticket.comments, ["&lt;verificar&gt;", "Observación anterior: Instalación inicial<br>Corrección: Revisado"])
        self.assertNotIn("seguritic_revision", self.ticket.flags)

    def test_authorization_is_checked_even_if_called_directly(self):
        self.session.user = "tecnico"
        self.assertEqual(self.available(), [])
        with self.assertRaises(PermissionError):
            self.act("aprobar")
        self.session.user = "gestor"
        self.ticket.can_write = False
        self.assertEqual(self.available(), [])
        with self.assertRaises(PermissionError):
            self.act("devolver", note="Corregir")
        self.ticket.can_write = True
        self.act("devolver", note="Corregir")
        self.session.user = "otro"
        self.assertEqual(self.available(), [])
        with self.assertRaises(PermissionError):
            self.act("corregir", "2", "Observación")

    def test_missing_note_premature_approval_and_stale_version(self):
        with self.assertRaises(Invalid):
            self.act("devolver", note=" ")
        self.act("devolver", note="Corregir")
        with self.assertRaises(Stale):
            self.act("devolver", "1", "Repetido")
        with self.assertRaises(Invalid):
            self.act("aprobar", "2")
        self.assertEqual(self.ticket.comments, ["Corregir"])

    def test_direct_document_save_cannot_bypass_review(self):
        self.ticket.status = "Closed"
        with self.assertRaises(PermissionError):
            self.ticket.save()
        self.ticket.status = self.app["FINALIZADO"]
        self.ticket.custom_observaciones_tecnicas = "Sobrescrita"
        with self.assertRaises(PermissionError):
            self.ticket.save()
        self.ticket.previous.status = "En sitio"
        self.ticket.save()

    def test_active_service_cannot_jump_to_a_general_closure(self):
        for state in ("Asignado", "Aceptado", "En camino", "En sitio"):
            self.ticket.previous.status = state
            for end in ("Closed", "Resolved"):
                with self.subTest(state=state, end=end), self.assertRaises(PermissionError):
                    self.ticket.status = end
                    self.ticket.save()
        self.ticket.previous.status = "Open"
        self.ticket.status = "Resolved"
        self.ticket.save()

    def test_technical_action_authentication_replay_and_finalization(self):
        action = self.app["registrar_accion_tecnica"]
        self.ticket.status = "Asignado"
        self.session.user = "otro"
        with self.assertRaises(PermissionError):
            action(self.ticket.name, "ACEPTAR", "1", "evento-1")
        self.session.user = "tecnico"
        first = action(self.ticket.name, "ACEPTAR", "1", "evento-1")
        self.assertEqual(first["status"], "Aceptado")
        self.assertEqual(action(self.ticket.name, "ACEPTAR", "1", "evento-1"), first)
        with self.assertRaises(Invalid):
            action(self.ticket.name, "EN CAMINO", "2", "evento-1")
        with self.assertRaises(Stale):
            action(self.ticket.name, "EN CAMINO", "1", "evento-2")
        action(self.ticket.name, "EN CAMINO", "2", "evento-2")
        with self.assertRaises(Invalid):
            action(self.ticket.name, "LLEGUE", "3", "evento-3", True, 0)
        action(self.ticket.name, "LLEGUE", "3", "evento-3", 0, 0)
        with self.assertRaises(Invalid):
            action(self.ticket.name, "FINALIZAR", "4", "evento-4", 0, 0)
        final = action(self.ticket.name, "FINALIZAR", "4", "evento-4", 0, 0, "Trabajo realizado")
        self.assertEqual(final["status"], self.app["FINALIZADO"])
        self.assertEqual(self.ticket.custom_observaciones_tecnicas, "Trabajo realizado")
        self.assertEqual(len(self.events), 4)
        self.assertEqual(len(self.ticket.comments), 4)


if __name__ == "__main__":
    unittest.main()
