### Guion Completo: Demostración Prototipo CESFAM Santa Rosa

**1. Inicio de Sesión y Seguridad (Pantalla 1 y 2)**

*(Muestra la pantalla de login con el RUT y clave)*

> A continuación les vamos a presentar el prototipo funcional para el CESFAM Santa Rosa. 

> Partimos con el login. Como detallamos en el informe, el sistema valida el RUT con su dígito verificador.

> Abajo dejamos unos accesos rápidos de prueba para mostrarle cómo funciona nuestro control de roles.

*(Haz clic en "¿Olvidaste tu contraseña?")*

> También diseñamos los flujos secundarios. Por ejemplo, recuperar la contrasñea se exige tanto el RUT como el correo, así evitamos que cualquier persona ande mandando links de reseteo por error o por molestar."

**2. Dashboard General (Pantalla 3 y 4)**

*(Inicia sesión y muestra el Dashboard)*

> "Ya adentro, el sistema nos recibe con el Dashboard Ejecutivo. 

> Aquí aplicamos la guía de estilos que propusimos: colores limpios y el semáforo institucional (verde, amarillo y rojo) para ver de un solo vistazo cómo va el consultorio.

> Para solucionar el enredo que tenían en el CESFAM con las planillas gigantes, pusimos estos filtros arriba. 

> Así la Directora puede separar al instante lo que es Ley 19.813 (diecinuevemil ochocientos trece) de los indicadores IAAPS sin recargar la página. Ah, y arriba a la derecha está corriendo nuestro timer de inactividad de 30 minutos por seguridad."

**3. Reportes Oficiales (Pantalla 5, 6 y 7)**

*(Navega a Reportes)*

> "En el módulo de Reportes ordenamos la tabla para que no se rompan las columnas como les pasaba en el Excel. Separamos súper claro lo 'Comprometido' versus lo 'Alcanzado'.

*(Cambia a la pestaña de Comparativa)*

> "Y acá está una de las mejoras más grandes: la comparativa histórica. El sistema cruza automáticamente los resultados del año anterior con el actual, mostrando la variación porcentual con flechas y este gráfico doble, ahorrándoles horas de trabajo manual cruzando datos."

**4. Carga REM (Pantalla 8 y 9)**

*(Navega a Carga REM y muestra la tabla)*

> "Pasando a la operativa pura, tenemos el módulo de Carga REM. Diseñamos el 'drag and drop' aceptando formatos `.xlsx` y `.xlsm`, pero ojo, tal como pusimos en la seguridad del informe, el backend solo extrae la data y mata cualquier macro maliciosa. Abajo dejamos el historial de qué usuario subió cada archivo, cuándo, y si se procesó bien."

**5. Parametrización Dinámica (Pantalla 10 y 11)**

*(Navega a Parametrización)*

> "Este módulo es clave para la arquitectura que propusimos. Aquí el Gestor de Información puede cambiar los porcentajes del semáforo o editar directamente la fórmula aritmética de una meta si el MINSAL cambia las reglas el próximo año.

*(Pasa a la pestaña 'Mapeo de Celdas')*

> "En esta pestaña hacemos el cruce con Excel. Validamos las coordenadas con expresiones regulares (como D14 o C22) y el sistema guarda todo en formato JSONB en PostgreSQL, así el consultorio no depende de nosotros para actualizar una celda el día de mañana."

**6. Usuarios (Pantalla 12, 13 y 14)**

*(Navega a Usuarios y abre el modal de editar)*

> "En la administración de usuarios, la creación y edición valida en tiempo real. Por ejemplo, si metemos un RUT falso, el Módulo 11 salta de inmediato con error. Y si le asignas rol de 'Jefe de Programa' a alguien, el sistema te obliga a elegir su área clínica para que los filtros del backend hagan su trabajo y no pueda ver datos de otros departamentos."

**7. Bitácora de Auditoría (Pantalla 15 y 16)**

*(Navega a Auditoría y despliega un registro 'Ver Diff')*

> "Y para cerrar el tema de seguridad, implementamos la vista de Auditoría usando `django-auditlog`. Esto es inmutable. Registra qué IP se conectó, a qué hora y qué hizo. Si alguien modifica una fórmula o sube un archivo, el sistema guarda un 'antes y después' en formato JSON. Con esto, si se adultera una meta, queda 100% trazado."