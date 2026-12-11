/* =========================================================
   VIKINGOS MASTER - admin.js
   CRUD completo de Citas, Usuarios, Barberos, Servicios,
   Productos, Inventario y Ventas (3FN en localStorage)
   ========================================================= */

let citaEditandoId = null;

function renderDashboardAdmin() {
    const citas = BaseDatos.leer(CLAVES.citas);
    const usuarios = BaseDatos.leer(CLAVES.usuarios);
    const productos = BaseDatos.leer(CLAVES.productos);
    const ventas = BaseDatos.leer(CLAVES.ventas);

    // KPIs superiores
    const citasActivas = citas.filter((c) => c.estado_cita === 'confirmada').length;
    const usuariosActivos = usuarios.filter((u) => u.estado).length;
    const ingresosTotales = ventas
        .filter((v) => v.estado_venta === 'activa')
        .reduce((acc, v) => acc + Number(v.total_venta || 0), 0);

    document.getElementById('kpiCitasActivas').textContent = citasActivas;
    document.getElementById('kpiUsuariosActivos').textContent = usuariosActivos;
    document.getElementById('kpiIngresos').textContent = '$' + Math.round(ingresosTotales / 1000) + 'k';

    // Alerta superior de stock bajo
    const bajos = productos.filter((p) => p.estado && Number(p.stock_actual) <= Number(p.stock_minimo || STOCK_MINIMO));
    const alertaBox = document.getElementById('alertaStockSuperior');
    if (alertaBox) {
        if (bajos.length === 0) {
            alertaBox.classList.add('d-none');
        } else {
            alertaBox.classList.remove('d-none');
            document.getElementById('alertaStockTitulo').textContent =
                `Alerta de Stock Bajo — ${bajos.length} producto(s) requieren atención`;
            document.getElementById('alertaStockDetalle').textContent =
                bajos.map((p) => `${p.nombre_producto} (${p.stock_actual} uds)`).join(' · ');
        }
    }
}

/* ---------- 1. TAB CITAS ---------- */
function renderTablaCitasAdmin() {
    const tbody = document.getElementById('tbodyAdmCitas');
    if (!tbody) return;

    const filtro = document.getElementById('filtroBarbero')?.value || 'todos';
    const citas = BaseDatos.leer(CLAVES.citas);
    const servicios = BaseDatos.leer(CLAVES.servicios);
    const usuarios = BaseDatos.leer(CLAVES.usuarios);

    const filtradas = filtro === 'todos' ? citas : citas.filter((c) => c.id_empleado === filtro);
    document.getElementById('tituloAdmCitas').textContent = `Gestión de citas (${filtradas.length})`;

    tbody.innerHTML = filtradas.map((c) => {
        const srv = servicios.find((s) => s.id_servicio === c.id_servicio);
        const brb = usuarios.find((u) => u.id_usuario === c.id_empleado);

        let badge = '<span class="badge badge-confirmed">Confirmada</span>';
        if (c.estado_cita === 'completada') badge = '<span class="badge badge-done">Completada</span>';
        if (c.estado_cita === 'cancelada') badge = '<span class="badge badge-cancelled">Cancelada</span>';

        const linkWa = Citas.generarEnlaceWhatsApp(c);
        const botonesExtra = c.estado_cita === 'confirmada'
            ? `<a href="${linkWa}" target="_blank" class="action-link action-confirm">WhatsApp</a>
               <button type="button" class="action-link action-done" onclick="adminCompletarCita('${c.id_cita}')">Completar</button>
               <button type="button" class="action-link action-cancel" onclick="adminCancelarCita('${c.id_cita}')">Cancelar</button>`
            : '';

        return `
        <tr>
            <td class="cell-name">${c.cliente_nombre}</td>
            <td>${srv ? srv.nombre_servicio : c.id_servicio}</td>
            <td class="cell-muted">${brb ? brb.nombre : c.id_empleado}</td>
            <td class="cell-muted">${c.fecha_cita}</td>
            <td class="cell-muted">${formatoHora(c.hora_cita)}</td>
            <td>${badge}</td>
            <td>
                <div class="d-flex flex-wrap gap-3">
                    <button type="button" class="action-link action-edit" onclick="abrirModalEditarCita('${c.id_cita}')">Editar</button>
                    ${botonesExtra}
                </div>
            </td>
        </tr>`;
    }).join('');
}

