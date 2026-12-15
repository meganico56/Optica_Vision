

document.addEventListener('DOMContentLoaded', function () {
    // Comprar exige cuenta. Sesion.irALogin() recuerda esta página para volver después.
    if (!Sesion.estaLogueado()) {
        Sesion.irALogin();
        return;
    }

    const compra = Carrito.compraActual();
    if (!compra || !compra.items || compra.items.length === 0) {
        location.replace('catalogo.html');
        return;
    }

    const form = document.getElementById('purchaseForm');
    const confirmation = document.getElementById('confirmation');
    const tieneFormulaRadios = document.getElementsByName('tieneFormula');
    const prescriptionBlock = document.getElementById('prescriptionBlock');
    const formulaFile = document.getElementById('formulaFile');
    const formulaFileName = document.getElementById('formulaFileName');
    const nombreInput = document.getElementById('nombre');
    const documentoInput = document.getElementById('documento');
    const telefonoInput = document.getElementById('telefono');
    const botonEnviar = form.querySelector('.submit-btn');
    const departamentoSelect = document.getElementById('departamento');
    const ciudadSelect = document.getElementById('ciudad');
    const ciudadOtraField = document.getElementById('ciudadOtraField');
    const ciudadOtraInput = document.getElementById('ciudadOtra');
    const localidades = window.LocalidadesColombia;
    const purchaseError = document.getElementById('purchaseError');

    function mostrarErrorFormulario(texto) {
        purchaseError.textContent = texto;
        purchaseError.hidden = false;
        purchaseError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function ocultarErrorFormulario() {
        purchaseError.textContent = '';
        purchaseError.hidden = true;
    }

    function mensajeValidacion(campo) {
        if (campo.validity.valueMissing) return 'Completa este campo obligatorio.';
        if (campo.validity.typeMismatch) return 'Ingresa un valor con formato válido.';
        if (campo.validity.patternMismatch && campo.title) return campo.title;
        return 'Revisa el valor ingresado e inténtalo de nuevo.';
    }

    function agregarOpcion(select, texto, valor, deshabilitada) {
        const opcion = document.createElement('option');
        opcion.textContent = texto;
        opcion.value = valor;
        opcion.disabled = Boolean(deshabilitada);
        select.appendChild(opcion);
    }

    function cargarCiudades(departamento) {
        ciudadSelect.innerHTML = '';
        agregarOpcion(
            ciudadSelect,
            departamento ? 'Selecciona una ciudad' : 'Primero selecciona un departamento',
            '',
            true
        );

        const ciudades = localidades[departamento] || [];
        ciudades.forEach((ciudad) => agregarOpcion(ciudadSelect, ciudad, ciudad));
        if (departamento) {
            agregarOpcion(ciudadSelect, 'Otra ciudad...', '__otra__');
        }

        ciudadSelect.disabled = !departamento;
        ciudadSelect.value = '';
        ciudadOtraInput.value = '';
        ciudadOtraInput.required = false;
        ciudadOtraField.hidden = true;
    }

    Object.keys(localidades).forEach((departamento) => {
        agregarOpcion(departamentoSelect, departamento, departamento);
    });

    departamentoSelect.addEventListener('change', function () {
        cargarCiudades(this.value);
    });

    ciudadSelect.addEventListener('change', function () {
        const esOtraCiudad = this.value === '__otra__';
        ciudadOtraField.hidden = !esOtraCiudad;
        ciudadOtraInput.required = esOtraCiudad;
        if (!esOtraCiudad) {
            ciudadOtraInput.value = '';
        }
    });

    function normalizarUbicacion(valor) {
        return String(valor || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('es-CO')
            .trim();
    }

    function seleccionarCiudadPerfil(ciudadPerfil, departamentoPerfil) {
        const ciudadNormalizada = normalizarUbicacion(ciudadPerfil);
        if (!ciudadNormalizada) return;

        const departamentos = Object.entries(localidades);
        const departamentoEncontrado = departamentos.find(([nombre, ciudades]) =>
            (departamentoPerfil && normalizarUbicacion(nombre) === normalizarUbicacion(departamentoPerfil)) ||
            ciudades.some((ciudad) => normalizarUbicacion(ciudad) === ciudadNormalizada)
        );

        if (!departamentoEncontrado) return;

        departamentoSelect.value = departamentoEncontrado[0];
        cargarCiudades(departamentoEncontrado[0]);
        const ciudadEncontrada = departamentoEncontrado[1].find(
            (ciudad) => normalizarUbicacion(ciudad) === ciudadNormalizada
        );
        if (ciudadEncontrada) {
            ciudadSelect.value = ciudadEncontrada;
        } else {
            ciudadSelect.value = '__otra__';
            ciudadOtraField.hidden = false;
            ciudadOtraInput.required = true;
            ciudadOtraInput.value = String(ciudadPerfil).slice(0, ciudadOtraInput.maxLength);
        }
    }

    function restringirCaracteres(campo, caracteresNoPermitidos) {
        campo.addEventListener('input', function () {
            const cursor = this.selectionStart;
            const textoAntesDelCursor = this.value.slice(0, cursor);
            this.value = this.value
                .replace(caracteresNoPermitidos, '')
                .slice(0, this.maxLength);
            const cursorAjustado = textoAntesDelCursor
                .replace(caracteresNoPermitidos, '')
                .slice(0, this.maxLength)
                .length;
            this.setSelectionRange(cursorAjustado, cursorAjustado);
        });
    }

    restringirCaracteres(nombreInput, /[^A-Za-zÁÉÍÓÚÜáéíóúüÑñ ]/g);
    restringirCaracteres(documentoInput, /[^0-9]/g);
    restringirCaracteres(telefonoInput, /[^0-9]/g);

    // ---------- Resumen del pedido (antes estaba fijo en el HTML) ----------
    const items = compra.items;
    const idProductoOrigen = items[0] && items[0].id;
    const urlVolver = idProductoOrigen
        ? 'visualizador-producto.html?id=' + encodeURIComponent(idProductoOrigen)
        : 'catalogo.html';
    document.querySelectorAll('[data-return-to-product]').forEach((link) => {
        link.href = urlVolver;
    });

    const unico = items.length === 1;

    function poner(id, texto) {
        const el = document.getElementById(id);
        if (el) el.textContent = texto;
    }

    const resumenItems = document.getElementById('summaryItems');
    const resumenName = document.getElementById('summaryName');
    const resumenDesc = document.getElementById('summaryDesc');
    const resumenEstado = document.getElementById('summaryProductStatus');
    const imagen = document.getElementById('summaryImage');
    let sincronizacionValida = false;
    let productoNoDisponible = false;
    let sincronizandoProductos = false;
    let enviandoPedido = false;

    function imagenDe(item) {
        const ruta = String(item.imagen || '').trim();
        if (!ruta) return '../imagenes/productos/gafas-modelo1.png';
        return /^(https?:|data:|\/|\.\.\/)/i.test(ruta)
            ? ruta
            : '../imagenes/productos/' + ruta;
    }

    function actualizarEstadoBoton() {
        botonEnviar.disabled = enviandoPedido || !sincronizacionValida || productoNoDisponible;
    }

    function mostrarEstadoProductos(texto) {
        if (!resumenEstado) return;
        resumenEstado.textContent = texto;
        resumenEstado.hidden = !texto;
    }

    function pintarResumenProductos() {
        if (unico) {
            if (resumenName) resumenName.hidden = false;
            if (resumenDesc) resumenDesc.hidden = false;
            if (resumenItems) resumenItems.hidden = true;
            poner('summaryName', items[0].nombre);
            poner('summaryDesc', items[0].descripcion || 'Sin descripción disponible.');
            poner('summaryCollection', items[0].marca);
            poner('summaryWatermark', items[0].marca);
        } else {
            if (resumenName) resumenName.hidden = true;
            if (resumenDesc) resumenDesc.hidden = true;
            if (resumenItems) {
                resumenItems.hidden = false;
                resumenItems.replaceChildren();

                items.forEach((item) => {
                    const bloque = document.createElement('div');
                    bloque.className = 'summary-item';

                    const nombre = document.createElement('h1');
                    nombre.className = 'summary-name';
                    nombre.textContent = item.nombre || 'Producto';

                    const descripcion = document.createElement('p');
                    descripcion.className = 'summary-desc';
                    descripcion.textContent = item.descripcion || 'Sin descripción disponible.';

                    const detalle = document.createElement('p');
                    detalle.className = 'summary-item-meta';
                    detalle.textContent = [
                        item.marca,
                        item.cantidad + ' × ' + BV.moneda(item.precio)
                    ].filter(Boolean).join(' · ');

                    bloque.append(nombre, descripcion, detalle);
                    resumenItems.appendChild(bloque);
                });
            }
            poner('summaryCollection', '');
            poner('summaryWatermark', '');
        }

        const total = items.reduce((suma, item) => suma + item.precio * item.cantidad, 0);
        poner('summaryPrice', BV.moneda(total) + ' COP');
        if (imagen) {
            imagen.src = imagenDe(items[0]);
            imagen.alt = items[0].nombre || 'Producto del pedido';
        }
    }

    pintarResumenProductos();

    async function actualizarProductos() {
        if (sincronizandoProductos || document.hidden) return;
        sincronizandoProductos = true;
        let huboError = false;
        let noDisponibles = false;
        let huboCambios = false;

        try {
            const resultados = await Promise.allSettled(items.map((item) =>
                Api.get('/api/productos/' + encodeURIComponent(item.id))
            ));

            resultados.forEach((resultado, indice) => {
                if (resultado.status === 'rejected') {
                    if (resultado.reason && resultado.reason.estado === 404) {
                        noDisponibles = true;
                    } else {
                        huboError = true;
                        console.error(
                            'No se pudo actualizar el producto del pedido.',
                            resultado.reason
                        );
                    }
                    return;
                }

                const producto = resultado.value;
                const precio = Number(producto.precio);
                if (!Number.isFinite(precio)) {
                    huboError = true;
                    console.error('El servidor devolvió un precio inválido para el producto del pedido.');
                    return;
                }

                const item = items[indice];
                const actualizados = {
                    nombre: String(producto.nombre || ''),
                    marca: String(producto.marca || ''),
                    descripcion: String(producto.descripcion || ''),
                    precio,
                    imagen: String(producto.imagen || item.imagen || ''),
                    stock: producto.stock === undefined || producto.stock === null
                        ? item.stock
                        : Number(producto.stock)
                };
                Object.keys(actualizados).forEach((campo) => {
                    if (item[campo] !== actualizados[campo]) {
                        item[campo] = actualizados[campo];
                        huboCambios = true;
                    }
                });
            });

            productoNoDisponible = noDisponibles;
            sincronizacionValida = !huboError && !noDisponibles;

            if (noDisponibles) {
                mostrarEstadoProductos('Uno o más productos ya no están disponibles. No es posible confirmar este pedido.');
            } else if (huboError) {
                mostrarEstadoProductos('No se pudo actualizar la información de los productos. Verifica tu conexión e intenta de nuevo.');
            } else {
                mostrarEstadoProductos('');
            }

            if (huboCambios) {
                pintarResumenProductos();
            }
            actualizarEstadoBoton();
        } finally {
            sincronizandoProductos = false;
        }
    }

    actualizarEstadoBoton();
    void actualizarProductos();
    const intervaloProductos = window.setInterval(actualizarProductos, 5000);
    window.addEventListener('focus', actualizarProductos);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) void actualizarProductos();
    });
    window.addEventListener('pagehide', () => {
        window.clearInterval(intervaloProductos);
    }, { once: true });

    // ---------- Datos guardados en el perfil ----------
    const usuarioActual = Sesion.usuario();
    if (usuarioActual && usuarioActual.id) {
        Api.get('/api/perfil/' + encodeURIComponent(usuarioActual.id))
            .then((perfil) => {
                const camposPerfil = {
                    nombre: [perfil.nombre, perfil.apellido].filter(Boolean).join(' '),
                    documento: perfil.num_documento,
                    correo: perfil.correo,
                    telefono: perfil.telefono,
                    direccion: perfil.direccion
                };

                Object.entries(camposPerfil).forEach(([id, valor]) => {
                    const campo = document.getElementById(id);
                    if (campo && !campo.value.trim() && valor) {
                        let valorCampo = String(valor);
                        if (id === 'telefono') {
                            valorCampo = valorCampo.replace(/\D/g, '').replace(/^57/, '');
                        }
                        campo.value = campo.maxLength >= 0
                            ? valorCampo.slice(0, campo.maxLength)
                            : valorCampo;
                        if (id === 'nombre' || id === 'documento' || id === 'telefono') {
                            campo.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                    }
                });
                seleccionarCiudadPerfil(perfil.ciudad, perfil.departamento);
            })
            .catch((error) => {
                console.error('No se pudieron cargar los datos del perfil para el pedido.', error);
            });
    }

    // ---------- Fórmula óptica ----------
    tieneFormulaRadios.forEach((radio) => {
        radio.addEventListener('change', function () {
            prescriptionBlock.style.display = this.value === 'no' ? 'none' : 'block';
        });
    });

    formulaFile.addEventListener('change', function () {
        formulaFileName.textContent = (this.files && this.files.length > 0)
            ? this.files[0].name
            : 'Ningún archivo seleccionado';
    });

    // ---------- Envío ----------
    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        if (!sincronizacionValida || productoNoDisponible) {
            actualizarEstadoBoton();
            return;
        }

        const campoInvalido = form.querySelector(':invalid');
        if (campoInvalido) {
            mostrarErrorFormulario(mensajeValidacion(campoInvalido));
            campoInvalido.focus();
            return;
        }
        ocultarErrorFormulario();

        const nombre = new FormData(form).get('nombre');
        const textoBoton = botonEnviar.innerHTML;
        enviandoPedido = true;
        actualizarEstadoBoton();

        try {
            const usuario = Sesion.usuario();
            if (!usuario || !usuario.id) {
                Sesion.irALogin();
                return;
            }

            const datos = new FormData(form);
            if (ciudadSelect.value === '__otra__') {
                datos.set('ciudad', ciudadOtraInput.value.trim());
            }
            const observaciones = [
                'Pedido web',
                'Nombre: ' + datos.get('nombre'),
                'Documento: ' + datos.get('documento'),
                'Correo: ' + datos.get('correo'),
                'Teléfono: +57 ' + datos.get('telefono'),
                'Dirección: ' + datos.get('direccion'),
                'Ciudad: ' + datos.get('ciudad'),
                'Departamento: ' + datos.get('departamento'),
                'Indicaciones: ' + (datos.get('indicaciones') || 'Ninguna'),
                'Fórmula: ' + (datos.get('tieneFormula') === 'si' ? 'Sí' : 'No, requiere asesoría'),
                'Pago preferido: ' + datos.get('pago')
            ].join(' | ');

            // El servidor valida precio y existencias; recibe el identificador de producto de la API.
            const respuesta = await Api.post('/api/ventas', {
                id_cliente: usuario.id,
                canal: 'Web',
                codigo_promocion: compra.codigoPromo,
                observaciones,
                items: items.map((i) => ({ id_producto: i.id, cantidad: i.cantidad }))
            });

            document.getElementById('confirmName').textContent = nombre;
            document.getElementById('confirmModel').textContent = items.map((item) => item.nombre).join(', ');
            document.getElementById('confirmOrderId').textContent = '#' + respuesta.codigo_venta;

            Carrito.quitarVarios(items.map((i) => i.id));
            Carrito.terminarCompra();

            form.style.display = 'none';
            confirmation.hidden = false;
        } catch (error) {
            mostrarErrorFormulario(error.message || 'No se pudo completar el pedido. Intenta de nuevo.');
            enviandoPedido = false;
            actualizarEstadoBoton();
            botonEnviar.innerHTML = textoBoton;
        }
    });
});