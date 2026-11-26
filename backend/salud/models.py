from django.db import models


class Corte(models.Model):
    periodo = models.CharField(primary_key=True, max_length=7)
    parametros = models.JSONField(default=dict)
    resultados = models.JSONField(default=dict)


class Planilla(models.Model):
    corte = models.ForeignKey(Corte, on_delete=models.PROTECT)
    serie = models.CharField(max_length=1)
    nombre = models.CharField(max_length=200)
    huella = models.CharField(max_length=64)
    contenido = models.BinaryField()
    lecturas = models.JSONField(default=dict)
    actualizado = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["corte", "serie"], name="rem_unico_por_corte")]


class Cambio(models.Model):
    fecha = models.DateTimeField(auto_now_add=True)
    usuario = models.CharField(max_length=160)
    periodo = models.CharField(max_length=7)
    accion = models.CharField(max_length=32)
    detalle = models.JSONField()

class Referencia(models.Model):
    periodo = models.CharField(max_length=7)
    hoja = models.CharField(max_length=20)
    fila = models.PositiveIntegerField()
    datos = models.JSONField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["periodo", "hoja", "fila"], name="referencia_unica")]
