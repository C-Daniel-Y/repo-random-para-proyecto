from hashlib import sha256
from io import BytesIO
from math import isfinite
import re
from zipfile import ZipFile, BadZipFile

from openpyxl import load_workbook
from openpyxl.utils.cell import range_boundaries
from .catalogo import FICHAS

MESES = "ENERO FEBRERO MARZO ABRIL MAYO JUNIO JULIO AGOSTO SEPTIEMBRE OCTUBRE NOVIEMBRE DICIEMBRE".split()


def limites(rango):
    if not isinstance(rango, str) or not re.fullmatch(r"[A-Z]{1,3}[1-9]\d{0,3}(:[A-Z]{1,3}[1-9]\d{0,3})?", rango):
        raise ValueError("Indique una celda o un rango, por ejemplo C62:C65.")
    x, y, xx, yy = range_boundaries(rango)
    if xx < x or yy < y or xx > 600 or (xx-x+1)*(yy-y+1) > 500:
        raise ValueError("El rango debe ser contiguo y contener hasta 500 celdas.")
    return x, y, xx, yy


def suma(hoja, rango):
    x, y, xx, yy = limites(rango)
    total = 0
    for fila in hoja.iter_rows(min_col=x, max_col=xx, min_row=y, max_row=yy):
        for celda in fila:
            valor = celda.value
            if type(valor) not in (int, float) or not isfinite(valor) or valor < 0:
                raise ValueError(f"{hoja.title}!{rango}: hay una celda vacía, con error o sin valor numérico válido.")
            total += valor
    return total


def extraer(contenido, parametros):
    try:
        with ZipFile(BytesIO(contenido)) as z:
            if sum(i.file_size for i in z.infolist()) > 100 * 1024**2:
                raise ValueError("La planilla descomprimida supera el límite.")
        libro = load_workbook(BytesIO(contenido), read_only=True, data_only=True, keep_links=False)
    except (BadZipFile, KeyError, OSError, SyntaxError) as exc:
        raise ValueError("El archivo no es una planilla Excel legible.") from exc
    try:
        if "NOMBRE" not in libro:
            raise ValueError("Falta la hoja NOMBRE del REM.")
        cab = libro["NOMBRE"]
        nombre = str(cab["B3"].value).upper()
        if "SANTA ROSA" not in nombre or str(cab["B2"].value).strip().upper() != "TEMUCO":
            raise ValueError("La cabecera debe identificar al CESFAM Santa Rosa de Temuco.")
        serie = str(cab["B17"].value).strip().upper()
        if serie not in ("SERIE A", "SERIE P"):
            raise ValueError("Serie desconocida en NOMBRE!B17.")
        serie = serie[-1]
        mes = str(cab["B6"].value).strip().upper()
        if mes not in MESES or cab["B7"].value != 2026:
            raise ValueError("Se requiere una planilla 2026 con mes válido.")
        periodo = f"2026-{MESES.index(mes)+1:02}"
        if serie == "P" and mes not in ("JUNIO", "DICIEMBRE"):
            raise ValueError("El REM P requiere un corte en junio o diciembre.")
        if "1.2" not in str(cab["A9"].value):
            raise ValueError("La versión de esta planilla requiere validar su mapeo.")
        lecturas = {}
        for codigo, ficha in FICHAS.items():
            if ficha.serie != serie:
                continue
            conf = parametros.get(codigo, {})
            hoja = conf.get("hoja", ficha.hoja)
            if hoja not in libro:
                raise ValueError(f"Falta la hoja {hoja} para {codigo}.")
            num = conf.get("numerador", ficha.numerador)
            den = conf.get("denominador", ficha.denominador)
            lecturas[codigo] = dict(n=suma(libro[hoja], num), celda_n=f"{hoja}!{num}",
                                     d=suma(libro[hoja], den) if den else None,
                                     celda_d=f"{hoja}!{den}" if den else None)
        return periodo, serie, lecturas, sha256(contenido).hexdigest()
    finally:
        libro.close()
