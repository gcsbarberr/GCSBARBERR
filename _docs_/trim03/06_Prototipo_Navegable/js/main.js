/* =========================================================
   VIKINGOS MASTER - main.js
   Controlador global para vistas públicas, auth, cliente y barbero
   ========================================================= */

function mostrarMensaje(caja, texto) {
    if (!caja) return;
    caja.textContent = texto;
    caja.classList.remove('d-none');
}

function ocultarMensaje(caja) {
    if (!caja) return;
    caja.classList.add('d-none');
}

/* ---------- Navbar dinámico según sesión ---------- */
function actualizarNavbar() {
    const navLogin = document.getElementById('navLogin');
    const navUser = document.getElementById('navUser');
    const navUserName = document.getElementById('navUserName');
    const navPanelLink = document.getElementById('navPanelLink');
    const btnSalir = document.getElementById('btnSalir');
    const sesion = Sesion.actual();

    if (navLogin) navLogin.classList.toggle('d-none', Boolean(sesion));
    if (navUser) navUser.classList.toggle('d-none', !sesion);

    if (navUserName && sesion) {
        navUserName.textContent = sesion.nombre.split(' ')[0];
    }

    if (navPanelLink && sesion) {
        const esSubcarpetaUsers = window.location.pathname.includes('/users/');
        const prefijo = esSubcarpetaUsers ? '' : '../users/';
        navPanelLink.href = prefijo + Sesion.rutaInicial(sesion.rol);
    }

    if (btnSalir) {
        btnSalir.addEventListener('click', () => Sesion.cerrar());
    }
}

/* ---------- Protección por rol ---------- */
function protegerPagina() {
    const rolRequerido = document.body.dataset.rol;
    if (!rolRequerido) return;
    Sesion.proteger(rolRequerido);
}

/* ---------- Login ---------- */
function iniciarFormLogin() {
    const form = document.getElementById('formLogin');
    if (!form) return;

    const caja = document.getElementById('mensajeLogin');

    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        ocultarMensaje(caja);

        const resultado = await Sesion.iniciar(form.elements.correo.value, form.elements.clave.value);
        if (!resultado.ok) {
            mostrarMensaje(caja, resultado.mensaje);
            return;
        }
        window.location.href = Sesion.rutaInicial(resultado.usuario.rol);
    });
}

/* ---------- Registro ---------- */
function iniciarFormRegistro() {
    const form = document.getElementById('formRegistro');
    if (!form) return;

    const caja = document.getElementById('mensajeRegistro');

    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        ocultarMensaje(caja);

        const datos = {
            nombre: form.elements.nombre.value,
            telefono: form.elements.telefono.value,
            correo: form.elements.correo.value,
            clave: form.elements.clave.value,
            confirmarClave: form.elements.confirmarClave.value,
        };

        const resultado = await Sesion.registrar(datos);
        if (!resultado.ok) {
            mostrarMensaje(caja, resultado.mensaje);
            return;
        }

        await Sesion.iniciar(datos.correo, datos.clave);
        window.location.href = Sesion.rutaInicial('cliente');
    });
}

/* ---------- Botones de reservar servicio desde cualquier página ---------- */
function iniciarBotonesReservar() {
    document.querySelectorAll('[data-servicio]').forEach((enlace) => {
        enlace.addEventListener('click', () => {
            localStorage.setItem(CLAVES.servicioElegido, enlace.dataset.servicio);
        });
    });
}

