/* =========================================================
   VIKINGOS MASTER - sesion.js
   Autenticación, Roles y Seguridad SHA-256
   ========================================================= */

function fechaHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
}

const Sesion = {
    actual() {
        return JSON.parse(localStorage.getItem(CLAVES.sesion));
    },

    guardar(usuario) {
        const datos = {
            id_usuario: usuario.id_usuario,
            nombre: usuario.nombre,
            email: usuario.email,
            rol: usuario.rol,
        };
        localStorage.setItem(CLAVES.sesion, JSON.stringify(datos));
    },

    cerrar() {
        localStorage.removeItem(CLAVES.sesion);
    },

    async iniciar(correo, clave) {
        const correoLimpio = correo.trim().toLowerCase();
        const usuarios = BaseDatos.leer(CLAVES.usuarios);
        const usuario = usuarios.find((u) => u.email.toLowerCase() === correoLimpio);

        if (!usuario) {
            return { ok: false, mensaje: 'Correo o contraseña incorrectos.' };
        }
        if (!usuario.estado) {
            return { ok: false, mensaje: 'Tu cuenta está inactiva. Comunícate con la barbería.' };
        }

        const hashIngresado = await generarHashSHA256(clave);
        if (usuario.password_hash !== hashIngresado) {
            return { ok: false, mensaje: 'Correo o contraseña incorrectos.' };
        }

        this.guardar(usuario);
        return { ok: true, usuario };
    },

    async registrar(datos) {
        const correoLimpio = datos.correo.trim().toLowerCase();

        if (datos.clave !== datos.confirmarClave) {
            return { ok: false, mensaje: 'Las contraseñas no coinciden.' };
        }

        const usuarios = BaseDatos.leer(CLAVES.usuarios);
        if (usuarios.some((u) => u.email.toLowerCase() === correoLimpio)) {
            return { ok: false, mensaje: 'Ya existe una cuenta con ese correo.' };
        }

        const passwordHash = await generarHashSHA256(datos.clave);
        const rolAsignado = datos.rol || 'cliente';

        const usuario = {
            id_usuario: 'u' + Date.now(),
            nombre: datos.nombre.trim(),
            email: correoLimpio,
            telefono: datos.telefono.trim(),
            rol: rolAsignado,
            estado: true,
            fecha_registro: fechaHoy(),
            password_hash: passwordHash,
        };

        usuarios.push(usuario);
        BaseDatos.guardar(CLAVES.usuarios, usuarios);

        if (rolAsignado === 'barbero') {
            const perfiles = BaseDatos.leer(CLAVES.empleadoPerfil);
            perfiles.push({
                id_usuario: usuario.id_usuario,
                especialidad: datos.especialidad || 'Barbería General',
                experiencia: Number(datos.experiencia || 1),
                fecha_ingreso: fechaHoy(),
            });
            BaseDatos.guardar(CLAVES.empleadoPerfil, perfiles);
        }

        return { ok: true, usuario };
    },

    rutaInicial(rol) {
        if (rol === 'admin') return 'admin.html';
        if (rol === 'barbero') return 'barbero.html';
        if (rol === 'cliente') return 'cliente.html';
        return 'index.html';
    },

    proteger(rolRequerido) {
        const sesion = this.actual();
        if (!sesion) {
            window.location.href = 'login.html';
            return false;
        }
        if (sesion.rol !== rolRequerido) {
            window.location.href = this.rutaInicial(sesion.rol);
            return false;
        }
        return true;
    },
};