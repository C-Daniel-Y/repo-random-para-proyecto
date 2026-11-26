# Intranet de metas del CESFAM Santa Rosa

## Inicio en Windows

Desde la carpeta que contiene `backend`, `frontend` y `archivitos`, con Python 3.10 o posterior, Node.js compatible con Vite 8 y npm instalados, ejecute:

```powershell
.\iniciar-evaluacion.ps1
```

Abra http://127.0.0.1:5176 y seleccione el perfil **Gestor de Información**. La primera ejecución instala las dependencias, aplica las migraciones y carga las planillas entregadas. Las cargas existentes se conservan al reiniciar. Para comenzar con una base nueva y vacía, indique `-SinDatosIniciales` en su primera ejecución. Ctrl+C detiene la interfaz. El script abre la API de evaluación en el puerto 8018.

## Demostración

1. En **Carga REM**, seleccione junio de 2026 y Serie P. Cargue `archivitos/Serie P junio.xlsm`. Una carga idéntica conserva los valores. Un archivo diferente del mismo período y serie sustituye su versión anterior.
2. En **Reportes**, despliegue **IVb**. El numerador es 1.968 y el denominador es 2.253. La cobertura es 87,35 % y el avance respecto del compromiso del 90 % es 97,06 %. Verifique los valores de la hoja P4 del archivo vinculado.
3. En **Parametrización**, elija **II**. El campo **Población del período** contiene 9.204, tomados del consolidado local, hoja Metas, celda Q5. La población corresponde al grupo elegible inscrito y validado. La fuente externa disponible para la evaluación es esa planilla. El Gestor o la Subdirección pueden ingresar la base de otro corte con su respaldo.
4. En una copia de prueba, cambie 9.204 a 9.300, indique la fuente y guarde. En **Reportes**, 5.394 ÷ 9.300 da 58,00 %. Recargue la página y revise la bitácora. Para una demostración en la base inicial, restituya al cerrar la prueba los 9.204 y su fuente original.
5. Consulte **VI** para ver la suma mensual tanto del numerador como del denominador. Cuando falta un mes necesario, aparece su período en el reporte. Compare períodos en la misma pantalla o descargue CSV y XLSX.
6. En **Reportes → Consultar consolidado del CESFAM** se muestran las 34 filas originales como referencia. En las vistas del prototipo EVA2, los gráficos históricos y los datos de usuarios son ilustrativos.

## Modelo y fuentes

Django gestiona las tablas mediante las migraciones de `backend/salud/migrations`. El esquema SQL anterior pertenece al prototipo EVA2. El modelo vigente está en `backend/salud/models.py`.

| Entidad | Contenido |
|---|---|
| Corte | Período único, población externa y fuente por indicador, meta local, mapeo de ambos operandos y resultados calculados |
| Planilla | Una versión vigente por serie y corte, archivo original, hash SHA-256, nombre, fecha y valores extraídos de cada rango |
| Cambio | Usuario, fecha y período. En cargas conserva las huellas. En parametrización conserva los valores anteriores y nuevos |
| Referencia | Fila y hoja del consolidado original para contrastar el resultado operativo |
| Usuario, grupo y sesión de Django | Credenciales institucionales, perfil y sesión del servidor |

La serie A aporta movimientos mensuales que se acumulan desde enero para las tres fichas implementadas. La serie P aporta existencias al corte semestral. Las bases externas se registran por indicador y corte. Para los indicadores de prevalencia, la entrada es la estimación ya respaldada por la fuente. Las modificaciones de mapeo releen el archivo guardado en la misma transacción. La fórmula de las nueve fichas de cobertura es fija. Los dos rangos, la hoja y la meta local se pueden editar por corte. Un denominador cero conserva el valor ingresado y deja el porcentaje pendiente de revisión.

## Entorno y verificación

La demostración usa SQLite y acceso rápido habilitado explícitamente en el servidor local. La ruta de la base se puede configurar con `CESFAM_DB`. Para un entorno PostgreSQL, configure `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `PGHOST` y `PGPORT` antes de aplicar `python backend/manage.py migrate`. Los grupos institucionales son Gestor de Información, Subdirección, Directora y Jefe de Programa - Infantil. El acceso institucional usa cuentas de Django y el nombre de usuario correspondiente al RUT. El acceso rápido se activa con `CESFAM_DEMO=1` para el anfitrión local. Los módulos operativos usan sesiones del servidor y validación CSRF.

```powershell
.\.venv\Scripts\python backend/manage.py test salud
npm.cmd --prefix frontend run build
```

Se verificó el entorno local con SQLite. Para uso en la red del CESFAM quedan pendientes el despliegue institucional, las cuentas definitivas y la validación de los mapeos con el responsable. El archivo de pauta EVA3 disponible al momento de esta revisión estaba vacío.