/* ---------- Formulario Reservar Cita + WhatsApp ---------- */
function iniciarFormReserva() {
    const form = document.getElementById('formReserva');
    if (!form) return;

    const tarjetaForm = document.getElementById('tarjetaForm');
    const confirmacion = document.getElementById('confirmacion');
    const contenedorError = document.getElementById('mensajeError');
    const aviso = contenedorError ? contenedorError.querySelector('.alert') : null;

    // Poblar dinámicamente servicios y barberos activos desde localStorage
    const selectServicio = form.elements.servicio;
    const selectBarbero = form.elements.barbero;

    const serviciosActivos = BaseDatos.leer(CLAVES.servicios).filter((s) => s.estado);
    selectServicio.innerHTML = '<option value="" selected>Seleccionar servicio</option>' +
        serviciosActivos.map((s) => `<option value="${s.id_servicio}">${s.nombre_servicio} — ${formatoCOP(s.precio_base)}</option>`).join('');

    const usuarios = BaseDatos.leer(CLAVES.usuarios);
    const perfiles = BaseDatos.leer(CLAVES.empleadoPerfil);
    const barberosActivos = perfiles
        .map((p) => {
            const u = usuarios.find((usr) => usr.id_usuario === p.id_usuario && usr.estado);
            return u ? { ...p, nombre: u.nombre } : null;
        })
        .filter(Boolean);

    selectBarbero.innerHTML = '<option value="" selected>Seleccionar barbero</option>' +
        barberosActivos.map((b) => `<option value="${b.id_usuario}">${b.nombre} — ${b.especialidad}</option>`).join('');

    function rellenarDatosUsuario() {
        const sesion = Sesion.actual();
        if (!sesion) return;
        const usuario = usuarios.find((u) => u.id_usuario === sesion.id_usuario);
        form.elements.nombre.value = sesion.nombre;
        if (usuario) form.elements.telefono.value = usuario.telefono;
    }

    form.elements.fecha.min = fechaHoy();
    rellenarDatosUsuario();

    const elegido = localStorage.getItem(CLAVES.servicioElegido);
    if (elegido) {
        selectServicio.value = elegido;
        localStorage.removeItem(CLAVES.servicioElegido);
    }

    form.addEventListener('submit', (evento) => {
        evento.preventDefault();
        if (contenedorError) contenedorError.classList.add('d-none');

        const resultado = Citas.crear({
            nombre: form.elements.nombre.value.trim(),
            telefono: form.elements.telefono.value.trim(),
            servicioId: selectServicio.value,
            barberoId: selectBarbero.value,
            fecha: form.elements.fecha.value,
            hora: form.elements.hora.value,
        });

        if (!resultado.ok) {
            if (aviso) {
                aviso.textContent = resultado.mensaje;
                contenedorError.classList.remove('d-none');
            }
            return;
        }
        mostrarConfirmacion(resultado.cita);
    });

    function mostrarConfirmacion(cita) {
        const servicio = BaseDatos.leer(CLAVES.servicios).find((s) => s.id_servicio === cita.id_servicio);
        const barbero = BaseDatos.leer(CLAVES.usuarios).find((u) => u.id_usuario === cita.id_empleado);

        document.getElementById('resServicio').textContent = servicio ? servicio.nombre_servicio : cita.id_servicio;
        document.getElementById('resBarbero').textContent = barbero ? barbero.nombre : cita.id_empleado;
        document.getElementById('resFecha').textContent = cita.fecha_cita;
        document.getElementById('resHora').textContent = formatoHora(cita.hora_cita);
        document.getElementById('resContacto').textContent = cita.telefono;

        const btnWhatsApp = document.getElementById('btnWhatsAppCita');
        if (btnWhatsApp) {
            btnWhatsApp.href = Citas.generarEnlaceWhatsApp(cita);
        }

        tarjetaForm.classList.add('d-none');
        confirmacion.classList.remove('d-none');
    }

    const btnNueva = document.getElementById('btnNueva');
    if (btnNueva) {
        btnNueva.addEventListener('click', () => {
            form.reset();
            rellenarDatosUsuario();
            confirmacion.classList.add('d-none');
            tarjetaForm.classList.remove('d-none');
        });
    }
}

