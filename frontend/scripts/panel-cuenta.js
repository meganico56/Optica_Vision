// panel-cuenta.js  Mi cuenta para administradores y empleados
// sus propias compras citas y recetas igual que en el panel del cliente
// Requiere api.js y sesion.js Se carga en panel-admin.html y panel-empleado.html

(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

    const usuario = window.Sesion && window.Sesion.usuario();
    const ID = Number(usuario && usuario.id);
    if (!Number.isInteger(ID) || ID <= 0) return;

    // ---------- Ayudas ----------
    function fechaCorta(texto) {
        return texto ? String(texto).slice(0, 10).split('-').reverse().join('/') : '–';
    }

    function hoy() {
        const d = new Date();
        const dos = (n) => String(n).padStart(2, '0');
        return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
    }

    function clonar(idPlantilla) {
        return $(idPlantilla).content.firstElementChild.cloneNode(true);
    }

    function mensajeVacio(contenedor, texto) {
        contenedor.innerHTML = '<p class="page-subtitle">' + BV.escapar(texto) + '</p>';
    }

    function medida(campo, valor) {
        if (valor === null || valor === undefined || valor === '') return '–';
        const n = Number(valor);
        if (Number.isNaN(n)) return String(valor);
        if (campo === 'eje') return n + '°';
        return (n > 0 ? '+' : '') + n.toFixed(2);
    }

    // ---------- Mis compras ----------
    const CLASE_VENTA = { Pagada: 'completada', Pendiente: 'pendiente', Anulada: 'anulada' };

    function tarjetaCompra(venta, detalles, pedido, errorDetalle) {
        const tarjeta = clonar('tplMiCompra');
        tarjeta.querySelector('.order-id').textContent = 'Compra #' + venta.codigo_venta;
        tarjeta.querySelector('.order-date').textContent = fechaCorta(venta.fecha);

        const estado = tarjeta.querySelector('.order-status');
        estado.textContent = venta.estado;
        estado.classList.add(CLASE_VENTA[venta.estado] || 'pendiente');

        tarjeta.querySelector('.total-amount').textContent = BV.moneda(venta.total);

        const lista = tarjeta.querySelector('.order-products');
        lista.innerHTML = errorDetalle
            ? '<p class="page-subtitle">' + BV.escapar(errorDetalle) + '</p>'
            : detalles.length
            ? detalles.map((d) =>
                '<div class="order-product">' +
                '<img src="../imagenes/productos/' + BV.escapar(d.imagen) + '" alt="' + BV.escapar(d.nombre) + '">' +
                '<div class="product-details"><h4>' + BV.escapar(d.nombre) + '</h4>' +
                '<p>Cantidad: ' + d.cantidad + ' · ' + BV.moneda(d.precio_unitario) + ' c/u</p>' +
                '<p class="price">' + BV.moneda(d.subtotal) + '</p></div></div>').join('')
            : '<p class="page-subtitle">Sin detalle de productos.</p>';
        lista.hidden = true;

        if (pedido) {
            const lab = document.createElement('p');
            lab.className = 'page-subtitle';
            lab.textContent = 'Lentes: ' + pedido.estado + ' · Fecha prometida: ' + fechaCorta(pedido.fecha_promesa);
            lista.after(lab);
        }

        const boton = tarjeta.querySelector('[data-accion="detalle"]');
        boton.addEventListener('click', () => {
            lista.hidden = !lista.hidden;
            boton.textContent = lista.hidden ? 'Ver detalle' : 'Ocultar detalle';
        });
        return tarjeta;
    }

    async function cargarMisCompras() {
        const lista = $('listaMisCompras');
        try {
            const ventas = await Api.get('/api/ventas', { id_cliente: ID });
            const [resultadoPedidos, ...resultadosDetalles] = await Promise.allSettled([
                Api.get('/api/pedidos', { id_cliente: ID }),
                ...ventas.map((v) => Api.get('/api/ventas/' + v.codigo_venta + '/detalles'))
            ]);
            const pedidos = resultadoPedidos.status === 'fulfilled' ? resultadoPedidos.value : [];

            lista.innerHTML = '';
            ventas.forEach((v, i) => {
                const pedido = pedidos.find((p) => p.id_venta === v.codigo_venta);
                const detalle = resultadosDetalles[i];
                lista.appendChild(tarjetaCompra(
                    v,
                    detalle.status === 'fulfilled' ? detalle.value : [],
                    pedido,
                    detalle.status === 'rejected' ? 'No se pudieron cargar los productos de esta compra.' : ''
                ));
            });
            if (ventas.length === 0) mensajeVacio(lista, 'Aún no tienes compras.');
        } catch (e) {
            mensajeVacio(lista, e.message);
        }
    }

    // ---------- Mis citas ----------
    const CLASE_CITA = {
        'Programada': 'programada', 'Confirmada': 'confirmada', 'Completada': 'completada',
        'Cancelada': 'cancelada', 'No asistio': 'no-asistio'
    };

    function tarjetaCita(cita) {
        const tarjeta = clonar('tplMiCita');
        const [anio, mes, dia] = cita.fecha_hora.slice(0, 10).split('-');

        tarjeta.querySelector('.date-day').textContent = dia;
        tarjeta.querySelector('.date-month').textContent = MESES[Number(mes) - 1];
        tarjeta.querySelector('.date-year').textContent = anio;
        tarjeta.querySelector('h4').textContent = cita.motivo;
        tarjeta.querySelector('.cita-hora span').textContent = cita.fecha_hora.slice(11, 16);
        tarjeta.querySelector('.cita-atiende span').textContent = cita.atiende || 'Por asignar';

        const estado = tarjeta.querySelector('.appointment-status');
        estado.textContent = cita.estado;
        estado.classList.add(CLASE_CITA[cita.estado] || 'programada');

        const activa = (cita.estado === 'Programada' || cita.estado === 'Confirmada') &&
            cita.fecha_hora.slice(0, 10) >= hoy();
        const boton = tarjeta.querySelector('[data-accion="cancelar"]');

        if (activa) {
            boton.addEventListener('click', async () => {
                if (!window.confirm('¿Seguro que quieres cancelar esta cita?')) return;
                boton.disabled = true;
                try {
                    await Api.put('/api/citas/' + cita.id_cita, { estado: 'Cancelada' });
                    cargarMisCitas();
                } catch (e) {
                    window.alert(e.message);
                    boton.disabled = false;
                }
            });
        } else {
            boton.remove();
            tarjeta.classList.add('inactiva');
        }
        return tarjeta;
    }

    async function cargarMisCitas() {
        const lista = $('listaMisCitas');
        try {
            const citas = await Api.get('/api/citas', { id_cliente: ID });
            lista.innerHTML = '';
            citas.forEach((c) => lista.appendChild(tarjetaCita(c)));
            if (citas.length === 0) mensajeVacio(lista, 'Aún no tienes citas.');
        } catch (e) {
            mensajeVacio(lista, e.message);
        }
    }

    // ---------- Mis recetas ----------
    function tarjetaReceta(r) {
        const tarjeta = clonar('tplMiReceta');
        const vigente = r.fecha_vencimiento >= hoy();

        tarjeta.querySelector('h4').textContent = 'Fórmula #' + r.id_receta + ' · ' + r.tipo_receta;
        tarjeta.querySelector('.rec-emision').textContent = 'Emitida: ' + fechaCorta(r.fecha_emision);
        tarjeta.querySelector('.rec-vence').textContent = 'Vence: ' + fechaCorta(r.fecha_vencimiento);

        const estado = tarjeta.querySelector('.prescription-status');
        estado.textContent = vigente ? 'Vigente' : 'Vencida';
        estado.classList.add(vigente ? 'vigente' : 'vencida');

        ['od', 'oi'].forEach((ojo) => {
            ['esfera', 'cilindro', 'eje', 'adicion'].forEach((campo) => {
                tarjeta.querySelector('[data-ojo="' + ojo + '"] [data-campo="' + campo + '"]').textContent =
                    medida(campo, r[ojo + '_' + campo]);
            });
        });

        const extras = [];
        if (r.diagnostico) extras.push('Diagnóstico: ' + r.diagnostico);
        if (r.distancia_pupilar) extras.push('Distancia pupilar: ' + r.distancia_pupilar + ' mm');
        if (r.nombre_optometra_externo) extras.push('Optómetra: ' + r.nombre_optometra_externo);
        if (r.entidad_examinadora) extras.push('Entidad: ' + r.entidad_examinadora);
        if (r.observaciones) extras.push('Observaciones: ' + r.observaciones);
        tarjeta.querySelector('.rec-extra').textContent = extras.join(' · ');
        return tarjeta;
    }

    async function cargarMisRecetas() {
        const lista = $('listaMisRecetas');
        try {
            const recetas = await Api.get('/api/recetas', { id_cliente: ID });
            recetas.sort((a, b) => {
                const vigenteA = a.fecha_vencimiento >= hoy();
                const vigenteB = b.fecha_vencimiento >= hoy();
                if (vigenteA !== vigenteB) return vigenteB - vigenteA;
                return String(b.fecha_emision).localeCompare(String(a.fecha_emision));
            });
            lista.innerHTML = '';
            recetas.forEach((r) => lista.appendChild(tarjetaReceta(r)));
            if (recetas.length === 0) mensajeVacio(lista, 'Aún no tienes fórmulas registradas.');
        } catch (e) {
            mensajeVacio(lista, e.message);
        }
    }

    // Se carga cada vez que se entra a la sección
    if (window.PanelNav && typeof window.PanelNav.alCambiar === 'function') {
        window.PanelNav.alCambiar((seccion) => {
            if (seccion === 'mis-compras') cargarMisCompras();
            else if (seccion === 'mis-citas') cargarMisCitas();
            else if (seccion === 'mis-recetas') cargarMisRecetas();
        });
    }
})();