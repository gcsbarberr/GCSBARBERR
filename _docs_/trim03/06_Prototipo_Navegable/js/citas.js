/* =========================================================
   VIKINGOS MASTER - citas.js
   Lógica de agendamiento y notificaciones WhatsApp (3FN)
   ========================================================= */

function formatoHora(hora) {
    if (!hora) return '';
    const partes = hora.split(':');
    const h = Number(partes[0]);
    const sufijo = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + partes[1] + ' ' + sufijo;
}

const Citas = {
    horarioOcupado(idEmpleado, fecha, hora, ignorarIdCita = null) {
        return BaseDatos.leer(CLAVES.citas).some((c) =>
            c.id_cita !== ignorarIdCita &&
            c.id_empleado === idEmpleado &&
            c.fecha_cita === fecha &&
            c.hora_cita === hora &&
            c.estado_cita !== 'cancelada'
        );
    },

    crear(datos) {
        if (datos.fecha < fechaHoy()) {
            return { ok: false, mensaje: 'La fecha no puede ser anterior a hoy.' };
        }
        if (this.horarioOcupado(datos.barberoId, datos.fecha, datos.hora)) {
            return { ok: false, mensaje: 'Ese barbero ya tiene una cita a esa hora. Elige otra hora u otro barbero.' };
        }

        const sesion = Sesion.actual();
        const cita = {
            id_cita: 'c' + Date.now(),
            id_cliente: sesion ? sesion.id_usuario : null,
            cliente_nombre: datos.nombre,
            telefono: datos.telefono,
            id_servicio: datos.servicioId,
            id_empleado: datos.barberoId,
            fecha_cita: datos.fecha,
            hora_cita: datos.hora,
            estado_cita: 'confirmada',
        };

        const citas = BaseDatos.leer(CLAVES.citas);
        citas.push(cita);
        BaseDatos.guardar(CLAVES.citas, citas);

        // Registrar recordatorio pendiente/enviado (tabla recordatorio 3FN)
        const recordatorios = BaseDatos.leer(CLAVES.recordatorios);
        recordatorios.push({
            id_recordatorio: 'r' + Date.now(),
            id_cita: cita.id_cita,
            canal: 'WhatsApp',
            fecha_envio: fechaHoy(),
            estado_envio: 'generado',
        });
        BaseDatos.guardar(CLAVES.recordatorios, recordatorios);

        return { ok: true, cita };
    },

    generarEnlaceWhatsApp(cita) {
        const servicios = BaseDatos.leer(CLAVES.servicios);
        const usuarios = BaseDatos.leer(CLAVES.usuarios);

        const servicio = servicios.find((s) => s.id_servicio === cita.id_servicio);
        const barbero = usuarios.find((u) => u.id_usuario === cita.id_empleado);

        const nombreServicio = servicio ? servicio.nombre_servicio : cita.id_servicio;
        const precioServicio = servicio ? formatoCOP(servicio.precio_base) : '';
        const nombreBarbero = barbero ? barbero.nombre : cita.id_empleado;

        const mensaje =
            `¡Hola Vikingos Master! Confirmo mi reserva:\n` +
            `• Cliente: ${cita.cliente_nombre}\n` +
            `• Servicio: ${nombreServicio} (${precioServicio})\n` +
            `• Barbero: ${nombreBarbero}\n` +
            `• Fecha: ${cita.fecha_cita}\n` +
            `• Hora: ${formatoHora(cita.hora_cita)}\n` +
            `• Teléfono: ${cita.telefono}\n` +
            `Dirección: C. 69 Sur, Bosa Carbonel, Bogotá.`;

        return `https://wa.me/${WHATSAPP_BARBERIA}?text=${encodeURIComponent(mensaje)}`;
    },

    completarYFacturar(idCita, metodoPago = 'Efectivo') {
        const citas = BaseDatos.leer(CLAVES.citas);
        const idx = citas.findIndex((c) => c.id_cita === idCita);
        if (idx === -1) return false;

        citas[idx].estado_cita = 'completada';
        BaseDatos.guardar(CLAVES.citas, citas);

        const cita = citas[idx];
        const servicio = BaseDatos.leer(CLAVES.servicios).find((s) => s.id_servicio === cita.id_servicio);
        const precio = servicio ? Number(servicio.precio_base) : 0;

        // Evitar duplicar venta si ya se facturó esa cita
        const ventas = BaseDatos.leer(CLAVES.ventas);
        if (!ventas.some((v) => v.id_cita === idCita)) {
            const idVenta = 'v' + Date.now();
            ventas.push({
                id_venta: idVenta,
                id_cita: idCita,
                cliente_nombre: cita.cliente_nombre,
                id_empleado: cita.id_empleado,
                total_venta: 0,
                estado_venta: 'activa',
                fecha_venta: fechaHoy(),
            });
            BaseDatos.guardar(CLAVES.ventas, ventas);

            const detServ = BaseDatos.leer(CLAVES.detalleServicio);
            detServ.push({
                id_venta: idVenta,
                id_servicio: cita.id_servicio,
                precio_aplicado: precio,
            });
            BaseDatos.guardar(CLAVES.detalleServicio, detServ);

            BaseDatos.recalcularTotalVenta(idVenta);

            const pagos = BaseDatos.leer(CLAVES.pagos);
            pagos.push({
                id_pago: 'p' + Date.now(),
                id_venta: idVenta,
                monto: precio,
                metodo_pago: metodoPago,
                numero_comprobante: 'VM-' + String(pagos.length + 1).padStart(3, '0'),
                fecha_pago: fechaHoy(),
            });
            BaseDatos.guardar(CLAVES.pagos, pagos);
        }
        return true;
    },
};