window.abrirModalEditarCita = function (idCita) {
    const cita = BaseDatos.leer(CLAVES.citas).find((c) => c.id_cita === idCita);
    if (!cita) return;
    citaEditandoId = idCita;

    document.getElementById('editServicio').value = cita.id_servicio;
    document.getElementById('editBarbero').value = cita.id_empleado;
    document.getElementById('editFecha').value = cita.fecha_cita;
    document.getElementById('editHora').value = cita.hora_cita;
    document.getElementById('editTelefono').value = cita.telefono || '';

    const modal = new bootstrap.Modal(document.getElementById('modalEditarCita'));
    modal.show();
};

window.adminCompletarCita = function (idCita) {
    Citas.completarYFacturar(idCita, 'Efectivo');
    refrescarTodoAdmin();
};

window.adminCancelarCita = function (idCita) {
    const citas = BaseDatos.leer(CLAVES.citas);
    const idx = citas.findIndex((c) => c.id_cita === idCita);
    if (idx !== -1) {
        citas[idx].estado_cita = 'cancelada';
        BaseDatos.guardar(CLAVES.citas, citas);
        refrescarTodoAdmin();
    }
};

/* ---------- 2. TAB USUARIOS ---------- */
function renderTablaUsuariosAdmin() {
    const tbody = document.getElementById('tbodyAdmUsuarios');
    if (!tbody) return;

    const usuarios = BaseDatos.leer(CLAVES.usuarios);
    document.getElementById('tituloAdmUsuarios').textContent = `Usuarios (${usuarios.length})`;

    tbody.innerHTML = usuarios.map((u) => {
        let rolBadge = '<span class="badge badge-status role-client">Cliente</span>';
        if (u.rol === 'admin') rolBadge = '<span class="badge badge-status role-admin">Admin</span>';
        if (u.rol === 'barbero') rolBadge = '<span class="badge badge-status role-barber">Barbero</span>';

        const estBadge = u.estado
            ? '<span class="badge badge-status status-available">Activo</span>'
            : '<span class="badge badge-status status-inactive">Inactivo</span>';

        return `
        <tr>
            <td class="cell-name">${u.nombre}</td>
            <td class="cell-muted">${u.email}</td>
            <td>${u.telefono || '—'}</td>
            <td>${rolBadge}</td>
            <td>${estBadge}</td>
            <td class="cell-dim">${u.fecha_registro}</td>
            <td>
                <div class="d-flex gap-3">
                    <a href="user_read.html?id=${u.id_usuario}" class="action-link action-print">Ver</a>
                    <a href="user_update.html?id=${u.id_usuario}" class="action-link action-edit">Editar</a>
                    <button type="button" class="action-link action-toggle" onclick="toggleEstadoUsuario('${u.id_usuario}')">
                        ${u.estado ? 'Desactivar' : 'Activar'}
                    </button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

window.toggleEstadoUsuario = function (idUsuario) {
    const usuarios = BaseDatos.leer(CLAVES.usuarios);
    const idx = usuarios.findIndex((u) => u.id_usuario === idUsuario);
    if (idx !== -1) {
        usuarios[idx].estado = !usuarios[idx].estado;
        BaseDatos.guardar(CLAVES.usuarios, usuarios);
        refrescarTodoAdmin();
    }
};

/* ---------- 3. TAB BARBEROS (empleado_perfil 3FN) ---------- */
function renderTablaBarberosAdmin() {
    const tbody = document.getElementById('tbodyAdmBarberos');
    if (!tbody) return;

    const perfiles = BaseDatos.leer(CLAVES.empleadoPerfil);
    const usuarios = BaseDatos.leer(CLAVES.usuarios);

    const lista = perfiles.map((p) => {
        const u = usuarios.find((usr) => usr.id_usuario === p.id_usuario);
        return u ? { ...p, ...u } : null;
    }).filter(Boolean);

    document.getElementById('tituloAdmBarberos').textContent = `Barberos (${lista.length})`;

    tbody.innerHTML = lista.map((b) => `
        <tr>
            <td class="cell-name">${b.nombre}</td>
            <td>${b.especialidad}</td>
            <td class="cell-muted">${b.experiencia} años</td>
            <td class="cell-muted">${b.telefono}</td>
            <td>${b.estado ? '<span class="badge badge-status status-available">Activo</span>' : '<span class="badge badge-status status-inactive">Inactivo</span>'}</td>
            <td>
                <a href="user_update.html?id=${b.id_usuario}" class="action-link action-edit">Editar perfil</a>
            </td>
        </tr>
    `).join('');
}

/* ---------- 4. TAB SERVICIOS ---------- */
function renderTablaServiciosAdmin() {
    const tbody = document.getElementById('tbodyAdmServicios');
    if (!tbody) return;

    const servicios = BaseDatos.leer(CLAVES.servicios);
    document.getElementById('tituloAdmServicios').textContent = `Servicios (${servicios.length})`;

    tbody.innerHTML = servicios.map((s) => `
        <tr>
            <td class="cell-name">${s.nombre_servicio}</td>
            <td class="cell-price">${formatoCOP(s.precio_base)}</td>
            <td class="cell-dim">${s.extra || '—'}</td>
            <td>${s.estado ? '<span class="badge badge-status status-available">Activo</span>' : '<span class="badge badge-status status-inactive">Inactivo</span>'}</td>
            <td>
                <div class="d-flex gap-3">
                    <button type="button" class="action-link action-toggle" onclick="toggleEstadoServicio('${s.id_servicio}')">
                        ${s.estado ? 'Desactivar' : 'Activar'}
                    </button>
                    <button type="button" class="action-link action-delete" onclick="eliminarServicio('${s.id_servicio}')">Eliminar</button>
                </div>
            </td>
        </tr>
    `).join('');
}

window.toggleEstadoServicio = function (idServicio) {
    const lista = BaseDatos.leer(CLAVES.servicios);
    const idx = lista.findIndex((s) => s.id_servicio === idServicio);
    if (idx !== -1) {
        lista[idx].estado = !lista[idx].estado;
        BaseDatos.guardar(CLAVES.servicios, lista);
        refrescarTodoAdmin();
    }
};

window.eliminarServicio = function (idServicio) {
    if (!confirm('¿Eliminar este servicio?')) return;
    const lista = BaseDatos.leer(CLAVES.servicios).filter((s) => s.id_servicio !== idServicio);
    BaseDatos.guardar(CLAVES.servicios, lista);
    refrescarTodoAdmin();
};

/* ---------- 5 y 6. TABS PRODUCTOS E INVENTARIO ---------- */
function badgeStockProducto(p) {
    if (Number(p.stock_actual) <= 0) return '<span class="badge badge-status status-out">Agotado</span>';
    if (Number(p.stock_actual) <= Number(p.stock_minimo || STOCK_MINIMO)) return '<span class="badge badge-status status-low">Stock bajo</span>';
    return '<span class="badge badge-status status-available">Disponible</span>';
}

function renderTablaProductosYInventarioAdmin() {
    const productos = BaseDatos.leer(CLAVES.productos);

    const tbodyProd = document.getElementById('tbodyAdmProductos');
    if (tbodyProd) {
        document.getElementById('tituloAdmProductos').textContent = `Productos (${productos.length})`;
        tbodyProd.innerHTML = productos.map((p) => `
            <tr>
                <td class="cell-name">${p.nombre_producto}</td>
                <td class="cell-muted text-capitalize">${p.categoria}</td>
                <td class="cell-price">${formatoCOP(p.precio_unitario)}</td>
                <td>${badgeStockProducto(p)} (${p.stock_actual})</td>
                <td>${p.estado ? '<span class="badge badge-status status-available">Activo</span>' : '<span class="badge badge-status status-inactive">Inactivo</span>'}</td>
                <td>
                    <div class="d-flex gap-3">
                        <a href="../products/prodcut_update.html?id=${p.id_producto}" class="action-link action-edit">Editar</a>
                        <button type="button" class="action-link action-toggle" onclick="toggleEstadoProducto('${p.id_producto}')">
                            ${p.estado ? 'Desactivar' : 'Activar'}
                        </button>
                        <button type="button" class="action-link action-delete" onclick="eliminarProducto('${p.id_producto}')">Eliminar</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Tab Inventario
    const tbodyInv = document.getElementById('tbodyAdmInventario');
    if (tbodyInv) {
        const disp = productos.filter((p) => p.stock_actual > (p.stock_minimo || STOCK_MINIMO)).length;
        const bajos = productos.filter((p) => p.stock_actual > 0 && p.stock_actual <= (p.stock_minimo || STOCK_MINIMO)).length;
        const agot = productos.filter((p) => p.stock_actual <= 0).length;

        document.getElementById('invCountOk').textContent = disp;
        document.getElementById('invCountLow').textContent = bajos;
        document.getElementById('invCountOut').textContent = agot;

        const badgesAlerta = document.getElementById('invAlertBadges');
        if (badgesAlerta) {
            const criticos = productos.filter((p) => p.stock_actual <= (p.stock_minimo || STOCK_MINIMO));
            badgesAlerta.innerHTML = criticos.length
                ? criticos.map((p) => `<span class="badge badge-status ${p.stock_actual <= 0 ? 'status-out' : 'status-low'}">${p.nombre_producto}: ${p.stock_actual} uds</span>`).join('')
                : '<span class="text-secondary small">Todo el inventario tiene stock saludable.</span>';
        }

        tbodyInv.innerHTML = productos.map((p) => `
            <tr>
                <td class="cell-name">${p.nombre_producto}</td>
                <td class="cell-muted text-capitalize">${p.categoria}</td>
                <td>${p.stock_actual} uds</td>
                <td>${badgeStockProducto(p)}</td>
            </tr>
        `).join('');

        // Actualizar select del modal de entrada de stock
        const selectStock = document.getElementById('stockProducto');
        if (selectStock) {
            selectStock.innerHTML = '<option value="" selected>Seleccionar producto</option>' +
                productos.map((p) => `<option value="${p.id_producto}">${p.nombre_producto} (Actual: ${p.stock_actual})</option>`).join('');
        }
    }
}

window.toggleEstadoProducto = function (idProducto) {
    const lista = BaseDatos.leer(CLAVES.productos);
    const idx = lista.findIndex((p) => p.id_producto === idProducto);
    if (idx !== -1) {
        lista[idx].estado = !lista[idx].estado;
        BaseDatos.guardar(CLAVES.productos, lista);
        refrescarTodoAdmin();
    }
};

window.eliminarProducto = function (idProducto) {
    if (!confirm('¿Eliminar este producto del catálogo?')) return;
    const lista = BaseDatos.leer(CLAVES.productos).filter((p) => p.id_producto !== idProducto);
    BaseDatos.guardar(CLAVES.productos, lista);
    refrescarTodoAdmin();
};

/* ---------- 7. TAB VENTAS Y GRÁFICAS ---------- */
function renderTablaVentasAdmin() {
    const tbody = document.getElementById('tbodyAdmVentas');
    if (!tbody) return;

    const ventas = BaseDatos.leer(CLAVES.ventas);
    const detServ = BaseDatos.leer(CLAVES.detalleServicio);
    const detProd = BaseDatos.leer(CLAVES.detalleProducto);
    const servicios = BaseDatos.leer(CLAVES.servicios);
    const productos = BaseDatos.leer(CLAVES.productos);
    const usuarios = BaseDatos.leer(CLAVES.usuarios);

    const activas = ventas.filter((v) => v.estado_venta === 'activa');
    const ingresos = activas.reduce((acc, v) => acc + Number(v.total_venta || 0), 0);
    const promedio = activas.length ? Math.round(ingresos / activas.length) : 0;

    document.getElementById('ventasCountActivas').textContent = activas.length;
    document.getElementById('ventasTotalIngresos').textContent = formatoCOP(ingresos);
    document.getElementById('ventasPromedio').textContent = formatoCOP(promedio);

    tbody.innerHTML = ventas.map((v) => {
        const ds = detServ.filter((d) => d.id_venta === v.id_venta)
            .map((d) => servicios.find((s) => s.id_servicio === d.id_servicio)?.nombre_servicio || d.id_servicio);
        const dp = detProd.filter((d) => d.id_venta === v.id_venta)
            .map((d) => `${productos.find((p) => p.id_producto === d.id_producto)?.nombre_producto || d.id_producto} (x${d.cantidad_usada})`);
        const concepto = [...ds, ...dp].join(', ') || 'Venta general';
        const brb = usuarios.find((u) => u.id_usuario === v.id_empleado);

        return `
        <tr>
            <td class="cell-name">${v.cliente_nombre}</td>
            <td>${concepto}</td>
            <td class="cell-muted">${brb ? brb.nombre : 'Tienda / Local'}</td>
            <td class="cell-muted">${v.fecha_venta}</td>
            <td class="cell-price">${formatoCOP(v.total_venta)}</td>
            <td>${v.estado_venta === 'activa' ? '<span class="badge badge-status status-available">Activa</span>' : '<span class="badge badge-status status-inactive">Cancelada</span>'}</td>
            <td>
                <div class="d-flex gap-3">
                    <button type="button" class="action-link action-print" onclick="window.print()">Imprimir</button>
                    <button type="button" class="action-link action-delete" onclick="anularVenta('${v.id_venta}')">Anular</button>
                </div>
            </td>
        </tr>`;
    }).join('');

    // Gráficas simples en barras
    const boxServicios = document.getElementById('graficaServicios');
    if (boxServicios) {
        const conteo = {};
        activas.forEach((v) => {
            detServ.filter((d) => d.id_venta === v.id_venta).forEach((d) => {
                const nom = servicios.find((s) => s.id_servicio === d.id_servicio)?.nombre_servicio || 'Otros';
                conteo[nom] = (conteo[nom] || 0) + Number(d.precio_aplicado);
            });
            detProd.filter((d) => d.id_venta === v.id_venta).forEach((d) => {
                conteo['Productos Tienda'] = (conteo['Productos Tienda'] || 0) + (Number(d.precio_aplicado) * Number(d.cantidad_usada));
            });
        });
        const maxVal = Math.max(...Object.values(conteo), 1);
        boxServicios.innerHTML = Object.entries(conteo).map(([nombre, val]) => `
            <div class="mb-2">
                <div class="d-flex justify-content-between small mb-1">
                    <span>${nombre}</span><span class="text-vikingo fw-bold">${formatoCOP(val)}</span>
                </div>
                <div class="progress bg-dark" style="height: 8px;">
                    <div class="progress-bar bg-danger" style="width: ${Math.round((val / maxVal) * 100)}%"></div>
                </div>
            </div>
        `).join('') || '<p class="chart-empty">Sin datos de ventas activas</p>';
    }

    const boxBarberos = document.getElementById('graficaBarberos');
    if (boxBarberos) {
        const porBarbero = {};
        activas.forEach((v) => {
            const nom = usuarios.find((u) => u.id_usuario === v.id_empleado)?.nombre || 'Venta Directa Tienda';
            porBarbero[nom] = (porBarbero[nom] || 0) + Number(v.total_venta);
        });
        const maxVal = Math.max(...Object.values(porBarbero), 1);
        boxBarberos.innerHTML = Object.entries(porBarbero).map(([nombre, val]) => `
            <div class="mb-2">
                <div class="d-flex justify-content-between small mb-1">
                    <span>${nombre}</span><span class="text-white fw-bold">${formatoCOP(val)}</span>
                </div>
                <div class="progress bg-dark" style="height: 8px;">
                    <div class="progress-bar bg-danger" style="width: ${Math.round((val / maxVal) * 100)}%"></div>
                </div>
            </div>
        `).join('') || '<p class="chart-empty">Sin datos por barbero</p>';
    }
}

window.anularVenta = function (idVenta) {
    if (!confirm('¿Anular esta venta?')) return;
    const ventas = BaseDatos.leer(CLAVES.ventas);
    const idx = ventas.findIndex((v) => v.id_venta === idVenta);
    if (idx !== -1) {
        ventas[idx].estado_venta = 'cancelada';
        BaseDatos.guardar(CLAVES.ventas, ventas);
        refrescarTodoAdmin();
    }
};

/* ---------- Formularios Modales ---------- */
function iniciarModalesAdmin() {
    // Editar cita
    const formEditarCita = document.getElementById('formEditarCita');
    if (formEditarCita) {
        formEditarCita.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!citaEditandoId) return;

            const nuevoBarbero = formEditarCita.elements.barbero.value;
            const nuevaFecha = formEditarCita.elements.fecha.value;
            const nuevaHora = formEditarCita.elements.hora.value;

            if (Citas.horarioOcupado(nuevoBarbero, nuevaFecha, nuevaHora, citaEditandoId)) {
                alert('Ese barbero ya tiene otra cita asignada en ese horario.');
                return;
            }

            const citas = BaseDatos.leer(CLAVES.citas);
            const idx = citas.findIndex((c) => c.id_cita === citaEditandoId);
            if (idx !== -1) {
                citas[idx].id_servicio = formEditarCita.elements.servicio.value;
                citas[idx].id_empleado = nuevoBarbero;
                citas[idx].fecha_cita = nuevaFecha;
                citas[idx].hora_cita = nuevaHora;
                citas[idx].telefono = formEditarCita.elements.telefono.value.trim();
                BaseDatos.guardar(CLAVES.citas, citas);
            }

            bootstrap.Modal.getInstance(document.getElementById('modalEditarCita'))?.hide();
            refrescarTodoAdmin();
        });
    }

    // Registrar usuario
    const formRegUsuario = document.getElementById('formRegistrarUsuario');
    if (formRegUsuario) {
        formRegUsuario.addEventListener('submit', async (e) => {
            e.preventDefault();
            const res = await Sesion.registrar({
                nombre: formRegUsuario.elements.nombre.value,
                correo: formRegUsuario.elements.correo.value,
                telefono: formRegUsuario.elements.telefono.value,
                rol: formRegUsuario.elements.rol.value,
                clave: formRegUsuario.elements.clave?.value || '1234',
                confirmarClave: formRegUsuario.elements.clave?.value || '1234',
                especialidad: formRegUsuario.elements.especialidad?.value || 'Barbería General',
            });
            if (!res.ok) {
                alert(res.mensaje);
                return;
            }
            formRegUsuario.reset();
            bootstrap.Modal.getInstance(document.getElementById('modalRegistrarUsuario'))?.hide();
            refrescarTodoAdmin();
        });
    }

    // Registrar servicio
    const formRegServicio = document.getElementById('formRegistrarServicio');
    if (formRegServicio) {
        formRegServicio.addEventListener('submit', (e) => {
            e.preventDefault();
            const nombre = formRegServicio.elements.nombre.value.trim();
            const precio = Number(formRegServicio.elements.precio.value);
            const extra = formRegServicio.elements.extra.value.trim();

            const lista = BaseDatos.leer(CLAVES.servicios);
            lista.push({
                id_servicio: nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now(),
                nombre_servicio: nombre,
                precio_base: precio,
                duracion_estimada: 40,
                extra,
                estado: true,
            });
            BaseDatos.guardar(CLAVES.servicios, lista);
            formRegServicio.reset();
            bootstrap.Modal.getInstance(document.getElementById('modalRegistrarServicio'))?.hide();
            refrescarTodoAdmin();
        });
    }

    // Entrada de stock
    const formEntradaStock = document.getElementById('formEntradaStock');
    if (formEntradaStock) {
        formEntradaStock.addEventListener('submit', (e) => {
            e.preventDefault();
            const idProd = formEntradaStock.elements.producto.value;
            const cant = Number(formEntradaStock.elements.cantidad.value);

            const productos = BaseDatos.leer(CLAVES.productos);
            const idx = productos.findIndex((p) => p.id_producto === idProd);
            if (idx !== -1) {
                productos[idx].stock_actual = Number(productos[idx].stock_actual) + cant;
                BaseDatos.guardar(CLAVES.productos, productos);
            }
            formEntradaStock.reset();
            bootstrap.Modal.getInstance(document.getElementById('modalEntradaStock'))?.hide();
            refrescarTodoAdmin();
        });
    }

    // Filtro por barbero
    document.getElementById('filtroBarbero')?.addEventListener('change', renderTablaCitasAdmin);

    // Botón alerta superior "Ver inventario"
    document.getElementById('btnIrInventario')?.addEventListener('click', () => {
        const tabInv = document.getElementById('tabAdmInventario');
        if (tabInv) new bootstrap.Tab(tabInv).show();
    });
}

function refrescarTodoAdmin() {
    renderDashboardAdmin();
    renderTablaCitasAdmin();
    renderTablaUsuariosAdmin();
    renderTablaBarberosAdmin();
    renderTablaServiciosAdmin();
    renderTablaProductosYInventarioAdmin();
    renderTablaVentasAdmin();
}

document.addEventListener('DOMContentLoaded', () => {
    iniciarModalesAdmin();
    refrescarTodoAdmin();
});