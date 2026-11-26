-- =========================================================================
-- SCRIPT DE INSERCIÓN DE DATOS (POBLAMIENTO MASIVO CESFAM)
-- =========================================================================

-- 1. ROLES
INSERT INTO Rol (nombre_rol) VALUES 
('Directora'), 
('Subdirección'), 
('Gestor de Información'), 
('Jefe de Programa');

-- 2. PROGRAMAS DE SALUD
INSERT INTO Programa (nombre_programa, es_transversal) VALUES 
('Salud Cardiovascular', FALSE),
('Programa Infantil', FALSE),
('Programa de la Mujer', FALSE),
('Programa Odontológico', FALSE),
('Programa Adulto y Adulto Mayor', FALSE),
('Dirección Administrativa', TRUE);

-- 3. USUARIOS (Claves hasheadas falsas para prueba)
INSERT INTO Usuario (rut, nombre_completo, password_hash, correo, activo, id_rol, id_programa) VALUES 
('15678901-2', 'Ana Pérez Valenzuela', 'pbkdf2_sha256$260000$hash...', 'ana.perez@cesfamsantarosa.cl', TRUE, 3, 6),
('11222333-K', 'Carlos Muñoz Soto', 'pbkdf2_sha256$260000$hash...', 'carlos.munoz@cesfamsantarosa.cl', TRUE, 2, 6),
('12345678-5', 'María González Reyes', 'pbkdf2_sha256$260000$hash...', 'maria.gonzalez@cesfamsantarosa.cl', TRUE, 1, 6),
('14567890-3', 'Roberto Silva Contreras', 'pbkdf2_sha256$260000$hash...', 'roberto.silva@cesfamsantarosa.cl', TRUE, 4, 2),
('16789012-4', 'Lorena Araya Fuentes', 'pbkdf2_sha256$260000$hash...', 'lorena.araya@cesfamsantarosa.cl', FALSE, 3, 6),
('13456789-0', 'Dr. Felipe Huenchuleo', 'pbkdf2_sha256$260000$hash...', 'felipe.huenchuleo@cesfamsantarosa.cl', TRUE, 4, 1),
('17890123-5', 'Daniel Garrido', 'pbkdf2_sha256$260000$hash...', 'daniel.garrido@cesfamsantarosa.cl', TRUE, 4, 3);

-- 4. METAS SANITARIAS Y DE IAAPS
INSERT INTO Meta_Sanitaria (descripcion, porcentaje_esperado, anio_vigencia, codigo_meta, tipo_marco, id_programa) VALUES 
('Recuperación de Desarrollo Psicomotor 90%', 90.0, 2026, 'Meta 1', 'LEY_19813', 2),
('Reducir brecha de Cobertura de Papanicolau 80% mujeres 25-64', 80.0, 2026, 'Meta 2', 'LEY_19813', 3),
('Control con enfoque de riesgo odontológico en 0 a 9 años', 60.0, 2026, 'Meta 3a', 'LEY_19813', 4),
('Niños y niñas de 6 años libres de caries', 45.0, 2026, 'Meta 3b', 'LEY_19813', 4),
('Compensación efectiva de Diabéticos 15 y + años', 25.0, 2026, 'Meta 4a', 'LEY_19813', 1),
('Evaluación pie diabético 90%', 90.0, 2026, 'Meta 4b', 'LEY_19813', 1),
('Compensación de hipertensos 15 y + años', 54.0, 2026, 'Meta 5', 'LEY_19813', 1),
('Lactancia Materna Exclusiva (LME) en menores de 6 meses', 64.0, 2026, 'Meta 6', 'LEY_19813', 2),
('Tasa de consultas médicas de morbilidad', 100.0, 2026, 'Meta 3 IAAPS', 'IAAPS', 6),
('Proporción de Interconsultas de especialidad emitidas', 80.0, 2026, 'Meta 4 IAAPS', 'IAAPS', 6);

-- 5. ARCHIVOS REM (Simulamos los meses de Enero a Junio 2026)
INSERT INTO Archivo_REM (serie_rem, mes_historico, anio_historico, fecha_subida, id_usuario) VALUES 
('Serie A', 'Enero', 2026, '2026-02-05 09:15:00', 1),
('Serie A', 'Febrero', 2026, '2026-03-04 10:30:00', 1),
('Serie A', 'Marzo', 2026, '2026-04-07 08:45:00', 1),
('Serie A', 'Abril', 2026, '2026-05-05 11:00:00', 1),
('Serie A', 'Mayo', 2026, '2026-06-03 09:30:00', 1),
('Serie A', 'Junio', 2026, '2026-07-07 10:15:00', 1),
('Serie P', 'Junio', 2026, '2026-07-07 11:00:00', 1);