/* ---------- Panel Cliente ---------- */
function iniciarPanelCliente() {
    const contenedorProximas = document.getElementById('listaProximasCitas');
    if (!contenedorProximas) return;

    const sesion = Sesion.actual();
    if (!sesion) return;

    const usuarios = BaseDatos.leer(CLAVES.usuarios);
    const usuarioActual = usuarios.find((u) => u.id_usuario === sesion.id_usuario) || sesion;

    const tituloCliente = document.getElementById('tituloClienteNombre');
    if (tituloCliente) tituloCliente.textContent = usuarioActual.nombre;

    // Llenar formulario de perfil
    const formPerfil = document.getElementById('formPerfil');
    if (formPerfil) {
        formPerfil.elements.nombre.value = usuarioActual.nombre || '';
        formPerfil.elements.telefono.value = usuarioActual.telefono || '';
        formPerfil.elements.correo.value = usuarioActual.email || '';

        formPerfil.addEventListener('submit', (e) => {
            e.preventDefault();
            const lista = BaseDatos.leer(CLAVES.usuarios);
            const idx = lista.findIndex((u) => u.id_usuario === sesion.id_usuario);
            if (idx !== -1) {
                lista[idx].nombre = formPerfil.elements.nombre.value.trim();
                lista[idx].telefono = formPerfil.elements.telefono.value.trim();
                BaseDatos.guardar(CLAVES.usuarios, lista);
                Sesion.guardar(lista[idx]);
                actualizarNavbar();
                if (tituloCliente) tituloCliente.textContent = lista[idx].nombre;
                alert('Perfil actualizado correctamente.');
            }
        });
    }

    function renderCitasCliente() {
        const todas = BaseDatos.leer(CLAVES.citas).filter(
            (c) => c.id_cliente === sesion.id_usuario || c.cliente_nombre.toLowerCase() === sesion.nombre.toLowerCase()
        );
        const servicios = BaseDatos.leer(CLAVES.servicios);
        const todosUsuarios = BaseDatos.leer(CLAVES.usuarios);

        const proximas = todas.filter((c) => c.estado_cita === 'confirmada');
        const historial = todas.filter((c) => c.estado_cita !== 'confirmada');

        if (proximas.length === 0) {
            contenedorProximas.innerHTML = '<p class="text-secondary">No tienes citas próximas programadas.</p>';
        } else {
            contenedorProximas.innerHTML = proximas.map((c) => {
                const srv = servicios.find((s) => s.id_servicio === c.id_servicio);
                const brb = todosUsuarios.find((u) => u.id_usuario === c.id_empleado);
                const linkWa = Citas.generarEnlaceWhatsApp(c);
                return `
                <article class="appointment-card mb-3">
                    <div class="row row-cols-2 row-cols-md-4 g-3">
                        <div class="col"><span class="appointment-label">Servicio</span><span class="appointment-value">${srv ? srv.nombre_servicio : c.id_servicio}</span></div>
                        <div class="col"><span class="appointment-label">Barbero</span><span class="appointment-value">${brb ? brb.nombre : c.id_empleado}</span></div>
                        <div class="col"><span class="appointment-label">Fecha</span><span class="appointment-value">${c.fecha_cita}</span></div>
                        <div class="col"><span class="appointment-label">Hora</span><span class="appointment-value">${formatoHora(c.hora_cita)}</span></div>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2 mt-3">
                        <span class="badge badge-confirmed">Confirmada</span>
                        <a href="${linkWa}" target="_blank" class="btn btn-sm btn-success"><i class="bi bi-whatsapp me-1"></i>Notificar WhatsApp</a>
                        <button type="button" class="btn btn-sm btn-cancel" onclick="cancelarCitaCliente('${c.id_cita}')">Cancelar</button>
                    </div>
                </article>`;
            }).join('');
        }

        const contenedorHistorial = document.getElementById('listaHistorialCitas');
        if (contenedorHistorial) {
            if (historial.length === 0) {
                contenedorHistorial.innerHTML = '<p class="text-secondary">Aún no tienes citas en tu historial.</p>';
            } else {
                contenedorHistorial.innerHTML = historial.map((c) => {
                    const srv = servicios.find((s) => s.id_servicio === c.id_servicio);
                    const brb = todosUsuarios.find((u) => u.id_usuario === c.id_empleado);
                    const badgeClass = c.estado_cita === 'completada' ? 'badge-done' : 'badge-cancelled';
                    const textoEstado = c.estado_cita === 'completada' ? 'Completada' : 'Cancelada';
                    return `
                    <article class="appointment-card mb-3">
                        <div class="row row-cols-2 row-cols-md-4 g-3">
                            <div class="col"><span class="appointment-label">Servicio</span><span class="appointment-value">${srv ? srv.nombre_servicio : c.id_servicio}</span></div>
                            <div class="col"><span class="appointment-label">Barbero</span><span class="appointment-value">${brb ? brb.nombre : c.id_empleado}</span></div>
                            <div class="col"><span class="appointment-label">Fecha</span><span class="appointment-value">${c.fecha_cita}</span></div>
                            <div class="col"><span class="appointment-label">Hora</span><span class="appointment-value">${formatoHora(c.hora_cita)}</span></div>
                        </div>
                        <div class="mt-3"><span class="badge ${badgeClass}">${textoEstado}</span></div>
                    </article>`;
                }).join('');
            }
        }
    }

    window.cancelarCitaCliente = function (idCita) {
        if (!confirm('¿Deseas cancelar esta cita?')) return;
        const citas = BaseDatos.leer(CLAVES.citas);
        const idx = citas.findIndex((c) => c.id_cita === idCita);
        if (idx !== -1) {
            citas[idx].estado_cita = 'cancelada';
            BaseDatos.guardar(CLAVES.citas, citas);
            renderCitasCliente();
        }
    };

    renderCitasCliente();
}

