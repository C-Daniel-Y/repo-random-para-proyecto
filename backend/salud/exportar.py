import csv
from io import BytesIO
from django.http import HttpResponse
from openpyxl import Workbook


def exportar(filas, periodo, marco, programa, formato):
    datos = [["Corte", "Indicador", "Nombre", "Programa", "Numerador", "Denominador", "Grupo",
              "Fuente del denominador", "Meta local (%)", "Meta en cantidad", "Cobertura (%)",
              "Avance (%)", "Estado del cálculo", "Fuentes REM"]]
    for f in filas:
        tipo = "IAAPS" if f["codigo"].startswith("IAAPS") else "Ley"
        if (marco and marco != tipo) or (programa and programa != f["programa"]):
            continue
        fuentes = " | ".join(f"{a['archivo']} · {a['celda_n']}" + (f" / {a['celda_d']}" if a["celda_d"] else "")
                            for a in f["aportes"])
        datos.append([periodo, f["codigo"], f["nombre"], f["programa"], f["n"], f["d"], f["grupo"],
                      f["fuente"], f["meta"], f["objetivo"], f["cobertura"], f["avance"],
                      " · ".join(f["motivos"]) or "Calculado", fuentes])
    filas_seguras = [[("'" + v if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@")) else v)
                      for v in fila] for fila in datos]
    if formato == "xlsx":
        libro = Workbook()
        hoja = libro.active
        hoja.title = "Indicadores"
        for fila in filas_seguras:
            hoja.append(fila)
        hoja.freeze_panes = "E2"
        hoja.auto_filter.ref = hoja.dimensions
        salida = BytesIO()
        libro.save(salida)
        resp = HttpResponse(salida.getvalue(), content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    else:
        resp = HttpResponse(content_type="text/csv; charset=utf-8")
        resp.write("\ufeff")
        csv.writer(resp, delimiter=";").writerows(filas_seguras)
    resp["Content-Disposition"] = f'attachment; filename="Indicadores-{periodo}.{formato}"'
    return resp
