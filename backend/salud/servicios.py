import re
import json
from hashlib import sha256
from django.core import signing
from math import isfinite
from django.db import transaction
from .catalogo import FICHAS
from .models import Cambio, Corte, Planilla
from .rem import extraer, limites


def periodo_valido(periodo):
    if not isinstance(periodo, str) or not re.fullmatch(r"2026-(0[1-9]|1[0-2])", periodo):
        raise ValueError("Seleccione un mes de 2026.")
    return periodo


def bloquear(periodo):
    # Serializa las recargas y correcciones del mismo año, incluidos los acumulados.
    Corte.objects.get_or_create(periodo="2026-01")
    Corte.objects.select_for_update().get(periodo="2026-01")
    return Corte.objects.get_or_create(periodo=periodo)[0]


def calcular(corte, planillas):
    filas = {}
    mes = int(corte.periodo[-2:])
    for codigo, ficha in FICHAS.items():
        conf = corte.parametros.get(codigo, {})
        periodos = [f"2026-{i:02}" for i in range(1, mes+1)] if ficha.serie == "A" else [corte.periodo]
        adjuntos = []
        faltan = []
        for periodo in periodos:
            libro = planillas.get((periodo, ficha.serie))
            if libro is None:
                faltan.append(periodo)
                continue
            adjuntos.append(dict(periodo=periodo, archivo=libro.nombre, sha256=libro.huella,
                                 **libro.lecturas[codigo]))
        n = None if faltan else sum(a["n"] for a in adjuntos)
        if ficha.denominador:
            d = None if faltan else sum(a["d"] for a in adjuntos)
            fuente = "REM " + ficha.serie
        else:
            d = conf.get("poblacion")
            fuente = conf.get("fuente", "")
        meta = conf.get("meta", ficha.meta)
        cobertura = n / d * 100 if n is not None and d else None
        avance = cobertura / meta * 100 if cobertura is not None else None
        motivos = []
        if ficha.serie == "P" and mes not in (6, 12):
            motivos.append("Serie P con corte en junio o diciembre")
        elif faltan:
            motivos.append("Falta REM " + ficha.serie + " de " + ", ".join(faltan))
        if d is None and not ficha.denominador:
            motivos.append("Falta registrar población base")
        if d == 0:
            motivos.append("Denominador cero. Requiere revisión del corte")
        filas[codigo] = dict(n=n, d=d, fuente=fuente, meta=meta, objetivo=d*meta/100 if d is not None else None,
                             cobertura=cobertura, avance=avance, motivos=motivos, aportes=adjuntos)
    return filas


def actualizar_desde(periodo):
    planillas = {(p.corte_id, p.serie): p for p in Planilla.objects.defer("contenido")}
    for corte in Corte.objects.filter(periodo__gte=periodo):
        corte.resultados = calcular(corte, planillas)
        corte.save(update_fields=["resultados"])


def estado_previo(corte):
    archivos = list(Planilla.objects.filter(corte_id__lte=corte.periodo)
                    .order_by("corte_id", "serie").values_list("corte_id", "serie", "huella", "lecturas"))
    datos = json.dumps({"parametros": corte.parametros, "archivos": archivos}, sort_keys=True)
    return sha256(datos.encode()).hexdigest()


def previsualizar(periodo, serie, nombre, contenido, usuario):
    periodo_valido(periodo)
    corte = Corte.objects.filter(pk=periodo).first() or Corte(periodo=periodo)
    estado_inicial = estado_previo(corte)
    real, tipo, lecturas, huella = extraer(contenido, corte.parametros)
    if (real, tipo) != (periodo, serie):
        raise ValueError(f"La cabecera identifica Serie {tipo}, corte {real}. Revise la selección.")
    archivos = {(p.corte_id, p.serie): p for p in Planilla.objects.defer("contenido")}
    anterior = archivos.get((periodo, serie))
    archivos[(periodo, serie)] = Planilla(corte=corte, serie=serie, nombre=nombre,
                                           huella=huella, lecturas=lecturas)
    resultados = calcular(corte, archivos)
    filas = []
    for codigo, lectura in lecturas.items():
        ficha = FICHAS[codigo]
        resultado = resultados[codigo]
        filas.append({"codigo": codigo, "nombre": ficha.nombre, "lectura": lectura,
                      "denominador": resultado["d"], "numerador": resultado["n"],
                      "cobertura": resultado["cobertura"], "fuente": resultado["fuente"], "motivos": resultado["motivos"]})
    corte_actual = Corte.objects.filter(pk=periodo).first() or Corte(periodo=periodo)
    estado = estado_previo(corte_actual)
    if estado != estado_inicial:
        raise ValueError("Los datos del corte cambiaron durante la revisión. Intente nuevamente.")
    token = signing.dumps({"periodo": periodo, "serie": serie, "nombre": nombre, "huella": huella,
                           "estado": estado, "usuario": usuario}, salt="vista-rem", compress=True)
    return {"periodo": periodo, "serie": serie, "nombre": nombre, "establecimiento": "CESFAM Santa Rosa",
            "archivo_actual": anterior.nombre if anterior else None,
            "situacion": "identico" if anterior and anterior.huella == huella else "reemplazo" if anterior else "nuevo",
            "filas": filas, "token": token}


