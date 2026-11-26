-- =========================================================================
-- SCRIPT DE CREACIÓN DE ESQUEMA - CESFAM SANTA ROSA (POSTGRESQL 16)
-- =========================================================================

-- 0. LIMPIEZA PREVIA (Opcional: borra las tablas si ya existen para empezar en limpio)
DROP TABLE IF EXISTS Resultado_Meta CASCADE;
DROP TABLE IF EXISTS Parametro_REM CASCADE;
DROP TABLE IF EXISTS Meta_Sanitaria CASCADE;
DROP TABLE IF EXISTS Archivo_REM CASCADE;
DROP TABLE IF EXISTS Auditoria CASCADE;
DROP TABLE IF EXISTS Usuario CASCADE;
DROP TABLE IF EXISTS Programa CASCADE;
DROP TABLE IF EXISTS Rol CASCADE;

-- =========================================================================
-- 1. TABLAS PADRE (Sin dependencias)
-- =========================================================================

CREATE TABLE Rol (
    id_rol SERIAL PRIMARY KEY,
    nombre_rol VARCHAR(100) NOT NULL
);

CREATE TABLE Programa (
    id_programa SERIAL PRIMARY KEY,
    nombre_programa VARCHAR(100) NOT NULL,
    es_transversal BOOLEAN NOT NULL
);

-- =========================================================================
-- 2. TABLA USUARIO (Depende de Rol y Programa)
-- =========================================================================

CREATE TABLE Usuario (
    id_usuario SERIAL PRIMARY KEY,
    rut VARCHAR(12) UNIQUE NOT NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    correo VARCHAR(100) UNIQUE NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    id_rol INT NOT NULL,
    id_programa INT, -- Puede ser NULL si el usuario es Admin/Subdirección y ve todo
    CONSTRAINT fk_rol FOREIGN KEY (id_rol) REFERENCES Rol(id_rol) ON DELETE RESTRICT,
    CONSTRAINT fk_programa FOREIGN KEY (id_programa) REFERENCES Programa(id_programa) ON DELETE RESTRICT
);

-- =========================================================================
-- 3. TABLAS HIJAS DE PRIMER NIVEL 
-- =========================================================================

CREATE TABLE Auditoria (
    id_registro SERIAL PRIMARY KEY,
    fecha_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    accion_realizada TEXT NOT NULL,
    ip_origen VARCHAR(45),
    id_usuario INT NOT NULL,
    CONSTRAINT fk_usuario_auditoria FOREIGN KEY (id_usuario) REFERENCES Usuario(id_usuario) ON DELETE RESTRICT
);

CREATE TABLE Archivo_REM (
    id_archivo SERIAL PRIMARY KEY,
    serie_rem VARCHAR(20) NOT NULL,
    mes_historico VARCHAR(15) NOT NULL,
    anio_historico INT NOT NULL,
    fecha_subida TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    id_usuario INT NOT NULL,
    CONSTRAINT fk_usuario_archivo FOREIGN KEY (id_usuario) REFERENCES Usuario(id_usuario) ON DELETE RESTRICT
);

CREATE TABLE Meta_Sanitaria (
    id_meta SERIAL PRIMARY KEY,
    descripcion TEXT NOT NULL,
    porcentaje_esperado FLOAT NOT NULL,
    anio_vigencia INT NOT NULL,
    codigo_meta VARCHAR(20) NOT NULL,
    tipo_marco VARCHAR(20) NOT NULL,
    id_programa INT NOT NULL,
    CONSTRAINT fk_programa_meta FOREIGN KEY (id_programa) REFERENCES Programa(id_programa) ON DELETE RESTRICT
);

-- =========================================================================
-- 4. TABLAS HIJAS DE SEGUNDO NIVEL (El Core del Proyecto)
-- =========================================================================

CREATE TABLE Parametro_REM (
    id_parametro SERIAL PRIMARY KEY,
    codigo_rem VARCHAR(20) NOT NULL,
    celda_excel VARCHAR(10) NOT NULL,
    formula_calculo JSONB NOT NULL,
    hoja_excel VARCHAR(50) NOT NULL,
    mes INT NOT NULL,
    anio INT NOT NULL,
    id_meta INT NOT NULL,
    CONSTRAINT fk_meta_parametro FOREIGN KEY (id_meta) REFERENCES Meta_Sanitaria(id_meta) ON DELETE RESTRICT
);

CREATE TABLE Resultado_Meta (
    id_resultado SERIAL PRIMARY KEY,
    porcentaje_cumplimiento FLOAT NOT NULL,
    estado VARCHAR(20) NOT NULL,
    fecha_calculo TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    id_meta INT NOT NULL,
    id_archivo INT NOT NULL,
    CONSTRAINT fk_meta_resultado FOREIGN KEY (id_meta) REFERENCES Meta_Sanitaria(id_meta) ON DELETE RESTRICT,
    CONSTRAINT fk_archivo_resultado FOREIGN KEY (id_archivo) REFERENCES Archivo_REM(id_archivo) ON DELETE RESTRICT
);