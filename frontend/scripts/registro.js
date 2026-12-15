// registro.js — Maneja el formulario de creación de cuenta.
// Requiere api.js cargado antes.

document.addEventListener('DOMContentLoaded', () => {
    const form      = document.getElementById('formRegistro');
    const mensaje   = document.getElementById('mensajeError');

    if (!form) return;

    const inputFechaNacimiento = document.getElementById('fechaNacimiento');
    const hoy = new Date();
    const fechaLimite = new Date(hoy.getFullYear() - 10, hoy.getMonth(), hoy.getDate() - 1);
    const fechaLimiteNacimiento = [
        fechaLimite.getFullYear(),
        String(fechaLimite.getMonth() + 1).padStart(2, '0'),
        String(fechaLimite.getDate()).padStart(2, '0')
    ].join('-');
    inputFechaNacimiento.max = fechaLimiteNacimiento;

    const inputDocumento = document.getElementById('numDocumento');
    const inputTelefono = document.getElementById('telefono');
    [inputDocumento, inputTelefono].forEach((input) => {
        input.addEventListener('input', () => {
            input.value = input.value.replace(/[^0-9]/g, '');
        });
    });

    form.querySelectorAll('[data-password-target]').forEach((boton) => {
        const input = document.getElementById(boton.dataset.passwordTarget);
        const icono = boton.querySelector('i');
        if (!input || !icono) return;

        boton.addEventListener('click', () => {
            const mostrar = input.type === 'password';
            input.type = mostrar ? 'text' : 'password';
            boton.setAttribute('aria-pressed', String(mostrar));
            const etiqueta = boton.dataset.passwordTarget === 'confirmarContrasena'
                ? (mostrar ? 'Ocultar contraseña de confirmación' : 'Mostrar contraseña de confirmación')
                : (mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
            boton.setAttribute('aria-label', etiqueta);
            boton.title = etiqueta;
            icono.classList.toggle('fa-eye', !mostrar);
            icono.classList.toggle('fa-eye-slash', mostrar);
        });
    });

    function mostrarError(texto) {
        if (!mensaje) return;
        mensaje.textContent = texto;
        mensaje.hidden = false;
        mensaje.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function ocultarError() {
        if (!mensaje) return;
        mensaje.hidden = true;
        mensaje.textContent = '';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        ocultarError();

        const nombre             = document.getElementById('nombre').value.trim().replace(/\s+/g, ' ');
        const apellido           = document.getElementById('apellido').value.trim().replace(/\s+/g, ' ');
        const tipoDocumento      = document.getElementById('tipoDocumento').value;
        const numDocumento       = document.getElementById('numDocumento').value.trim();
        const fechaNacimiento    = document.getElementById('fechaNacimiento').value;
        const telefono           = document.getElementById('telefono').value.trim();
        const correo             = document.getElementById('correo').value.trim();
        const direccion          = document.getElementById('direccion').value.trim().replace(/\s+/g, ' ');
        const ciudad             = document.getElementById('ciudad').value.trim().replace(/\s+/g, ' ');
        const contrasena         = document.getElementById('contrasena').value;
        const confirmar          = document.getElementById('confirmarContrasena').value;
        const aceptaDatos        = document.getElementById('aceptaDatos').checked;
        const patronNombre       = /^[\p{L}]+(?:[ '\u2019-][\p{L}]+)*$/u;
        const patronCiudad       = /^[\p{L}]+(?:[ .'\u2019-][\p{L}]+)*\.?$/u;
        const patronDireccion    = /^[\p{L}\p{N}][\p{L}\p{N}\s.,#°ºª/-]*$/u;
        const emailValido        = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);

        if (!nombre || !patronNombre.test(nombre) || nombre.length > 100) {
            return mostrarError('El nombre debe contener solo letras, espacios, apóstrofes o guiones (máximo 100 caracteres).');
        }
        if (!apellido || !patronNombre.test(apellido) || apellido.length > 100) {
            return mostrarError('El apellido debe contener solo letras, espacios, apóstrofes o guiones (máximo 100 caracteres).');
        }
        if (!tipoDocumento) {
            return mostrarError('Selecciona un tipo de documento.');
        }
        if (!/^[0-9]{5,20}$/.test(numDocumento)) {
            return mostrarError('El documento debe tener entre 5 y 20 dígitos, sin espacios ni signos.');
        }
        const partesFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaNacimiento);
        const fechaNacimientoDate = partesFecha
            ? new Date(`${fechaNacimiento}T00:00:00`)
            : null;
        const fechaNacimientoValida = fechaNacimientoDate &&
            fechaNacimientoDate.getFullYear() === Number(partesFecha[1]) &&
            fechaNacimientoDate.getMonth() + 1 === Number(partesFecha[2]) &&
            fechaNacimientoDate.getDate() === Number(partesFecha[3]);
        if (!fechaNacimientoValida) {
            return mostrarError('Ingresa tu fecha de nacimiento.');
        }
        if (fechaNacimiento > fechaLimiteNacimiento) {
            return mostrarError('Debes ser mayor de 10 años para crear una cuenta.');
        }
        if (!/^[0-9]{7,15}$/.test(telefono)) {
            return mostrarError('El teléfono debe tener entre 7 y 15 dígitos, sin espacios ni signos.');
        }
        if (!emailValido || correo.length > 100) {
            return mostrarError('Ingresa un correo electrónico válido de máximo 100 caracteres.');
        }
        if (direccion.length < 5 || direccion.length > 150 || !patronDireccion.test(direccion)) {
            return mostrarError('Ingresa una dirección válida de 5 a 150 caracteres.');
        }
        if (ciudad.length < 2 || ciudad.length > 60 || !patronCiudad.test(ciudad)) {
            return mostrarError('Ingresa una ciudad válida de 2 a 60 caracteres.');
        }
        if (contrasena.length < 8) {
            return mostrarError('La contraseña debe tener al menos 8 caracteres.');
        }
        if (new TextEncoder().encode(contrasena).length > 72) {
            return mostrarError('La contraseña no puede superar los 72 bytes.');
        }
        if (!/[a-z]/.test(contrasena) || !/[A-Z]/.test(contrasena) || !/[0-9]/.test(contrasena) || !/[^A-Za-z0-9]/.test(contrasena)) {
            return mostrarError('La contraseña debe incluir mayúscula, minúscula, número y símbolo.');
        }
        if (contrasena !== confirmar) {
            return mostrarError('Las contraseñas no coinciden.');
        }
        if (!aceptaDatos) {
            return mostrarError('Debes aceptar el tratamiento de tus datos personales.');
        }

        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = 'Creando cuenta...';

        try {
            await Api.post('/api/registro', {
                nombre,
                apellido,
                tipo_documento: tipoDocumento,
                num_documento: numDocumento,
                telefono,
                correo,
                direccion,
                ciudad,
                fecha_nacimiento: fechaNacimiento,
                contrasena
            });

            // Registro exitoso → mostrar confirmación temporal al volver al login.
            sessionStorage.setItem('bv_registro_ok', '1');
            window.location.href = 'inicio-sesion.html';

        } catch (error) {
            mostrarError(error.message || 'Ocurrió un error al crear la cuenta. Intenta de nuevo.');
            btn.disabled = false;
            btn.textContent = 'Crear cuenta';
        }
    });
});