-- 6. PARÁMETROS REM (Aquí metemos el JSONB para lucir la base de datos híbrida)
INSERT INTO Parametro_REM (codigo_rem, celda_excel, formula_calculo, hoja_excel, mes, anio, id_meta) VALUES 
('REM-A03', 'D14', '{"operacion": "division", "vars": ["D14", "Poblacion_Menor_2"], "multiplicador": 100}'::jsonb, 'Hoja1', 6, 2026, 1),
('REM-P01', 'C22', '{"operacion": "division", "vars": ["C22", "Mujeres_25_64"], "multiplicador": 100}'::jsonb, 'Hoja2', 6, 2026, 2),
('REM-P04', 'C15', '{"operacion": "division", "vars": ["C15", "Total_Diabeticos"], "multiplicador": 100}'::jsonb, 'Hoja3', 6, 2026, 5),
('REM-P04', 'B12', '{"operacion": "division", "vars": ["B12", "Total_Hipertensos"], "multiplicador": 100}'::jsonb, 'Hoja3', 6, 2026, 7),
('REM-A02', 'H10', '{"operacion": "division", "vars": ["H10", "Ninos_6_Meses"], "multiplicador": 100}'::jsonb, 'Hoja1', 6, 2026, 8);

-- 7. RESULTADOS METAS (Llenamos varios meses para que los gráficos tengan sentido)
INSERT INTO Resultado_Meta (porcentaje_cumplimiento, estado, id_meta, id_archivo) VALUES 
-- Enero
(80.5, 'CUMPLIDA', 1, 1), (92.0, 'CUMPLIDA', 2, 1), (55.0, 'CRÍTICA', 3, 1), (30.0, 'CRÍTICA', 5, 1),
-- Febrero
(82.1, 'CUMPLIDA', 1, 2), (93.5, 'CUMPLIDA', 2, 2), (58.2, 'CRÍTICA', 3, 2), (45.0, 'CRÍTICA', 5, 2),
-- Marzo
(79.0, 'EN RIESGO', 1, 3), (94.0, 'CUMPLIDA', 2, 3), (61.5, 'EN RIESGO', 3, 3), (50.1, 'CRÍTICA', 5, 3),
-- Abril
(81.0, 'CUMPLIDA', 1, 4), (95.2, 'CUMPLIDA', 2, 4), (65.0, 'EN RIESGO', 3, 4), (62.0, 'EN RIESGO', 5, 4),
-- Mayo
(82.5, 'CUMPLIDA', 1, 5), (94.8, 'CUMPLIDA', 2, 5), (70.1, 'EN RIESGO', 3, 5), (65.5, 'EN RIESGO', 5, 5),
-- Junio (Los de la foto del Dashboard)
(83.3, 'CUMPLIDA', 1, 6), (95.6, 'CUMPLIDA', 2, 6), (55.7, 'CRÍTICA', 3, 6), (55.0, 'CRÍTICA', 4, 6), 
(85.2, 'CUMPLIDA', 5, 6), (97.1, 'CUMPLIDA', 6, 6), (59.8, 'CRÍTICA', 7, 6), (110.7, 'CUMPLIDA', 8, 6);

-- 8. AUDITORÍA (Dejamos rastro de lo que han hecho los usuarios)
INSERT INTO Auditoria (accion_realizada, ip_origen, id_usuario) VALUES 
('LOGIN: Inicio de sesión exitoso Gestor de Información', '192.168.10.42', 1),
('UPLOAD: Carga de archivo REM Serie A junio.xlsm', '192.168.10.42', 1),
('UPDATE: Actualización mapeo celda REM-A03 para Meta 1', '192.168.10.55', 4),
('DELETE: Eliminación de archivo REM duplicado', '192.168.10.42', 1),
('CREATE: Creación de usuario Lorena Araya Fuentes', '192.168.10.42', 1),
('UPDATE: Desactivación de usuario Lorena Araya Fuentes', '192.168.10.25', 2),
('LOGIN: Inicio de sesión exitoso Director', '192.168.10.15', 3);