/* ---------- Panel Barbero ---------- */
function iniciarPanelBarbero() {
    const tablaAgenda = document.getElementById('tablaAgendaBarbero');
    if (!tablaAgenda) return;

    const sesion = Sesion.actual();
    if (!sesion) return;

    const tituloBarbero = document.getElementById('tituloBarberoNombre');
    if (tituloBarbero) tituloBarbero.textContent = sesion.nombre;

    const perfil = BaseDatos.leer(CLAVES.empleadoPerfil).find((p) => p.id_usuario === sesion.id_usuario);
    const espEl = document.getElementById('barberoEspecialidad');
    if (espEl && perfil) espEl.textContent = perfil.especialidad;

    function renderAgendaBarbero() {
        const misCitas = BaseDatos.leer(CLAVES.citas).filter((c) => c.id_empleado === sesion.id_usuario);
        const servicios = BaseDatos.leer(CLAVES.servicios);

        const activas = misCitas.filter((c) => c.estado_cita === 'confirmada').length;
        const completadas = misCitas.filter((c) => c.estado_cita === 'completada').length;

        const statActivas = document.getElementById('statBarberoActivas');
        const statComp = document.getElementById('statBarberoCompletadas');
        if (statActivas) statActivas.textContent = activas;
        if (statComp) statComp.textContent = completadas;

        if (misCitas.length === 0) {
            tablaAgenda.innerHTML = '<tr><td colspan="6" class="text-center text-secondary py-4">No tienes citas asignadas.</td></tr>';
            return;
        }

        tablaAgenda.innerHTML = misCitas.map((c) => {
            const srv = servicios.find((s) => s.id_servicio === c.id_servicio);
            let badge = '<span class="badge badge-confirmed">Confirmada</span>';
            if (c.estado_cita === 'completada') badge = '<span class="badge badge-done">Completada</span>';
            if (c.estado_cita === 'cancelada') badge = '<span class="badge badge-cancelled">Cancelada</span>';

            const linkWa = Citas.generarEnlaceWhatsApp(c);
            const acciones = c.estado_cita === 'confirmada'
                ? `<div class="d-flex flex-wrap gap-2">
                    <button class="action-link action-done" onclick="completarCitaBarbero('${c.id_cita}')">Completar y Cobrar</button>
                    <a href="${linkWa}" target="_blank" class="action-link action-confirm">WhatsApp</a>
                    <button class="action-link action-cancel" onclick="cancelarCitaBarbero('${c.id_cita}')">Cancelar</button>
                   </div>`
                : '<span class="cell-dim">Sin acciones</span>';

            return `
            <tr>
                <td class="cell-name">${c.cliente_nombre}</td>
                <td class="cell-muted">${c.telefono || '—'}</td>
                <td>${srv ? srv.nombre_servicio : c.id_servicio}</td>
                <td class="cell-muted">${c.fecha_cita} — ${formatoHora(c.hora_cita)}</td>
                <td>${badge}</td>
                <td>${acciones}</td>
            </tr>`;
        }).join('');
    }

    window.completarCitaBarbero = function (idCita) {
        Citas.completarYFacturar(idCita, 'Efectivo');
        renderAgendaBarbero();
    };

    window.cancelarCitaBarbero = function (idCita) {
        const citas = BaseDatos.leer(CLAVES.citas);
        const idx = citas.findIndex((c) => c.id_cita === idCita);
        if (idx !== -1) {
            citas[idx].estado_cita = 'cancelada';
            BaseDatos.guardar(CLAVES.citas, citas);
            renderAgendaBarbero();
        }
    };

    renderAgendaBarbero();
}

/* ---------- Arranque ---------- */
actualizarNavbar();
protegerPagina();
iniciarFormLogin();
iniciarFormRegistro();
iniciarBotonesReservar();
iniciarFormReserva();
iniciarPanelCliente();
iniciarPanelBarbero();
5. js/admin.js (Reemplazar todo — conecta todo el Panel de Administración con las 10 tablas 3FN)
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