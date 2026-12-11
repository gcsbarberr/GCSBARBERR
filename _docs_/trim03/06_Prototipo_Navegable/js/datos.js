/* =========================================================
   VIKINGOS MASTER - datos.js
   Capa de datos en localStorage alineada al Modelo Relacional 3FN
   ========================================================= */

const CLAVES = {
    usuarios: 'vm_usuarios',
    empleadoPerfil: 'vm_empleado_perfil',
    servicios: 'vm_servicios',
    productos: 'vm_productos',
    citas: 'vm_citas',
    recordatorios: 'vm_recordatorios',
    ventas: 'vm_ventas',
    detalleServicio: 'vm_detalle_venta_servicio',
    detalleProducto: 'vm_detalle_venta_producto',
    pagos: 'vm_pagos',
    sesion: 'vm_sesion',
    iniciado: 'vm_iniciado_v3',
    servicioElegido: 'vm_servicio_elegido',
    carrito: 'vm_carrito',
};

const STOCK_MINIMO = 5;
const WHATSAPP_BARBERIA = '573109876543';

/* ---------- Hash SHA-256 nativo (Web Crypto API) ---------- */
async function generarHashSHA256(texto) {
    const encoder = new TextEncoder();
    const data = encoder.encode(texto);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Hashes SHA-256 precalculados para datos semilla:
// 'admin123' -> 240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9
// '1234'     -> 03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4
const HASH_ADMIN = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9';
const HASH_1234 = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';

/* ---------- Tablas iniciales (3FN) ---------- */
const USUARIOS_INICIALES = [
    { id_usuario: 'u1', nombre: 'Carlos Vikingo', email: 'admin@vikingosmaster.com', telefono: '3101234567', rol: 'admin', estado: true, fecha_registro: '2026-01-15', password_hash: HASH_ADMIN },
    { id_usuario: 'u2', nombre: 'Andrés Guerrero', email: 'andres@vikingosmaster.com', telefono: '3109876543', rol: 'barbero', estado: true, fecha_registro: '2026-02-01', password_hash: HASH_1234 },
    { id_usuario: 'u3', nombre: 'Diego Ramírez', email: 'diego@vikingosmaster.com', telefono: '3205551234', rol: 'barbero', estado: true, fecha_registro: '2026-02-15', password_hash: HASH_1234 },
    { id_usuario: 'u4', nombre: 'Juan Pérez', email: 'juan@test.com', telefono: '3001234567', rol: 'cliente', estado: true, fecha_registro: '2026-03-10', password_hash: HASH_1234 },
    { id_usuario: 'u5', nombre: 'Miguel Torres', email: 'miguel@test.com', telefono: '3109876543', rol: 'cliente', estado: true, fecha_registro: '2026-04-05', password_hash: HASH_1234 },
    { id_usuario: 'u6', nombre: 'Felipe Mora', email: 'felipe@test.com', telefono: '3205551234', rol: 'cliente', estado: false, fecha_registro: '2026-05-20', password_hash: HASH_1234 },
];

const EMPLEADOS_PERFIL_INICIALES = [
    { id_usuario: 'u1', especialidad: 'Cortes Premium y Diseño', experiencia: 8, fecha_ingreso: '2018-05-10' },
    { id_usuario: 'u2', especialidad: 'Cortes Clásicos y Barba', experiencia: 5, fecha_ingreso: '2021-03-15' },
    { id_usuario: 'u3', especialidad: 'Cortes Modernos y Fade', experiencia: 4, fecha_ingreso: '2022-07-01' },
];

const SERVICIOS_INICIALES = [
    { id_servicio: 'corte-basico', nombre_servicio: 'Corte Básico', precio_base: 25000, duracion_estimada: 30, extra: '', estado: true },
    { id_servicio: 'corte-premium', nombre_servicio: 'Corte Premium', precio_base: 30000, duracion_estimada: 45, extra: 'Incluye mascarilla', estado: true },
    { id_servicio: 'corte-barba', nombre_servicio: 'Corte + Barba', precio_base: 40000, duracion_estimada: 50, extra: '', estado: true },
    { id_servicio: 'corte-premium-diseno', nombre_servicio: 'Corte Premium + Diseño', precio_base: 55000, duracion_estimada: 60, extra: 'Incluye diseño y pintura temporal', estado: true },
];

const PRODUCTOS_INICIALES = [
    { id_producto: 'cera-mate-premium', nombre_producto: 'Cera Mate Premium', categoria: 'ceras', precio_unitario: 35000, stock_actual: 12, stock_minimo: 5, imagen: '../img_productos/cera.jpg', estado: true },
    { id_producto: 'gel-extra-fuerte', nombre_producto: 'Gel Extra Fuerte', categoria: 'geles', precio_unitario: 22000, stock_actual: 3, stock_minimo: 5, imagen: '../img_productos/gel.jpg', estado: true },
    { id_producto: 'pomada-brillante', nombre_producto: 'Pomada Brillante', categoria: 'pomadas', precio_unitario: 38000, stock_actual: 15, stock_minimo: 5, imagen: '../img_productos/pomada.jpg', estado: true },
    { id_producto: 'shampoo-para-barba', nombre_producto: 'Shampoo Para Barba', categoria: 'shampoos', precio_unitario: 28000, stock_actual: 0, stock_minimo: 5, imagen: '../img_productos/shampoobarba.jpg', estado: true },
    { id_producto: 'aceite-de-argan', nombre_producto: 'Aceite de Argán', categoria: 'aceites', precio_unitario: 45000, stock_actual: 8, stock_minimo: 5, imagen: '../img_productos/aceite.jpg', estado: true },
    { id_producto: 'balsamo-hidratante', nombre_producto: 'Bálsamo Hidratante', categoria: 'balsamos', precio_unitario: 32000, stock_actual: 10, stock_minimo: 5, imagen: '../img_productos/balsamo.jpg', estado: true },
    { id_producto: 'peine-de-madera', nombre_producto: 'Peine de Madera', categoria: 'peines', precio_unitario: 18000, stock_actual: 20, stock_minimo: 5, imagen: '../img_productos/peine.jpg', estado: true },
    { id_producto: 'cepillo-para-barba', nombre_producto: 'Cepillo Para Barba', categoria: 'cepillos', precio_unitario: 24000, stock_actual: 2, stock_minimo: 5, imagen: '../img_productos/cepillo.jpg', estado: true },
    { id_producto: 'polvo-texturizador', nombre_producto: 'Polvo Texturizador', categoria: 'polvos', precio_unitario: 42000, stock_actual: 9, stock_minimo: 5, imagen: '../img_productos/polvo.jpg', estado: true },
];

const CITAS_INICIALES = [
    { id_cita: 'c1', id_cliente: 'u4', cliente_nombre: 'Juan Pérez', telefono: '3001234567', id_servicio: 'corte-premium', id_empleado: 'u1', fecha_cita: '2026-12-22', hora_cita: '10:00', estado_cita: 'confirmada' },
    { id_cita: 'c2', id_cliente: 'u5', cliente_nombre: 'Miguel Torres', telefono: '3109876543', id_servicio: 'corte-barba', id_empleado: 'u2', fecha_cita: '2026-12-23', hora_cita: '11:00', estado_cita: 'confirmada' },
    { id_cita: 'c3', id_cliente: 'u6', cliente_nombre: 'Felipe Mora', telefono: '3205551234', id_servicio: 'corte-basico', id_empleado: 'u3', fecha_cita: '2026-11-15', hora_cita: '14:00', estado_cita: 'completada' },
    { id_cita: 'c4', id_cliente: null, cliente_nombre: 'Sebastián Gil', telefono: '3112223344', id_servicio: 'corte-premium-diseno', id_empleado: 'u1', fecha_cita: '2026-11-10', hora_cita: '15:00', estado_cita: 'completada' },
    { id_cita: 'c5', id_cliente: null, cliente_nombre: 'Camilo Herrera', telefono: '3123334455', id_servicio: 'corte-basico', id_empleado: 'u2', fecha_cita: '2026-11-18', hora_cita: '16:00', estado_cita: 'cancelada' },
    { id_cita: 'c6', id_cliente: null, cliente_nombre: 'Luis Mendoza', telefono: '3154445566', id_servicio: 'corte-barba', id_empleado: 'u3', fecha_cita: '2026-11-25', hora_cita: '09:00', estado_cita: 'cancelada' },
];

const RECORDATORIOS_INICIALES = [
    { id_recordatorio: 'r1', id_cita: 'c1', canal: 'WhatsApp', fecha_envio: '2026-12-10', estado_envio: 'enviado' },
];

const VENTAS_INICIALES = [
    { id_venta: 'v1', id_cita: 'c3', cliente_nombre: 'Felipe Mora', id_empleado: 'u3', total_venta: 25000, estado_venta: 'activa', fecha_venta: '2026-11-15' },
    { id_venta: 'v2', id_cita: 'c4', cliente_nombre: 'Sebastián Gil', id_empleado: 'u1', total_venta: 55000, estado_venta: 'activa', fecha_venta: '2026-11-10' },
    { id_venta: 'v3', id_cita: null, cliente_nombre: 'Luis Mendoza', id_empleado: 'u2', total_venta: 40000, estado_venta: 'activa', fecha_venta: '2026-11-08' },
    { id_venta: 'v4', id_cita: null, cliente_nombre: 'Carlos Ruiz', id_empleado: 'u1', total_venta: 30000, estado_venta: 'activa', fecha_venta: '2026-11-05' },
    { id_venta: 'v5', id_cita: null, cliente_nombre: 'Pedro Sánchez', id_empleado: 'u2', total_venta: 25000, estado_venta: 'cancelada', fecha_venta: '2026-11-03' },
];

const DETALLE_SERVICIO_INICIAL = [
    { id_venta: 'v1', id_servicio: 'corte-basico', precio_aplicado: 25000 },
    { id_venta: 'v2', id_servicio: 'corte-premium-diseno', precio_aplicado: 55000 },
    { id_venta: 'v3', id_servicio: 'corte-barba', precio_aplicado: 40000 },
    { id_venta: 'v4', id_servicio: 'corte-premium', precio_aplicado: 30000 },
    { id_venta: 'v5', id_servicio: 'corte-basico', precio_aplicado: 25000 },
];

const DETALLE_PRODUCTO_INICIAL = [];

const PAGOS_INICIALES = [
    { id_pago: 'p1', id_venta: 'v1', monto: 25000, metodo_pago: 'Efectivo', numero_comprobante: 'VM-001', fecha_pago: '2026-11-15' },
    { id_pago: 'p2', id_venta: 'v2', monto: 55000, metodo_pago: 'Nequi', numero_comprobante: 'VM-002', fecha_pago: '2026-11-10' },
    { id_pago: 'p3', id_venta: 'v3', monto: 40000, metodo_pago: 'Efectivo', numero_comprobante: 'VM-003', fecha_pago: '2026-11-08' },
    { id_pago: 'p4', id_venta: 'v4', monto: 30000, metodo_pago: 'Daviplata', numero_comprobante: 'VM-004', fecha_pago: '2026-11-05' },
];

/* ---------- Repositorio LocalStorage ---------- */
const BaseDatos = {
    leer(clave) {
        return JSON.parse(localStorage.getItem(clave)) || [];
    },

    guardar(clave, lista) {
        localStorage.setItem(clave, JSON.stringify(lista));
    },

    iniciar() {
        if (localStorage.getItem(CLAVES.iniciado)) return;

        this.guardar(CLAVES.usuarios, USUARIOS_INICIALES);
        this.guardar(CLAVES.empleadoPerfil, EMPLEADOS_PERFIL_INICIALES);
        this.guardar(CLAVES.servicios, SERVICIOS_INICIALES);
        this.guardar(CLAVES.productos, PRODUCTOS_INICIALES);
        this.guardar(CLAVES.citas, CITAS_INICIALES);
        this.guardar(CLAVES.recordatorios, RECORDATORIOS_INICIALES);
        this.guardar(CLAVES.ventas, VENTAS_INICIALES);
        this.guardar(CLAVES.detalleServicio, DETALLE_SERVICIO_INICIAL);
        this.guardar(CLAVES.detalleProducto, DETALLE_PRODUCTO_INICIAL);
        this.guardar(CLAVES.pagos, PAGOS_INICIALES);

        localStorage.setItem(CLAVES.iniciado, 'si');
    },

    // Simula el trigger de la BD que recalcula total_venta desde los detalles
    recalcularTotalVenta(idVenta) {
        const detServ = this.leer(CLAVES.detalleServicio).filter((d) => d.id_venta === idVenta);
        const detProd = this.leer(CLAVES.detalleProducto).filter((d) => d.id_venta === idVenta);

        const sumaServicios = detServ.reduce((acc, s) => acc + Number(s.precio_aplicado || 0), 0);
        const sumaProductos = detProd.reduce((acc, p) => acc + (Number(p.cantidad_usada || 0) * Number(p.precio_aplicado || 0)), 0);
        const nuevoTotal = sumaServicios + sumaProductos;

        const ventas = this.leer(CLAVES.ventas);
        const idx = ventas.findIndex((v) => v.id_venta === idVenta);
        if (idx !== -1) {
            ventas[idx].total_venta = nuevoTotal;
            this.guardar(CLAVES.ventas, ventas);
        }
        return nuevoTotal;
    },

    reiniciar() {
        Object.values(CLAVES).forEach((clave) => localStorage.removeItem(clave));
        this.iniciar();
    },
};

function formatoCOP(valor) {
    return '$' + Number(valor || 0).toLocaleString('es-CO') + ' COP';
}

BaseDatos.iniciar();