-- Configuración inicial de base de datos con soporte de caracteres en español ya que pues para este caso lo deje asi ya que en ingles es mas sencillo pero prefiri dejarlo en español, por lo cual la configuracion es diferente en este caso con lo que van a ver acontinucacion 

DROP DATABASE IF EXISTS vikingos_master_db;
CREATE DATABASE vikingos_master_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE vikingos_master_db;

-- 1. TABLA USUARIOS (Cubre RF-001 al RF-008 y RNF-001)
CREATE TABLE usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    telefono VARCHAR(15) NULL,
    rol ENUM('ADMINISTRADOR', 'BARBERO', 'CLIENTE') NOT NULL DEFAULT 'CLIENTE',
    estado ENUM('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'ACTIVO',
    token_recuperacion VARCHAR(255) NULL,
    token_expiracion DATETIME NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. TABLA PERFIL BARBERO (Cubre RF-011)
CREATE TABLE empleado_perfil (
    id_usuario INT PRIMARY KEY,
    especialidad VARCHAR(100) NOT NULL,
    fecha_ingreso DATE NOT NULL,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. TABLA HORARIOS DE BARBERO (Cubre RF-012 y RF-017: Bloques reales sin texto plano)

CREATE TABLE horario_empleado (
    id_horario INT AUTO_INCREMENT PRIMARY KEY,
    id_empleado INT NOT NULL,
    dia_semana TINYINT NOT NULL COMMENT '1=Lunes, 2=Martes ... 7=Domingo',
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    estado ENUM('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'ACTIVO',
    FOREIGN KEY (id_empleado) REFERENCES empleado_perfil(id_usuario) ON DELETE CASCADE,
    UNIQUE KEY uk_barbero_dia_hora (id_empleado, dia_semana, hora_inicio)
) ENGINE=InnoDB;

-- 4. TABLA CATÁLOGO DE SERVICIOS (Cubre RF-013, RF-014, RF-015)

CREATE TABLE servicio (
    id_servicio INT AUTO_INCREMENT PRIMARY KEY,
    nombre_servicio VARCHAR(100) NOT NULL,
    precio_base DECIMAL(10,2) NOT NULL,
    duracion_estimada_min INT NOT NULL,
    estado ENUM('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'ACTIVO'
) ENGINE=InnoDB;

-- 5. TABLA PRODUCTOS E INSUMOS (Cubre RF-022, RF-023, RF-024 - Semáforo en decimal)

CREATE TABLE producto (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    nombre_producto VARCHAR(100) NOT NULL,
    tipo ENUM('VENTA', 'INSUMO', 'AMBOS') NOT NULL DEFAULT 'VENTA',
    unidad_medida ENUM('UNIDAD', 'GRAMO', 'MILILITRO') NOT NULL DEFAULT 'UNIDAD',
    precio_venta DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    precio_costo DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stock_actual DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stock_minimo DECIMAL(10,2) NOT NULL DEFAULT 5.00,
    estado ENUM('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'ACTIVO'
) ENGINE=InnoDB;

-- 6. TABLA RECETA DE INSUMOS POR SERVICIO (Cubre RF-013 y RF-029)

CREATE TABLE servicio_insumo (
    id_servicio INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad_usada DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    PRIMARY KEY (id_servicio, id_producto),
    FOREIGN KEY (id_servicio) REFERENCES servicio(id_servicio) ON DELETE CASCADE,
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. TABLA CITAS (Cubre RF-009, RF-010, RF-016 al RF-021)

CREATE TABLE cita (
    id_cita INT AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT NOT NULL,
    id_empleado INT NOT NULL,
    fecha_cita DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    notas_tecnicas TEXT NULL COMMENT 'Observaciones del corte (RF-009)',
    estado_cita ENUM('PENDIENTE', 'CONFIRMADA', 'FINALIZADA', 'CANCELADA') NOT NULL DEFAULT 'PENDIENTE',
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_cliente) REFERENCES usuario(id_usuario),
    FOREIGN KEY (id_empleado) REFERENCES empleado_perfil(id_usuario),
    INDEX idx_agenda_barbero (id_empleado, fecha_cita, estado_cita)
) ENGINE=InnoDB;

-- 8. TABLA DETALLE DE SERVICIOS EN CITA (Para citas agendadas)

CREATE TABLE detalle_cita_servicio (
    id_cita INT NOT NULL,
    id_servicio INT NOT NULL,
    precio_aplicado DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (id_cita, id_servicio),
    FOREIGN KEY (id_cita) REFERENCES cita(id_cita) ON DELETE CASCADE,
    FOREIGN KEY (id_servicio) REFERENCES servicio(id_servicio)
) ENGINE=InnoDB;

-- 9. TABLA CABECERA DE VENTAS UNA DE LA MAS IMPORTANTES (Cubre RF-026, RF-027, RF-028, RF-032, RF-033)

CREATE TABLE venta (
    id_venta INT AUTO_INCREMENT PRIMARY KEY,
    id_cita INT NULL COMMENT 'NULL cuando es Venta Directa / Modo Rápido (RF-033)',
    id_cliente INT NULL COMMENT 'Permite cliente ocasional de mostrador sin cuenta',
    id_atendido_por INT NOT NULL,
    total_venta DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    estado_venta ENUM('COMPLETADA', 'ANULADA') NOT NULL DEFAULT 'COMPLETADA',
    fecha_venta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_cita) REFERENCES cita(id_cita) ON DELETE SET NULL,
    FOREIGN KEY (id_cliente) REFERENCES usuario(id_usuario),
    FOREIGN KEY (id_atendido_por) REFERENCES usuario(id_usuario),
    INDEX idx_fecha_venta (fecha_venta, estado_venta)
) ENGINE=InnoDB;

-- 10. TABLA DETALLE VENTA SERVICIOS (Soporta cobro de cortes en cita y en Modo Rápido RF-033)

CREATE TABLE detalle_venta_servicio (
    id_venta INT NOT NULL,
    id_servicio INT NOT NULL,
    id_barbero_ejecutor INT NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_cobrado DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (id_venta, id_servicio),
    FOREIGN KEY (id_venta) REFERENCES venta(id_venta) ON DELETE CASCADE,
    FOREIGN KEY (id_servicio) REFERENCES servicio(id_servicio),
    FOREIGN KEY (id_barbero_ejecutor) REFERENCES empleado_perfil(id_usuario)
) ENGINE=InnoDB;

-- 11. TABLA DETALLE VENTA PRODUCTOS (Venta de ceras , losiones y demas que este en el mostrador)

CREATE TABLE detalle_venta_producto (
    id_venta INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    precio_unitario DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (id_venta, id_producto),
    FOREIGN KEY (id_venta) REFERENCES venta(id_venta) ON DELETE CASCADE,
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto)
) ENGINE=InnoDB;

-- 12. TABLA KARDEX / MOVIMIENTOS DE INVENTARIO (Cubre RF-025, RF-028, RF-029 y RF-032)

CREATE TABLE movimiento_inventario (
    id_movimiento INT AUTO_INCREMENT PRIMARY KEY,
    id_producto INT NOT NULL,
    id_usuario INT NOT NULL,
    tipo_movimiento ENUM('ENTRADA_COMPRA', 'SALIDA_SERVICIO', 'SALIDA_VENTA', 'REINTEGRO_ANULACION', 'AJUSTE') NOT NULL,
    cantidad DECIMAL(10,2) NOT NULL,
    costo_unitario DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    id_cita_origen INT NULL,
    id_venta_origen INT NULL,
    fecha_movimiento DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_producto) REFERENCES producto(id_producto),
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario),
    FOREIGN KEY (id_cita_origen) REFERENCES cita(id_cita) ON DELETE SET NULL,
    FOREIGN KEY (id_venta_origen) REFERENCES venta(id_venta) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 13. TABLA PAGOS (Cubre RF-026 y RF-031)

CREATE TABLE pago (
    id_pago INT AUTO_INCREMENT PRIMARY KEY,
    id_venta INT NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('EFECTIVO', 'NEQUI', 'DAVIPLATA', 'TRANSFERENCIA') NOT NULL,
    numero_comprobante VARCHAR(50) NULL,
    fecha_pago DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_venta) REFERENCES venta(id_venta) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. TABLA AUDITORÍA DE SEGURIDAD (Cubre RNF-006)

CREATE TABLE auditoria_log (
    id_log BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    modulo ENUM('VENTAS', 'INVENTARIO', 'USUARIOS') NOT NULL,
    accion VARCHAR(50) NOT NULL,
    id_registro_afectado INT NOT NULL,
    detalle_json JSON NULL,
    ip_origen VARCHAR(45) NOT NULL,
    fecha_evento DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;