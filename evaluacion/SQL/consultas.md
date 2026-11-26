# Torpedo de Consultas SQL - CESFAM Santa Rosa

A continuación se presentan las consultas preparadas para demostrar la funcionalidad de la base de datos al profesor.

---

### 1. Usuarios y Roles (Demostración de RBAC y Claves Foráneas)
Esta consulta demuestra cómo interactúan los usuarios con sus roles y programas asignados, validando el control de acceso de la plataforma.

```sql
SELECT 
    u.rut, 
    u.nombre_completo, 
    r.nombre_rol AS "Perfil Asignado", 
    COALESCE(p.nombre_programa, 'N/A') AS "Área Clínica",
    u.activo
FROM Usuario u
JOIN Rol r ON u.id_rol = r.id_rol
LEFT JOIN Programa p ON u.id_programa = p.id_programa;
```

---

### 2. Base de Datos Híbrida (Extracción desde JSONB)
Esta es la consulta clave para justificar el uso de PostgreSQL con campos no estructurados. Muestra cómo se extraen atributos específicos directamente desde el documento JSON de la fórmula.

```sql
SELECT 
    m.codigo_meta,
    p.celda_excel,
    p.formula_calculo ->> 'operacion' AS "Tipo de Operación",
    p.formula_calculo -> 'vars' AS "Variables Involucradas"
FROM Parametro_REM p
JOIN Meta_Sanitaria m ON p.id_meta = m.id_meta;
```

---

### 3. Agrupación para Dashboard (Semáforos de Junio)
Demuestra de dónde saca la información el gráfico de torta del frontend. Cuenta la cantidad de metas según su estado para el archivo de junio (id_archivo = 6).

```sql
SELECT 
    estado AS "Semáforo Institucional", 
    COUNT(*) AS "Cantidad de Metas"
FROM Resultado_Meta
WHERE id_archivo = 6
GROUP BY estado
ORDER BY "Cantidad de Metas" DESC;
```

---

### 4. Bitácora de Seguridad (Trazabilidad)
Muestra el historial inmutable de acciones realizadas en el sistema, cruzando la tabla de auditoría con la de usuarios para identificar responsables.

```sql
SELECT 
    a.fecha_hora, 
    u.nombre_completo AS "Funcionario", 
    a.ip_origen, 
    a.accion_realizada
FROM Auditoria a
JOIN Usuario u ON a.id_usuario = u.id_usuario
ORDER BY a.fecha_hora DESC;
```

---

### 5. Reporte Interanual / Mega JOIN (Evolución de Meta 1)
Consulta compleja que cruza 4 tablas simultáneamente (Resultado, Meta, Archivo, Usuario) para mostrar la evolución mensual de un indicador.

```sql
SELECT 
    m.codigo_meta,
    m.descripcion,
    arch.mes_historico,
    res.porcentaje_cumplimiento AS "% Alcanzado",
    res.estado AS "Semáforo"
FROM Resultado_Meta res
JOIN Meta_Sanitaria m ON res.id_meta = m.id_meta
JOIN Archivo_REM arch ON res.id_archivo = arch.id_archivo
WHERE m.codigo_meta = 'Meta 1'
ORDER BY arch.id_archivo ASC;
```

---

## Consultas Simples (Ver todos los registros por tabla)

### 1. Ver todos los Usuarios
Muestra todos los funcionarios registrados en el sistema, con sus RUT, correos y contraseñas hasheadas.
```sql
SELECT * FROM Usuario;
```

### 2. Ver todas las Metas Sanitarias e IAAPS
Muestra el catálogo completo de indicadores, sus porcentajes esperados y el marco normativo (Ley 19.813 o IAAPS).
```sql
SELECT * FROM Meta_Sanitaria;
```

### 3. Ver todos los Parámetros (y el JSONB)
Muestra la configuración de qué celda leer en Excel y el campo JSONB con la fórmula matemática.
```sql
SELECT * FROM Parametro_REM;
```

### 4. Ver todos los Resultados Calculados
Muestra todos los cálculos históricos guardados, con su porcentaje de cumplimiento y el estado del semáforo.
```sql
SELECT * FROM Resultado_Meta;
```

### 5. Ver todos los Archivos REM subidos
Muestra el historial de planillas Excel que se han ingresado al sistema, con el mes, año y fecha exacta de subida.
```sql
SELECT * FROM Archivo_REM;
```

### 6. Ver toda la Bitácora de Auditoría
Muestra el registro crudo de seguridad con todas las acciones, IPs y fechas.
```sql
SELECT * FROM Auditoria;
```

### 7. Ver todos los Programas de Salud
Muestra las áreas clínicas del CESFAM (Infantil, Mujer, Odontológico, etc.).
```sql
SELECT * FROM Programa;
```

### 8. Ver todos los Roles del Sistema
Muestra los 4 perfiles base del RBAC (Directora, Subdirección, Gestor, Jefe de Programa).
```sql
SELECT * FROM Rol;
```