@transaction.atomic
def cargar(periodo, serie, nombre, contenido, usuario, token=None):
    corte = bloquear(periodo_valido(periodo))
    real, tipo, lecturas, huella = extraer(contenido, corte.parametros)
    if (real, tipo) != (periodo, serie):
        raise ValueError(f"La cabecera identifica Serie {tipo}, corte {real}. Revise la selección.")
    if token is not None:
        try:
            previo = signing.loads(token, salt="vista-rem", max_age=1800)
        except signing.BadSignature as exc:
            raise ValueError("La vista previa venció o es inválida. Revise el archivo nuevamente.") from exc
        esperado = {"periodo": periodo, "serie": serie, "nombre": nombre, "huella": huella,
                    "estado": estado_previo(corte), "usuario": usuario}
        if previo != esperado:
            raise ValueError("El archivo o los datos del corte cambiaron. Revise la vista previa nuevamente.")
    anterior = Planilla.objects.filter(corte=corte, serie=serie).values_list("huella", flat=True).first()
    if anterior == huella:
        return "La misma planilla ya está registrada."
    Planilla.objects.update_or_create(corte=corte, serie=serie, defaults=dict(
        nombre=nombre, huella=huella, contenido=contenido, lecturas=lecturas))
    actualizar_desde(periodo)
    Cambio.objects.create(usuario=usuario, periodo=periodo, accion="Carga REM",
                          detalle=dict(serie=serie, archivo=nombre, anterior=anterior, sha256=huella))
    return f"Serie {serie} procesada. Se leyeron {len(lecturas)} indicadores."


@transaction.atomic
def configurar(periodo, codigo, valores, usuario, esperados=None):
    corte = bloquear(periodo_valido(periodo))
    if codigo not in FICHAS:
        raise ValueError("Indicador desconocido.")
    ficha = FICHAS[codigo]
    anterior = corte.parametros.get(codigo, {})
    if esperados is not None and anterior != esperados:
        raise ValueError("Otra persona actualizó esta ficha. Recargue el corte antes de guardar.")
    nuevo = anterior.copy()
    for campo, valor in valores.items():
        if campo in ("numerador", "denominador"):
            if campo == "denominador" and not ficha.denominador:
                raise ValueError("Esta ficha requiere una fuente externa.")
            limites(valor)
        elif campo == "hoja":
            if not isinstance(valor, str) or not re.fullmatch(ficha.serie + r"[0-9]{1,2}[a-zA-Z]?", valor):
                raise ValueError("Indique una hoja REM de la serie correspondiente.")
        elif campo in ("meta", "poblacion"):
            if type(valor) not in (int, float) or not isfinite(valor) or not 0 <= valor <= 10**9:
                raise ValueError("Ingrese un valor numérico válido.")
            if campo == "meta" and not 0 < valor <= 100:
                raise ValueError("La meta debe ser mayor a cero y hasta 100 %.")
            if campo == "poblacion" and codigo in ("II", "IIIa", "IIIb") and valor != int(valor):
                raise ValueError("El padrón de personas debe contener un número entero.")
            if campo == "poblacion" and ficha.denominador:
                raise ValueError("El denominador se obtiene del REM.")
        elif campo == "fuente":
            if not isinstance(valor, str) or not valor.strip() or len(valor) > 300:
                raise ValueError("Indique el documento de origen de la población.")
            valor = valor.strip()
        elif campo == "programa":
            if not isinstance(valor, str) or not valor.strip() or len(valor) > 120:
                raise ValueError("Indique el nombre del programa clínico.")
            valor = valor.strip()
        else:
            raise ValueError("Parámetro desconocido.")
        nuevo[campo] = valor
    if "poblacion" in nuevo and not nuevo.get("fuente"):
        raise ValueError("Registre la fuente de la población.")
    if "fuente" in nuevo and "poblacion" not in nuevo:
        raise ValueError("Registre el valor de la población.")
    corte.parametros[codigo] = nuevo
    corte.save(update_fields=["parametros"])
    if any(nuevo.get(k) != anterior.get(k) for k in ("hoja", "numerador", "denominador")):
        archivo = Planilla.objects.filter(corte=corte, serie=ficha.serie).first()
        if archivo:
            _, _, archivo.lecturas, _ = extraer(bytes(archivo.contenido), corte.parametros)
            archivo.save(update_fields=["lecturas"])
    actualizar_desde(periodo)
    Cambio.objects.create(usuario=usuario, periodo=periodo, accion="Parametrización",
                          detalle=dict(indicador=codigo, anterior=anterior, nuevo=nuevo))
