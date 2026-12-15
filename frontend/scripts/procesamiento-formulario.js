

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

    const total = items.reduce((suma, i) => suma + i.precio * i.cantidad, 0);
    const unico = items.length === 1;
    const nombresModelo = items.map((i) => i.nombre).join(', ');

    function poner(id, texto) {
        const el = document.getElementById(id);
        if (el) el.textContent = texto;
    }

    poner('summaryName', unico ? items[0].nombre : items.length + ' productos');
    poner('summaryCollection', unico ? items[0].marca : '');
    poner('summaryWatermark', unico ? items[0].marca : '');
    poner('summaryDesc', items.map((i) => i.cantidad + ' × ' + i.nombre).join(' · '));
    poner('summaryPrice', BV.moneda(total) + ' COP');

    const imagen = document.getElementById('summaryImage');
    if (imagen && items[0].imagen) {
        imagen.src = items[0].imagen;
    }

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

        const campoInvalido = form.querySelector(':invalid');
        if (campoInvalido) {
            mostrarErrorFormulario(mensajeValidacion(campoInvalido));
            campoInvalido.focus();
            return;
        }
        ocultarErrorFormulario();

        const nombre = new FormData(form).get('nombre');
        const textoBoton = botonEnviar.innerHTML;
        botonEnviar.disabled = true;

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
            document.getElementById('confirmModel').textContent = nombresModelo;
            document.getElementById('confirmOrderId').textContent = '#' + respuesta.codigo_venta;

            Carrito.quitarVarios(items.map((i) => i.id));
            Carrito.terminarCompra();

            form.style.display = 'none';
            confirmation.hidden = false;
        } catch (error) {
            mostrarErrorFormulario(error.message || 'No se pudo completar el pedido. Intenta de nuevo.');
            botonEnviar.disabled = false;
            botonEnviar.innerHTML = textoBoton;
        }
    });
});