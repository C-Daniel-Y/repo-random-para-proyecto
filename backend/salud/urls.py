from django.urls import path
from . import views

urlpatterns = [path("api/sesion", views.sesion), path("api/indicadores", views.indicadores),
               path("api/referencia", views.referencia), path("api/auditoria", views.auditoria)]
