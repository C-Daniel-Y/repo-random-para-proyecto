import json
from pathlib import Path
from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.http import require_http_methods
from .exportar import exportar
from .catalogo import FICHAS
from .models import Cambio, Corte, Planilla, Referencia
from .servicios import calcular, cargar, configurar, periodo_valido, previsualizar

GESTOR = "Gestor de Información"
SUB = "Subdirección"
JEFE = "Jefe de Programa - Infantil"
ROLES = (GESTOR, SUB, "Directora", JEFE)


def demo_disponible(req):
    return settings.DEMO_LOCAL and req.get_host().split(":")[0] in ("localhost", "127.0.0.1", "testserver")


def perfil(req):
    demo = req.session.get("perfil_demo")
    if demo and demo_disponible(req):
        return demo
    if req.user.is_authenticated:
        rol = GESTOR if req.user.is_superuser else next((r for r in ROLES if req.user.groups.filter(name=r).exists()), None)
        if rol:
            return {"id": str(req.user.pk), "rut": req.user.username, "nombre": req.user.get_full_name() or req.user.username,
                    "rol": rol, "email": req.user.email, "activo": True, "ultimoAcceso": ""}
    return None


def error(msg, status=400):
    return JsonResponse({"error": msg}, status=status)


@require_http_methods(["GET", "POST", "DELETE"])
def sesion(req):
    get_token(req)
    if req.method == "DELETE":
        logout(req)
    elif req.method == "POST":
        try:
            data = json.loads(req.body)
            if not isinstance(data, dict):
                raise ValueError()
        except ValueError:
            return error("Solicitud inválida.")
        rol = data.get("demo")
        if rol:
            if rol not in ROLES or not demo_disponible(req):
                return error("Acceso de demostración deshabilitado.", 403)
            logout(req)
            req.session["perfil_demo"] = dict(id="demo", rut="", nombre="Demo · " + rol, rol=rol,
                                              email="", activo=True, ultimoAcceso="")
        else:
            user = authenticate(req, username=data.get("rut"), password=data.get("clave"))
            if not user:
                return error("Credenciales incorrectas.", 401)
            req.session.pop("perfil_demo", None)
            login(req, user)
            if not perfil(req):
                logout(req)
                return error("La cuenta requiere un rol institucional.", 403)
    return JsonResponse({"usuario": perfil(req), "demo": demo_disponible(req)})


@require_http_methods(["GET", "POST"])
def indicadores(req):
    actor = perfil(req)
    if not actor:
        return error("Inicie sesión.", 401)
    try:
        periodo = periodo_valido(req.GET.get("periodo", "2026-06"))
        if req.method == "POST":
            if actor["rol"] not in (GESTOR, SUB):
                return error("Este perfil es de consulta.", 403)
            if req.content_type == "multipart/form-data":
                f = req.FILES.get("archivo")
                if not f or Path(f.name).suffix.lower() not in (".xlsx", ".xlsm") or not 0 < f.size <= 5*1024**2:
                    raise ValueError("Seleccione un archivo Excel de hasta 5 MB.")
                if req.POST.get("accion") == "vista_previa":
                    return JsonResponse(previsualizar(periodo, req.POST.get("serie"), f.name, f.read(), actor["nombre"]))
                token = req.POST.get("token")
                if not token:
                    raise ValueError("Revise el archivo antes de confirmar la carga.")
                msg = cargar(periodo, req.POST.get("serie"), f.name, f.read(), actor["nombre"], token)
            else:
                data = json.loads(req.body)
                if not isinstance(data, dict) or not isinstance(data.get("valores"), dict):
                    raise ValueError("Parámetros inválidos.")
                configurar(periodo, data.get("codigo"), data["valores"], actor["nombre"], data.get("anteriores"))
                msg = "Parámetros guardados y corte recalculado."
            return JsonResponse({"mensaje": msg})
        corte = Corte.objects.filter(pk=periodo).first() or Corte(periodo=periodo)
        resultados = corte.resultados or calcular(corte, {(p.corte_id, p.serie): p for p in Planilla.objects.defer("contenido")})
        filas = []
        for codigo, ficha in FICHAS.items():
            conf = corte.parametros.get(codigo, {})
            if actor["rol"] == JEFE and conf.get("programa", ficha.programa) != "Programa Infantil":
                continue
            filas.append({**ficha.datos(), **conf, **resultados[codigo],
                          "parametros": conf})
        formato = req.GET.get('formato')
        if formato in ('xlsx', 'csv'):
            return exportar(filas, periodo, req.GET.get('marco'), req.GET.get('programa'), formato)
        archivos = []
        if actor["rol"] in (GESTOR, SUB):
            archivos = list(Planilla.objects.values("corte_id", "serie", "nombre", "huella", "actualizado").order_by("-corte_id", "serie"))
        return JsonResponse({"filas": filas, "archivos": archivos})
    except (ValueError, TypeError) as exc:
        return error(str(exc))


@require_http_methods(["GET"])
def auditoria(req):
    actor = perfil(req)
    if not actor or actor["rol"] != GESTOR:
        return error("Se requiere el perfil Gestor.", 403)
    return JsonResponse({"cambios": list(Cambio.objects.order_by("-id").values())})

@require_http_methods(["GET"])
def referencia(req):
    actor = perfil(req)
    if not actor:
        return error("Inicie sesión.", 401)
    filas = list(Referencia.objects.filter(periodo=req.GET.get("periodo")).order_by("-hoja", "fila").values("hoja", "fila", "datos"))
    if actor["rol"] == JEFE:
        filas = [f for f in filas if f["datos"]["programa"] in ("PROGRAMA INFANTIL", "SDC")]
    return JsonResponse({"filas": filas})
