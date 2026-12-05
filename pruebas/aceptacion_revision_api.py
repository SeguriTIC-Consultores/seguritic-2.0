"""Prueba autenticada sobre un ticket sintético del clon aislado."""

import argparse
import json
import os
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.parse import quote, urlencode
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener


API = "/api/method/seguritic_revision.revision_servidor."
PREFIX = "SeguriTIC ensayo API - "
TECNICO_FINAL = "Finalizado Técnico"


class SinRedirecciones(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def cliente(puerto, sitio):
    def llamar(perfil, ruta, metodo="GET", parametros=None):
        headers = {"Host": sitio, "Accept": "application/json"}
        if perfil:
            headers["Authorization"] = "token " + os.environ["SEGURITIC_" + perfil]
        data = None
        if parametros is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(parametros).encode()
        request = Request(f"http://127.0.0.1:{puerto}{ruta}", data, headers, method=metodo)
        opener = build_opener(ProxyHandler({}), SinRedirecciones())
        try:
            with opener.open(request, timeout=15) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            return error.code, {}
    return llamar


def comprobar(llamar, ticket, *, solo_lectura=False):
    consulta = API + "acciones_disponibles?" + urlencode({"ticket": ticket})
    documento = "/api/resource/HD%20Ticket/" + quote(ticket, safe="")

    def correcto(resultado, mensaje):
        codigo, datos = resultado
        exigir(codigo == 200, f"{mensaje} (HTTP {codigo})")
        return datos

    def acciones(perfil):
        return correcto(llamar(perfil, consulta), "Consultar acciones")["message"]

    def revisar(perfil, accion, version, observacion=""):
        return llamar(perfil, API + "revisar", "POST", {
            "ticket": ticket, "accion": accion, "version": version, "observacion": observacion,
        })

    def denegado(resultado, mensaje):
        exigir(resultado[0] in {401, 403}, f"{mensaje} (HTTP {resultado[0]})")

    identidades = []
    for perfil in ("GESTOR", "TECNICO", "OTRO_TECNICO"):
        identidad = correcto(llamar(perfil, "/api/method/frappe.auth.get_logged_user"),
                             "Autenticar perfil " + perfil).get("message")
        exigir(isinstance(identidad, str) and identidad not in {"", "Guest", "Administrator"},
               "El perfil " + perfil + " requiere una cuenta de prueba individual")
        identidades.append(identidad)
    exigir(len(set(identidades)) == 3, "Los tres perfiles deben usar cuentas distintas")

    datos = correcto(llamar("GESTOR", documento), "Obtener ticket de prueba")["data"]
    exigir(datos["subject"].startswith(PREFIX) and datos["status"] == TECNICO_FINAL,
           "Se requiere un ticket sintético finalizado con el prefijo de prueba")
    denegado(llamar(None, consulta), "Consulta sin sesión")
    gestor = acciones("GESTOR")
    exigir(set(gestor["acciones"]) == {"devolver", "aprobar"}, "Acciones iniciales del gestor")
    tecnico = acciones("TECNICO")
    exigir(tecnico["acciones"] == [], "El técnico no debe poder revisar un servicio finalizado")
    if solo_lectura:
        print("Enlace de lectura comprobado con tres cuentas distintas. Ticket ficticio identificado.")
        return
    version = gestor["version"]
    denegado(revisar("TECNICO", "aprobar", version), "Cierre por el técnico")
    denegado(llamar("TECNICO", documento, "PUT", {"status": "Closed"}), "Cierre por edición directa")
    exigir(revisar("GESTOR", "devolver", version, " ")[0] in {400, 417, 422},
           "Debe rechazarse la devolución sin motivo")

    with ThreadPoolExecutor(max_workers=2) as pool:
        intentos = [
            pool.submit(revisar, "GESTOR", "devolver", version, "Verificar grabación de prueba")
            for _ in range(2)
        ]
        resultados = [intento.result() for intento in intentos]
    ganadores = [datos["message"] for codigo, datos in resultados if codigo == 200]
    conflictos = [codigo for codigo, _ in resultados if codigo != 200]
    exigir(len(ganadores) == 1 and conflictos[0] in {409, 417}, "Dos devoluciones con la misma versión")
    exigir(ganadores[0]["status"] == "En corrección", "Estado después de la devolución")

    version = acciones("TECNICO")["version"]
    exigir(acciones("TECNICO")["acciones"] == ["corregir"], "Acciones del técnico asignado")
    denegado(revisar("OTRO_TECNICO", "corregir", version, "Acción ajena"), "Corrección por otro técnico")
    exigir(revisar("GESTOR", "aprobar", version)[0] in {400, 417, 422}, "Cierre anticipado")
    corregido = correcto(revisar("TECNICO", "corregir", version, "Grabación de prueba verificada"),
                         "Reenviar corrección")["message"]
    exigir(corregido["status"] == TECNICO_FINAL, "Estado después del reenvío")
    cierre = correcto(revisar("GESTOR", "aprobar", corregido["version"]), "Aprobar cierre")["message"]
    exigir(cierre["status"] == "Closed", "El ticket debe quedar cerrado")
    print("Flujo autenticado y controles verificados. El ticket ficticio quedó cerrado.")


def exigir(condicion, mensaje):
    if not condicion:
        raise RuntimeError(mensaje)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--puerto", type=int, default=8080)
    parser.add_argument("--sitio", required=True, help="Nombre de sitio del clon para el encabezado Host")
    parser.add_argument("--ticket", required=True, help="Identificador de un ticket de prueba descartable")
    parser.add_argument("--solo-lectura", action="store_true", help="Comprobar identidades y ticket sin escribir")
    args = parser.parse_args()
    for role in ("GESTOR", "TECNICO", "OTRO_TECNICO"):
        if not os.environ.get("SEGURITIC_" + role):
            parser.error("Falta la credencial del perfil " + role)
    try:
        comprobar(cliente(args.puerto, args.sitio), args.ticket, solo_lectura=args.solo_lectura)
    except (RuntimeError, OSError, ValueError, KeyError) as error:
        parser.exit(1, f"Prueba detenida: {error}\n")


if __name__ == "__main__":
    main()
