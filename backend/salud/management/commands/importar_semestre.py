from pathlib import Path
from django.core.management.base import BaseCommand
from django.db import transaction
from openpyxl import load_workbook
from salud.models import Corte
from salud.servicios import cargar, configurar

class Command(BaseCommand):
    help = "Carga el semestre entregado y las poblaciones externas del consolidado local en una base nueva."

    @transaction.atomic
    def handle(self, *args, **options):
        if Corte.objects.exists():
            self.stdout.write("Ya existen cortes. Se conservan las cargas y correcciones.")
            return
        carpeta = Path(__file__).resolve().parents[4] / "archivitos"
        for mes, f in enumerate(sorted(carpeta.glob("*Serie A*.xlsm")), 1):
            self.stdout.write(cargar(f"2026-{mes:02}", "A", f.name, f.read_bytes(), "Importación de evaluación"))
        f = carpeta / "Serie P junio.xlsm"
        self.stdout.write(cargar("2026-06", "P", f.name, f.read_bytes(), "Importación de evaluación"))
        f = carpeta / "Metas e IAAPS Santa Rosa 2026.xlsx"
        libro = load_workbook(f, read_only=True, data_only=True)
        try:
            for codigo, hoja, celda in (("II","Metas","Q5"),("IIIa","Metas","Q6"),("IIIb","Metas","Q7"),
                                        ("IVa","Metas","Q8"),("V","Metas","Q10"),
                                        ("IAAPS 14","IAAPs","P22"),("IAAPS 15","IAAPs","P23")):
                configurar("2026-06", codigo, dict(poblacion=libro[hoja][celda].value,
                           fuente=f"{f.name} · {hoja}!{celda}"), "Importación de evaluación")
        finally:
            libro.close()
