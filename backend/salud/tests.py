import json
from io import BytesIO
from pathlib import Path
from django.test import TestCase, override_settings
from django.core.files.uploadedfile import SimpleUploadedFile
from openpyxl import load_workbook
from .models import Cambio, Corte, Planilla
from .servicios import cargar, configurar

RAIZ = Path(__file__).resolve().parents[2] / "archivitos"


class PruebasCorte(TestCase):
    @classmethod
    def setUpTestData(cls):
        f = RAIZ / "Serie P junio.xlsm"
        cls.contenido = f.read_bytes()
        cargar("2026-06", "P", f.name, cls.contenido, "Prueba")

    def fila(self, codigo):
        return Corte.objects.get(pk="2026-06").resultados[codigo]

    def test_pie_y_recarga(self):
        f = self.fila("IVb")
        self.assertEqual((f["n"], f["d"]), (1968, 2253))
        self.assertAlmostEqual(f["avance"], 97.05577748)
        self.assertEqual(f["aportes"][0]["celda_n"], "P4!C62:C65")
        cargar("2026-06", "P", "copia.xlsm", self.contenido, "Prueba")
        self.assertEqual(Planilla.objects.count(), 1)
        self.assertEqual(Cambio.objects.count(), 1)

    def test_poblacion_externa_y_cero(self):
        self.assertIsNone(self.fila("II")["cobertura"])
        for valor in (9204, 9300, 0):
            configurar("2026-06", "II", {"poblacion": valor, "fuente": "Padrón del corte"}, "Prueba")
            f = self.fila("II")
            self.assertEqual((f["n"], f["d"]), (5394, valor))
            self.assertEqual(f["cobertura"], 5394/valor*100 if valor else None)
        self.assertTrue(self.fila("II")["motivos"])
        with self.assertRaisesRegex(ValueError, "Otra persona"):
            configurar("2026-06", "II", {"poblacion": 9204}, "Prueba", esperados={})
        self.assertEqual(self.fila("II")["d"], 0)

    def test_corregir_mapeo_relee_archivo_y_revierte_error(self):
        configurar("2026-06", "IVb", {"numerador": "C62:C64"}, "Prueba")
        self.assertEqual(self.fila("IVb")["n"], 1908)
        with self.assertRaises(ValueError):
            configurar("2026-06", "IVb", {"numerador": "C1"}, "Prueba")
        self.assertEqual(self.fila("IVb")["n"], 1908)
        self.assertEqual(Cambio.objects.count(), 2)

    def test_carga_invalida_es_atomica(self):
        for periodo, serie, contenido in (("2026-05", "P", self.contenido),
                                          ("2026-06", "A", self.contenido),
                                          ("2026-06", "P", b"no es una planilla")):
            with self.assertRaises(ValueError):
                cargar(periodo, serie, "ejemplo.xlsm", contenido, "Prueba")
        self.assertEqual(Planilla.objects.count(), 1)
        self.assertEqual(Cambio.objects.count(), 1)

    def test_meses_acumulados_con_carga_fuera_de_orden(self):
        archivos = sorted(RAIZ.glob("*Serie A*.xlsm"))
        for indice in (5, 0, 1, 2, 3, 4):
            f = archivos[indice]
            cargar(f"2026-{indice+1:02}", "A", f.name, f.read_bytes(), "Prueba")
            if indice == 5:
                self.assertIsNone(self.fila("VI")["n"])
        for codigo, n in (("VI", 68), ("IIIa", 890), ("IIIb", 49)):
            self.assertEqual(self.fila(codigo)["n"], n)
        self.assertEqual(self.fila("VI")["d"], 96)

    @override_settings(DEMO_LOCAL=True)
    def test_permisos_sesion_y_exportacion(self):
        url = "/api/indicadores?periodo=2026-06"
        self.assertEqual(self.client.get(url).status_code, 401)
        self.client.post("/api/sesion", {"demo": "Jefe de Programa - Infantil"}, content_type="application/json")
        self.assertEqual([f["codigo"] for f in self.client.get(url).json()["filas"]], ["VI"])
        self.assertEqual(self.client.post(url, {}, content_type="application/json").status_code, 403)
        self.assertEqual(self.client.get("/api/auditoria").status_code, 403)
        self.client.post("/api/sesion", {"demo": "Directora"}, content_type="application/json")
        resp = self.client.get(url + "&formato=xlsx&programa=Programa Adulto")
        libro = load_workbook(BytesIO(resp.content), read_only=True)
        filas = list(libro.active.values)
        self.assertTrue(all(f[3] == "Programa Adulto" for f in filas[1:]))
        self.assertEqual(next(f[4:6] for f in filas if f[1] == "IVb"), (1968, 2253))
        libro.close()


    @override_settings(DEMO_LOCAL=True)
    def test_vista_previa_y_confirmacion(self):
        url = "/api/indicadores?periodo=2026-06"
        self.client.post("/api/sesion", {"demo": "Gestor de Información"}, content_type="application/json")

        def archivo():
            return SimpleUploadedFile("Serie P junio.xlsm", self.contenido)

        antes = Cambio.objects.count()
        respuesta = self.client.post(url, {"serie": "P", "archivo": archivo(), "accion": "vista_previa"})
        self.assertEqual(respuesta.status_code, 200)
        vista = respuesta.json()
        self.assertEqual(vista["situacion"], "identico")
        ivb = next(f for f in vista["filas"] if f["codigo"] == "IVb")
        self.assertEqual((ivb["numerador"], ivb["denominador"]), (1968, 2253))
        self.assertEqual(Cambio.objects.count(), antes)
        respuesta = self.client.post(url, {"serie": "P", "archivo": archivo(), "token": vista["token"]})
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(Cambio.objects.count(), antes)

        respuesta = self.client.post(url, {"serie": "P", "archivo": archivo(), "accion": "vista_previa"})
        token = respuesta.json()["token"]
        configurar("2026-06", "II", {"poblacion": 9204, "fuente": "Padrón"}, "Prueba")
        respuesta = self.client.post(url, {"serie": "P", "archivo": archivo(), "token": token})
        self.assertEqual(respuesta.status_code, 400)
        self.assertIn("cambiaron", respuesta.json()["error"])

        respuesta = self.client.post(url, {"serie": "A", "archivo": archivo(), "accion": "vista_previa"})
        self.assertEqual(respuesta.status_code, 400)
        respuesta = self.client.post(url, {"serie": "P", "archivo": archivo()})
        self.assertEqual(respuesta.status_code, 400)
        self.assertEqual(Planilla.objects.count(), 1)

    def test_demo_deshabilitada(self):
        with override_settings(DEMO_LOCAL=False):
            respuesta = self.client.post("/api/sesion", json.dumps({"demo": "Gestor de Información"}), content_type="application/json")
            self.assertEqual(respuesta.status_code, 403)
