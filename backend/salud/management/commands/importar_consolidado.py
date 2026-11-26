from pathlib import Path
from django.core.management.base import BaseCommand
from django.db import transaction
from openpyxl import load_workbook
from salud.models import Referencia

class Command(BaseCommand):
    help = "Registra las filas de referencia de la planilla institucional de junio, conservando textos y vacíos."

    @transaction.atomic
    def handle(self, *args, **options):
        archivo = Path(__file__).resolve().parents[4] / "archivitos" / "Metas e IAAPS Santa Rosa 2026.xlsx"
        libro = load_workbook(archivo, read_only=True, data_only=True)
        try:
            for nombre, inicio in (("Metas", 2), ("IAAPs", 1)):
                hoja = libro[nombre]
                for fila, valores in enumerate(hoja.iter_rows(min_row=4, values_only=True), 4):
                    codigo, titulo = valores[inicio:inicio+2]
                    if not titulo:
                        continue
                    pob, objetivo, meta, alcanzado, cobertura, avance, programa = valores[inicio+14:inicio+21]
                    Referencia.objects.update_or_create(periodo="2026-06", hoja=nombre, fila=fila, defaults={
                        "datos": dict(codigo=str(codigo), nombre=titulo, poblacion=pob, objetivo=objetivo, meta=meta,
                                      alcanzado=alcanzado, cobertura=cobertura, avance=avance, programa=programa,
                                      archivo=archivo.name)})
        finally:
            libro.close()
        self.stdout.write(f"{Referencia.objects.count()} filas de referencia disponibles.")
