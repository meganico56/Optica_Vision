// panel-admin.js - Lógica del Panel de Administrador: Usuarios, Productos, Categorías, Marcas y Dashboard.
// Requiere api.js, sesion.js y panel-navegacion.js cargados antes.

(function () {
  "use strict";

  const RUTA_IMAGENES = "../imagenes/productos/";
  const CLAVE_REPORTES_SUSPENSION = "bv_reportes_suspension_local";

  // Referencias DOM
  const tbProductos = document.getElementById("tbProductos");
  const tbMarcas = document.getElementById("tbMarcas");
  const tbCategorias = document.getElementById("tbCategorias");
  const tbUsuarios = document.getElementById("tbUsuarios");
  const listaProveedores = document.getElementById("listaProveedores");
  const tbVentas = document.getElementById("tbVentas");
  const tbDevoluciones = document.getElementById("tbDevoluciones");
  const tbCompras = document.getElementById("tbCompras");
  const tbCitas = document.getElementById("tbCitas");
  const tbRecetas = document.getElementById("tbRecetas");
  const gridPromos = document.getElementById("gridPromos");
  const gridReportes = document.getElementById("gridReportes");
  const gridSuspensionesProducto = document.getElementById(
    "gridSuspensionesProducto",
  );
  const gridSuspensionesUsuario = document.getElementById(
    "gridSuspensionesUsuario",
  );
  const tbUltimasVentas = document.getElementById("tbUltimasVentas");
  const listaAlertas = document.getElementById("listaAlertas");
  const todayDate = document.getElementById("todayDate");

  const kpiIngresos = document.getElementById("kpiIngresos");
  const kpiEgresos = document.getElementById("kpiEgresos");
  const kpiVentas = document.getElementById("kpiVentas");
  const kpiCitas = document.getElementById("kpiCitas");
  const kpiClientes = document.getElementById("kpiClientes");
  const kpiBajoMinimo = document.getElementById("kpiBajoMinimo");
  const kpiProductos = document.getElementById("kpiProductos");
  const kpiBajoMinimo2 = document.getElementById("kpiBajoMinimo2");
  const kpiCategorias = document.getElementById("kpiCategorias");
  const kpiTotalIngresos = document.getElementById("kpiTotalIngresos");
  const kpiVentasCompletadas = document.getElementById("kpiVentasCompletadas");
  const kpiCotizaciones = document.getElementById("kpiCotizaciones");
  const kpiDevoluciones = document.getElementById("kpiDevoluciones");
  const kpiRecetas = document.getElementById("kpiRecetas");

  const modal = document.getElementById("modal");
  const formModal = document.getElementById("formModal");
  const modalTitulo = document.getElementById("modalTitulo");
  const modalCampos = document.getElementById("modalCampos");
  const modalError = document.getElementById("modalError");
  const modalCancelar = document.getElementById("modalCancelar");
  const modalGuardar = document.getElementById("modalGuardar");
  const modalMotivoSuspension = document.getElementById("modalMotivoSuspension");
  const formMotivoSuspension = document.getElementById("formMotivoSuspension");
  const tituloModalSuspension = document.getElementById("tituloModalSuspension");
  const textoTituloModalSuspension =
    tituloModalSuspension && tituloModalSuspension.querySelector("span");
  const iconoTituloModalSuspension =
    tituloModalSuspension && tituloModalSuspension.querySelector("i");
  const descripcionModalSuspension = document.getElementById(
    "descripcionModalSuspension",
  );
  const motivoSuspension = document.getElementById("motivoSuspension");
  const errorMotivoSuspension = document.getElementById(
    "errorMotivoSuspension",
  );
  const confirmarMotivoSuspension = document.getElementById(
    "confirmarMotivoSuspension",
  );
  const iconoConfirmarMotivoSuspension =
    confirmarMotivoSuspension &&
    confirmarMotivoSuspension.querySelector("i");
  const modalEstadoVenta = document.getElementById("modalEstadoVenta");
  const formEstadoVenta = document.getElementById("formEstadoVenta");
  const codigoVentaEstadoModal = document.getElementById(
    "codigoVentaEstadoModal",
  );
  const estadoVentaActualModal = document.getElementById(
    "estadoVentaActualModal",
  );
  const errorEstadoVenta = document.getElementById("errorEstadoVenta");
  const guardarEstadoVenta = document.getElementById("guardarEstadoVenta");
  let registroPendienteSuspension = null;

  let productosMemoria = [];
  let marcasMemoria = [];
  let categoriasMemoria = [];
  let usuariosMemoria = [];
  let proveedoresMemoria = [];
  let rolesMemoria = [];
  let citasMemoria = [];
  let comprasMemoria = [];
  let recetasMemoria = [];
  let editandoId = null;
  let tipoModal = null; // 'producto', 'marca', 'categoria', 'usuario', 'compra', 'venta', 'cita', 'receta', 'devolucion', 'reporte'
  let nuevaImagenBase64 = null;
  let nombreNuevaImagen = null;
  let nuevoModelo3dBase64 = null;
  let nombreNuevoModelo3d = null;
  let tabActual = "productos";
  let suspensionesMemoria = new Set();
  let suspensionesCargadas = false;
  let suspensionesDisponibles = false;
  let suspensionesPromise = null;
  const suspensionWarning = document.getElementById("suspensionWarning");

  function cerrarModalEstadoVenta() {
    if (!modalEstadoVenta) return;
    if (typeof modalEstadoVenta.close === "function") {
      modalEstadoVenta.close();
    } else {
      modalEstadoVenta.removeAttribute("open");
    }
  }

  function abrirModalEstadoVenta(id, estadoActual) {
    if (
      !modalEstadoVenta ||
      !formEstadoVenta ||
      !codigoVentaEstadoModal ||
      !estadoVentaActualModal ||
      !errorEstadoVenta
    ) {
      console.error("No está disponible la ventana para cambiar el estado de la venta.");
      return;
    }

    formEstadoVenta.dataset.ventaId = String(id);
    formEstadoVenta.dataset.estadoActual = String(estadoActual || "");
    codigoVentaEstadoModal.textContent = "#" + id;
    estadoVentaActualModal.textContent = estadoActual || "Sin estado";
    errorEstadoVenta.textContent = "";
    errorEstadoVenta.hidden = true;
    formEstadoVenta.querySelectorAll('input[name="nuevoEstado"]').forEach((opcion) => {
      opcion.checked = opcion.value === estadoActual;
    });

    if (typeof modalEstadoVenta.showModal === "function") {
      modalEstadoVenta.showModal();
    } else {
      modalEstadoVenta.setAttribute("open", "");
    }
  }

  function claveSuspension(tipo, id) {
    return `${tipo}:${id}`;
  }

  function leerReportesSuspensionLocal() {
    const texto = localStorage.getItem(CLAVE_REPORTES_SUSPENSION);
    if (!texto) return [];
    const reportes = JSON.parse(texto);
    if (
      !Array.isArray(reportes) ||
      reportes.some(
        (reporte) =>
          !reporte ||
          !["producto", "usuario"].includes(reporte.tipo) ||
          typeof reporte.id !== "string" ||
          typeof reporte.motivo !== "string" ||
          typeof reporte.fecha_suspension !== "string",
      )
    ) {
      throw new Error("Los reportes locales de suspensión tienen un formato inválido.");
    }
    return reportes;
  }

  function guardarReportesSuspensionLocal(reportes) {
    localStorage.setItem(
      CLAVE_REPORTES_SUSPENSION,
      JSON.stringify(reportes),
    );
  }

  function registrarReporteSuspensionLocal(tipo, id, motivo, fechaSuspension) {
    const reportes = leerReportesSuspensionLocal().filter(
      (reporte) =>
        reporte.tipo !== tipo || String(reporte.id) !== String(id),
    );
    reportes.push({
      tipo,
      id: String(id),
      motivo,
      fecha_suspension: fechaSuspension,
    });
    guardarReportesSuspensionLocal(reportes);
  }

  function quitarReporteSuspensionLocal(tipo, id) {
    const reportes = leerReportesSuspensionLocal().filter(
      (reporte) =>
        reporte.tipo !== tipo || String(reporte.id) !== String(id),
    );
    guardarReportesSuspensionLocal(reportes);
  }

  function estaSuspendido(tipo, id) {
    return suspensionesMemoria.has(claveSuspension(tipo, id));
  }

  function insigniaSuspension(suspendido, tipo) {
    const icono = tipo === "producto" ? "fa-ban" : "fa-pause";
    return suspendido
      ? `<span class="badge suspended"><i class="fa-solid ${icono}"></i> Suspendido</span>`
      : "";
  }

  function botonSuspension(
    tipo,
    id,
    suspendido,
    disponible = suspensionesDisponibles,
  ) {
    const accion = suspendido ? "Reactivar" : "Suspender";
    const icono =
      tipo === "producto"
        ? suspendido
          ? "fa-rotate-left"
          : "fa-ban"
        : suspendido
          ? "fa-play"
          : "fa-pause";
    const estado = disponible ? "" : "disabled";
    const titulo = disponible ? accion : "Suspensiones no disponibles";
    return `<button type="button" class="btn-ghost" data-suspender="${BV.escapar(id)}" data-tipo-suspension="${tipo}" data-suspendido="${suspendido}" title="${titulo}" aria-label="${titulo}" ${estado}><i class="fa-solid ${icono}"></i></button>`;
  }

  async function cargarSuspensiones() {
    if (suspensionesCargadas) return;
    if (!suspensionesPromise) {
      suspensionesPromise = Api.get("/api/suspensiones")
        .then((registros) => {
          suspensionesMemoria = new Set(
            registros.map((r) => claveSuspension(r.tipo, r.id_registro)),
          );
          suspensionesDisponibles = true;
          if (suspensionWarning) suspensionWarning.hidden = true;
        })
        .catch((error) => {
          console.error("Error al cargar suspensiones:", error);
          suspensionesDisponibles = false;
          if (suspensionWarning) {
            suspensionWarning.textContent = `No se pudo consultar el estado de suspensión (${error.message}). Los datos de las secciones seguirán visibles, pero suspender o reactivar no estará disponible. Reinicia el servidor backend y verifica que su usuario de base de datos pueda crear y actualizar la tabla panel_suspensiones; después, recarga esta página.`;
            suspensionWarning.hidden = false;
          }
        })
        .finally(() => {
          suspensionesCargadas = true;
          suspensionesPromise = null;
        });
    }
    await suspensionesPromise;
  }

  function cerrarModalMotivoSuspension() {
    if (!modalMotivoSuspension) return;
    if (typeof modalMotivoSuspension.close === "function") {
      modalMotivoSuspension.close();
    } else {
      modalMotivoSuspension.removeAttribute("open");
    }
    registroPendienteSuspension = null;
  }

  function abrirModalMotivoSuspension(tipo, id) {
    const esProducto = tipo === "producto";
    const registros = esProducto ? productosMemoria : usuariosMemoria;
    const registro = registros.find((item) =>
      String(esProducto ? item.id : item.id_usuario) === String(id),
    );
    if (!registro) {
      console.error("No se encontró el registro que se quiere suspender:", id);
      alert("No se encontró el registro. Actualiza la lista e inténtalo de nuevo.");
      return;
    }
    if (
      !modalMotivoSuspension ||
      !formMotivoSuspension ||
      !textoTituloModalSuspension ||
      !descripcionModalSuspension ||
      !motivoSuspension ||
      !errorMotivoSuspension
    ) {
      console.error("No está disponible el formulario para registrar el motivo de suspensión.");
      return;
    }

    registroPendienteSuspension = { tipo, id: String(id) };
    const nombre = esProducto
      ? registro.nombre
      : `${registro.nombre} ${registro.apellido}`.trim();
    textoTituloModalSuspension.textContent = `Suspender ${esProducto ? "producto" : "usuario"}`;
    const iconoSuspension = esProducto ? "fa-ban" : "fa-pause";
    if (iconoTituloModalSuspension) {
      iconoTituloModalSuspension.className = `fa-solid ${iconoSuspension}`;
    }
    if (iconoConfirmarMotivoSuspension) {
      iconoConfirmarMotivoSuspension.className = `fa-solid ${iconoSuspension}`;
    }
    descripcionModalSuspension.textContent = esProducto
      ? `El producto "${nombre}" dejará de aparecer en el catálogo y no se podrá comprar.`
      : `El usuario "${nombre}" perderá acceso a su cuenta y deberá comunicarse con el administrador para recuperarlo.`;
    motivoSuspension.value = "";
    errorMotivoSuspension.hidden = true;
    if (typeof modalMotivoSuspension.showModal === "function") {
      modalMotivoSuspension.showModal();
    } else {
      modalMotivoSuspension.setAttribute("open", "");
    }
    motivoSuspension.focus();
  }

  if (formMotivoSuspension) {
    formMotivoSuspension.addEventListener("submit", async (event) => {
      event.preventDefault();
      errorMotivoSuspension.hidden = true;

      const motivo = motivoSuspension.value.trim();
      if (!motivo) {
        errorMotivoSuspension.textContent =
          "Escribe el motivo de suspensión.";
        errorMotivoSuspension.hidden = false;
        motivoSuspension.focus();
        return;
      }

      if (!registroPendienteSuspension) {
        errorMotivoSuspension.textContent =
          "No se encontró el registro que se quiere suspender.";
        errorMotivoSuspension.hidden = false;
        return;
      }

      confirmarMotivoSuspension.disabled = true;
      try {
        const { tipo, id } = registroPendienteSuspension;
        const fechaSuspension = new Date().toISOString();
        await Api.put("/api/suspensiones", {
          tipo,
          id,
          suspendido: true,
          motivo,
        });
        suspensionesMemoria.add(claveSuspension(tipo, id));
        let errorGuardadoLocal = null;
        try {
          registrarReporteSuspensionLocal(
            tipo,
            id,
            motivo,
            fechaSuspension,
          );
        } catch (error) {
          errorGuardadoLocal = error;
          console.error("No se pudo guardar el reporte local de suspensión:", error);
        }
        cerrarModalMotivoSuspension();
        await Promise.all([
          tipo === "producto" ? cargarProductos() : cargarUsuarios(),
          cargarReportesSuspension(),
        ]);
        if (errorGuardadoLocal) {
          alert(
            `La suspensión se aplicó, pero no se pudo guardar el reporte en este navegador: ${errorGuardadoLocal.message}`,
          );
        }
      } catch (error) {
        errorMotivoSuspension.textContent =
          error.message || "No se pudo suspender el registro.";
        errorMotivoSuspension.hidden = false;
      } finally {
        confirmarMotivoSuspension.disabled = false;
      }
    });
  }

  const cerrarMotivoSuspension = document.getElementById(
    "cerrarModalMotivoSuspension",
  );
  const cancelarMotivoSuspension = document.getElementById(
    "cancelarMotivoSuspension",
  );
  if (cerrarMotivoSuspension) {
    cerrarMotivoSuspension.addEventListener(
      "click",
      cerrarModalMotivoSuspension,
    );
  }
  if (cancelarMotivoSuspension) {
    cancelarMotivoSuspension.addEventListener(
      "click",
      cerrarModalMotivoSuspension,
    );
  }
  if (modalMotivoSuspension) {
    modalMotivoSuspension.addEventListener("click", (event) => {
      if (event.target === modalMotivoSuspension) {
        cerrarModalMotivoSuspension();
      }
    });
  }

  const IMAGENES_DISPONIBLES = [
    "gafas-modelo1.png",
    "gafas-modelo2.png",
    "gafas-modelo3.png",
    "gafas-modelo4.png",
    "gafas-modelo-antiguo.png",
    "1794343008966-gafas-modelo1.png",
  ];

  // Cargar Lista de Productos
  async function cargarProductos() {
    if (!tbProductos) return;
    try {
      const productos = await Api.get("/api/productos");
      await cargarSuspensiones();
      productosMemoria = productos;

      let bajoMinimoCount = 0;
      tbProductos.innerHTML = "";

      if (productos.length === 0) {
        tbProductos.innerHTML =
          '<tr><td colspan="9" style="text-align:center;">No hay productos registrados.</td></tr>';
      } else {
        productos.forEach((p) => {
          const disponibilidadConocida =
            typeof p.suspendido === "boolean" ||
            typeof p.suspendido === "number";
          const suspendido = disponibilidadConocida
            ? Boolean(Number(p.suspendido))
            : estaSuspendido("producto", p.id);
          const esBajoMin =
            (p.existencia_actual || p.stock || 0) <= (p.existencia_minima || 5);
          if (esBajoMin) bajoMinimoCount++;

          const tr = document.createElement("tr");
          tr.classList.toggle("fila-suspendida", suspendido);
          tr.innerHTML = `
                        <td>#${p.id}</td>
                        <td style="display:flex;align-items:center;gap:10px;">
                            <img src="${RUTA_IMAGENES + BV.escapar(p.imagen || "gafas-modelo1.png")}" onerror="this.onerror=null;this.src='../imagenes/productos/gafas-modelo1.png'" style="width:42px;height:42px;object-fit:contain;border-radius:6px;background:rgba(255,255,255,0.05);padding:2px;border:1px solid var(--border-color);">
                            <strong>${BV.escapar(p.nombre)}</strong>
                        </td>
                        <td><span class="badge blue">${BV.escapar(p.categoria || "Gafas")}</span></td>
                        <td>${BV.escapar(p.marca || "Óptica Visión")}</td>
                        <td><strong>${BV.moneda(p.precio)}</strong></td>
                        <td><span class="badge ${esBajoMin ? "orange" : "green"}">${p.stock || p.existencia_actual || 0}</span></td>
                        <td>${p.existencia_minima || 5}</td>
                        <td><span class="badge ${p.estado === "Activo" ? "green" : "red"}">${p.estado || "Activo"}</span> ${insigniaSuspension(suspendido, "producto")}</td>
                        <td>
                            <div style="display:flex;gap:6px;">
                                <button type="button" class="btn-ghost" data-editar-prod="${p.id}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                                ${botonSuspension(
                                  "producto",
                                  p.id,
                                  suspendido,
                                  disponibilidadConocida || suspensionesDisponibles,
                                )}
                            </div>
                        </td>
                    `;
          tbProductos.appendChild(tr);
        });
      }

      // Actualizar KPIs y alertas de inventario
      if (kpiProductos) kpiProductos.textContent = productos.length;
      if (kpiBajoMinimo) kpiBajoMinimo.textContent = bajoMinimoCount;
      if (kpiBajoMinimo2) kpiBajoMinimo2.textContent = bajoMinimoCount;

      if (listaAlertas) {
        const bajoMinProds = productos.filter(
          (p) =>
            (p.existencia_actual || p.stock || 0) <= (p.existencia_minima || 5),
        );
        if (bajoMinProds.length === 0) {
          listaAlertas.innerHTML =
            '<li class="alert-item" style="color:var(--admin-text-muted);"><i class="fa-solid fa-circle-check" style="color:var(--green);margin-right:10px;"></i> No hay alertas de stock bajo.</li>';
        } else {
          listaAlertas.innerHTML = bajoMinProds
            .slice(0, 5)
            .map(
              (p) => `
                        <li class="alert-item">
                            <div class="alert-icon"><i class="fa-solid fa-box-open"></i></div>
                            <div class="alert-details">
                                <h4>${BV.escapar(p.nombre)}</h4>
                                <p>Stock actual: <strong style="color:var(--orange);">${p.stock || p.existencia_actual || 0}</strong> / Mínimo: ${p.existencia_minima || 5}</p>
                            </div>
                        </li>
                    `,
            )
            .join("");
        }
      }
    } catch (error) {
      console.error("Error al cargar productos en panel admin:", error);
      if (tbProductos) {
        tbProductos.innerHTML =
          '<tr><td colspan="9" style="text-align:center;color:var(--red);">Error al cargar productos del servidor.</td></tr>';
      }
    }
  }

  // Cargar Lista de Marcas
  async function cargarMarcas() {
    if (!tbMarcas) return;
    try {
      const marcas = await Api.get("/api/marcas");
      await cargarSuspensiones();
      marcasMemoria = marcas;
      tbMarcas.innerHTML = "";

      if (marcas.length === 0) {
        tbMarcas.innerHTML =
          '<tr><td colspan="5" style="text-align:center;">No hay marcas registradas.</td></tr>';
      } else {
        marcas.forEach((m) => {
          const suspendido = estaSuspendido("marca", m.id_marca);
          const tr = document.createElement("tr");
          tr.classList.toggle("fila-suspendida", suspendido);
          tr.innerHTML = `
                        <td>#${m.id_marca}</td>
                        <td><strong>${BV.escapar(m.nombre)}</strong></td>
                        <td>${BV.escapar(m.pais_origen || "No especificado")}</td>
                        <td><span class="badge ${m.estado === "Activo" ? "green" : "red"}">${m.estado || "Activo"}</span> ${insigniaSuspension(suspendido)}</td>
                        <td>
                            <div style="display:flex;gap:6px;">
                                <button type="button" class="btn-ghost" data-editar-marca="${m.id_marca}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                                ${botonSuspension("marca", m.id_marca, suspendido)}
                            </div>
                        </td>
                    `;
          tbMarcas.appendChild(tr);
        });
      }
    } catch (error) {
      console.error("Error al cargar marcas:", error);
      if (tbMarcas) {
        tbMarcas.innerHTML =
          '<tr><td colspan="5" style="text-align:center;color:var(--red);">Error al cargar marcas.</td></tr>';
      }
    }
  }

  // Cargar Lista de Categorías
  async function cargarCategorias() {
    if (!tbCategorias) return;
    try {
      const categorias = await Api.get("/api/categorias");
      await cargarSuspensiones();
      categoriasMemoria = categorias;
      tbCategorias.innerHTML = "";

      if (categorias.length === 0) {
        tbCategorias.innerHTML =
          '<tr><td colspan="5" style="text-align:center;">No hay categorías registradas.</td></tr>';
      } else {
        categorias.forEach((c) => {
          const suspendido = estaSuspendido("categoria", c.id_categoria);
          const tr = document.createElement("tr");
          tr.classList.toggle("fila-suspendida", suspendido);
          tr.innerHTML = `
                        <td>#${c.id_categoria}</td>
                        <td><strong>${BV.escapar(c.nombre)}</strong></td>
                        <td>${BV.escapar(c.descripcion || "Sin descripción")}</td>
                        <td><span class="badge ${c.estado === "Activo" ? "green" : "red"}">${c.estado || "Activo"}</span> ${insigniaSuspension(suspendido)}</td>
                        <td>
                            <div style="display:flex;gap:6px;">
                                <button type="button" class="btn-ghost" data-editar-cat="${c.id_categoria}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                                ${botonSuspension("categoria", c.id_categoria, suspendido)}
                            </div>
                        </td>
                    `;
          tbCategorias.appendChild(tr);
        });
      }

      if (kpiCategorias) {
        const activas = categorias.filter((c) => c.estado === "Activo").length;
        kpiCategorias.textContent = activas;
      }
    } catch (error) {
      console.error("Error al cargar categorías:", error);
      if (tbCategorias) {
        tbCategorias.innerHTML =
          '<tr><td colspan="5" style="text-align:center;color:var(--red);">Error al cargar categorías.</td></tr>';
      }
    }
  }

  const CLASE_ROL = {
    Administrador: "admin",
    Vendedor: "vendedor",
    Cliente: "cliente",
  };

  // Cargar Lista de Usuarios
  async function cargarUsuarios() {
    try {
      const usuarios = await Api.get("/api/usuarios");
      await cargarSuspensiones();
      // Ordenar del más reciente al más antiguo (ID descendente)
      usuarios.sort((a, b) => (b.id_usuario || 0) - (a.id_usuario || 0));
      usuariosMemoria = usuarios;

      if (kpiClientes) {
        kpiClientes.textContent = usuarios.filter(
          (u) => u.rol === "Cliente",
        ).length;
      }

      if (!tbUsuarios) return;
      tbUsuarios.innerHTML = "";

      if (usuarios.length === 0) {
        tbUsuarios.innerHTML =
          '<tr><td colspan="8" style="text-align:center;">No hay usuarios registrados.</td></tr>';
        return;
      }

      usuarios.forEach((u) => {
        const suspendido = estaSuspendido("usuario", u.id_usuario);
        const tr = document.createElement("tr");
        tr.classList.toggle("fila-suspendida", suspendido);
        tr.innerHTML = `
                    <td>#${u.id_usuario}</td>
                    <td><strong>${BV.escapar(u.nombre)} ${BV.escapar(u.apellido)}</strong></td>
                    <td>${BV.escapar(u.tipo_documento)} ${BV.escapar(u.num_documento)}</td>
                    <td>${BV.escapar(u.telefono)}</td>
                    <td>${BV.escapar(u.correo || "—")}</td>
                    <td><span class="role-badge ${CLASE_ROL[u.rol] || ""}">${BV.escapar(u.rol || "Sin rol")}</span></td>
                    <td><span class="badge ${u.estado === "Activo" ? "green" : "red"}">${BV.escapar(u.estado)}</span> ${insigniaSuspension(suspendido)}</td>
                    <td>
                        <div style="display:flex;gap:6px;">
                            <button type="button" class="btn-ghost" data-editar-usuario="${u.id_usuario}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                            ${botonSuspension("usuario", u.id_usuario, suspendido)}
                        </div>
                    </td>
                `;
        tbUsuarios.appendChild(tr);
      });
    } catch (error) {
      console.error("Error al cargar usuarios:", error);
      if (tbUsuarios) {
        tbUsuarios.innerHTML =
          '<tr><td colspan="8" style="text-align:center;color:var(--red);">Error al cargar usuarios del servidor.</td></tr>';
      }
    }
  }

  async function cargarRoles() {
    if (!tbUsuarios) return;
    try {
      rolesMemoria = await Api.get("/api/roles");
    } catch (error) {
      console.error("Error al cargar roles:", error);
    }
  }

  // Cargar Lista de Proveedores
  async function cargarProveedores() {
    if (!listaProveedores) return;
    try {
      const proveedores = await Api.get("/api/proveedores");
      await cargarSuspensiones();
      proveedoresMemoria = proveedores;
      listaProveedores.innerHTML = "";

      if (proveedores.length === 0) {
        listaProveedores.innerHTML =
          '<li style="text-align:center;color:var(--admin-text-muted);padding:15px;">No hay proveedores registrados.</li>';
        return;
      }

      proveedores.forEach((prov) => {
        const suspendido = estaSuspendido("proveedor", prov.codigo_proveedor);
        const li = document.createElement("li");
        li.className = `proveedor-item${suspendido ? " fila-suspendida" : ""}`;
        const iniciales = (prov.nombre || "PR").substring(0, 2).toUpperCase();
        li.innerHTML = `
                    <div class="proveedor-avatar">${BV.escapar(iniciales)}</div>
                    <div class="proveedor-info" style="flex:1;">
                        <h4>${BV.escapar(prov.nombre)}</h4>
                        <p><i class="fa-solid fa-id-card"></i> <strong>NIT:</strong> ${BV.escapar(prov.nit)}</p>
                        <p><i class="fa-solid fa-phone"></i> ${BV.escapar(prov.telefono)} | <i class="fa-solid fa-envelope"></i> <a href="mailto:${BV.escapar(prov.correo)}">${BV.escapar(prov.correo)}</a></p>
                        ${prov.direccion ? `<p><i class="fa-solid fa-location-dot"></i> ${BV.escapar(prov.direccion)}</p>` : ""}
                        <p><span class="badge ${prov.estado === "Activo" ? "green" : "red"}">${BV.escapar(prov.estado || "Activo")}</span> ${insigniaSuspension(suspendido)}</p>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;">
                        <button type="button" class="btn-ghost" data-editar-prov="${prov.codigo_proveedor}" title="Editar proveedor"><i class="fa-solid fa-pen-to-square"></i></button>
                        ${botonSuspension("proveedor", prov.codigo_proveedor, suspendido)}
                    </div>
                `;
        listaProveedores.appendChild(li);
      });
    } catch (error) {
      console.error("Error al cargar proveedores:", error);
      if (listaProveedores) {
        listaProveedores.innerHTML =
          '<li style="text-align:center;color:var(--red);padding:15px;">Error al cargar proveedores del servidor.</li>';
      }
    }
  }

  // Abrir Modal de Proveedor (Nuevo o Editar)
  function abrirModalProveedor(proveedor = null) {
    tipoModal = "proveedor";
    editandoId = proveedor ? proveedor.codigo_proveedor : null;

    if (modalTitulo) {
      modalTitulo.innerHTML = proveedor
        ? `<i class="fa-solid fa-building-circle-check"></i> <span>Editar proveedor #${proveedor.codigo_proveedor}</span>`
        : `<i class="fa-solid fa-building"></i> <span>Nuevo proveedor</span>`;
    }
    if (modalError) modalError.hidden = true;

    const p = proveedor || {};

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-building"></i> Información de la empresa
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mProvNombre">Nombre / Razón Social <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-building prefix-icon"></i>
                            <input type="text" id="mProvNombre" class="input-admin" placeholder="Ej. Ópticas Unidas S.A.S." value="${BV.escapar(p.nombre || "")}" required>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mProvNit">NIT <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-id-card prefix-icon"></i>
                            <input type="text" id="mProvNit" class="input-admin" placeholder="Ej. 900123456-1" value="${BV.escapar(p.nit || "")}" required>
                        </div>
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mProvTelefono">Teléfono <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-phone prefix-icon"></i>
                            <input type="tel" id="mProvTelefono" class="input-admin" placeholder="Ej. 6012345678" value="${BV.escapar(p.telefono || "")}" required>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mProvCorreo">Correo electrónico <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-envelope prefix-icon"></i>
                            <input type="email" id="mProvCorreo" class="input-admin" placeholder="proveedor@empresa.com" value="${BV.escapar(p.correo || "")}" required>
                        </div>
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mProvDireccion">Dirección</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-location-dot prefix-icon"></i>
                            <input type="text" id="mProvDireccion" class="input-admin" placeholder="Ej. Cra 15 #93-42, Bogotá" value="${BV.escapar(p.direccion || "")}">
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mProvEstado">Estado</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-toggle-on prefix-icon"></i>
                            <select id="mProvEstado" class="input-admin">
                                <option value="Activo" ${p.estado !== "Inactivo" ? "selected" : ""}>Activo</option>
                                <option value="Inactivo" ${p.estado === "Inactivo" ? "selected" : ""}>Inactivo</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>
        `;

    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar proveedor';

    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // Abrir Modal de Usuario (Nuevo o Editar)
  function abrirModalUsuario(usuario = null) {
    tipoModal = "usuario";
    editandoId = usuario ? usuario.id_usuario : null;

    if (modalTitulo) {
      modalTitulo.innerHTML = usuario
        ? `<i class="fa-solid fa-user-pen"></i> <span>Editar usuario #${usuario.id_usuario}</span>`
        : `<i class="fa-solid fa-user-plus"></i> <span>Nuevo usuario</span>`;
    }
    if (modalError) modalError.hidden = true;

    const u = usuario || {};
    const roles =
      rolesMemoria.length > 0
        ? rolesMemoria
        : [
            { id_rol: 1, nombre_rol: "Administrador" },
            { id_rol: 2, nombre_rol: "Vendedor" },
            { id_rol: 3, nombre_rol: "Cliente" },
          ];
    const rolSeleccionado =
      u.id_rol ||
      (roles.find((r) => r.nombre_rol === "Cliente") || roles[0]).id_rol;
    const fechaNac = u.fecha_nacimiento
      ? String(u.fecha_nacimiento).slice(0, 10)
      : "";

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-id-card"></i> Datos personales
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mUsrNombre">Nombre <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-user prefix-icon"></i>
                            <input type="text" id="mUsrNombre" class="input-admin" value="${BV.escapar(u.nombre || "")}" required>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrApellido">Apellido <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-user prefix-icon"></i>
                            <input type="text" id="mUsrApellido" class="input-admin" value="${BV.escapar(u.apellido || "")}" required>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrTipoDoc">Tipo de documento <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-id-card prefix-icon"></i>
                            <select id="mUsrTipoDoc" class="input-admin">
                                ${["C.C.", "T.I.", "C.E."].map((t) => `<option value="${t}" ${u.tipo_documento === t ? "selected" : ""}>${t}</option>`).join("")}
                            </select>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrDocumento">Número de documento <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-hashtag prefix-icon"></i>
                            <input type="text" id="mUsrDocumento" class="input-admin" value="${BV.escapar(u.num_documento || "")}" required>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrTelefono">Teléfono <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-phone prefix-icon"></i>
                            <input type="tel" id="mUsrTelefono" class="input-admin" value="${BV.escapar(u.telefono || "")}" required>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrFechaNac">Fecha de nacimiento</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-cake-candles prefix-icon"></i>
                            <input type="date" id="mUsrFechaNac" class="input-admin" value="${BV.escapar(fechaNac)}">
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrCorreo">Correo</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-envelope prefix-icon"></i>
                            <input type="email" id="mUsrCorreo" class="input-admin" value="${BV.escapar(u.correo || "")}">
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrDireccion">Dirección</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-location-dot prefix-icon"></i>
                            <input type="text" id="mUsrDireccion" class="input-admin" value="${BV.escapar(u.direccion || "")}">
                        </div>
                    </div>
                </div>
            </div>
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-user-shield"></i> Acceso al sistema
                </div>
                <div class="form-grid-3">
                    <div class="form-field">
                        <label for="mUsrRol">Rol <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-user-shield prefix-icon"></i>
                            <select id="mUsrRol" class="input-admin">
                                ${roles.map((r) => `<option value="${r.id_rol}" ${String(rolSeleccionado) === String(r.id_rol) ? "selected" : ""}>${BV.escapar(r.nombre_rol)}</option>`).join("")}
                            </select>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrEstado">Estado</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-toggle-on prefix-icon"></i>
                            <select id="mUsrEstado" class="input-admin">
                                <option value="Activo" ${u.estado !== "Inactivo" ? "selected" : ""}>Activo</option>
                                <option value="Inactivo" ${u.estado === "Inactivo" ? "selected" : ""}>Inactivo</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mUsrContrasena">${usuario ? "Nueva contraseña" : "Contraseña"}</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-lock prefix-icon"></i>
                            <input type="password" id="mUsrContrasena" class="input-admin" minlength="8" autocomplete="new-password" placeholder="${usuario ? "Dejar vacío para no cambiar" : "Mínimo 8 caracteres"}">
                        </div>
                    </div>
                </div>
            </div>
        `;

    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar usuario';

    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // Abrir Modal de Producto (Nuevo o Editar)
  async function abrirModalProducto(producto = null) {
    tipoModal = "producto";
    editandoId = producto ? producto.id : null;
    nuevaImagenBase64 = null;
    nombreNuevaImagen = null;
    nuevoModelo3dBase64 = null;
    nombreNuevoModelo3d = null;

    let imagenesDisponibles = IMAGENES_DISPONIBLES;
    let errorImagenes = null;
    try {
      imagenesDisponibles = await Api.get("/api/imagenes-productos");
    } catch (error) {
      errorImagenes = error;
      console.error("Error al cargar imágenes de productos:", error);
    }

    if (modalTitulo) {
      modalTitulo.innerHTML = producto
        ? `<i class="fa-solid fa-pen-to-square"></i> <span>Editar producto #${producto.id}</span>`
        : `<i class="fa-solid fa-plus-circle"></i> <span>Nuevo producto</span>`;
    }
    if (modalError) modalError.hidden = true;

    const p = producto || {};
    const imagenInicial = p.imagen || "gafas-modelo1.png";
    if (!imagenesDisponibles.includes(imagenInicial)) {
      imagenesDisponibles = [...imagenesDisponibles, imagenInicial];
    }

    modalCampos.innerHTML = `
            <!-- SECCIÓN 1: IDENTIFICACIÓN DEL PRODUCTO -->
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-tag"></i> Información principal
                </div>
                <div class="form-field form-grid-full">
                    <label for="mNombre">Nombre del producto <span class="req">*</span></label>
                    <div class="input-icon-wrapper">
                        <i class="fa-solid fa-glasses prefix-icon"></i>
                        <input type="text" id="mNombre" class="input-admin" placeholder="Ej. Gafas Ray-Ban Aviator Classic" value="${BV.escapar(p.nombre || "")}" required>
                    </div>
                </div>

                <div class="form-field form-grid-full">
                    <label for="mDescripcion">Descripción del producto</label>
                    <textarea id="mDescripcion" class="input-admin" rows="2" maxlength="150" placeholder="Detalles de la montura, características, tipo de lente...">${BV.escapar(p.descripcion || "")}</textarea>
                </div>
            </div>

            <!-- SECCIÓN 2: IMAGEN DEL PRODUCTO -->
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-image"></i> Fotografía del producto <span class="req">*</span>
                </div>
                <div class="product-image-uploader">
                    <div class="image-preview-box">
                        <img id="mPreviewImg" src="${RUTA_IMAGENES + imagenInicial}">
                    </div>
                    <div class="image-upload-controls">
                        <div>
                            <span style="font-size:0.78rem;font-weight:600;color:var(--admin-text-muted);display:block;margin-bottom:4px;">Catálogo predeterminado:</span>
                            <div class="input-icon-wrapper">
                                <i class="fa-solid fa-images prefix-icon"></i>
                                <select id="mImagenSelect" class="input-admin">
                                    ${imagenesDisponibles.map((img) => `<option value="${BV.escapar(img)}" ${imagenInicial === img ? "selected" : ""}>${BV.escapar(img)}</option>`).join("")}
                                </select>
                            </div>
                        </div>
                        <div class="file-input-wrapper">
                            <span style="font-size:0.78rem;font-weight:600;color:var(--admin-text-muted);display:block;margin-bottom:4px;">O cargar archivo personalizado:</span>
                            <input type="file" id="mImagenFile" accept="image/*">
                        </div>
                    </div>
                </div>
            </div>

            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-cube"></i> Modelo 3D (.GLB)
                </div>
                <div class="form-field form-grid-full">
                    <label for="mModelo3DFile">Selecciona un archivo GLB (máximo 10 MB)</label>
                    <input type="hidden" id="mModelo3D" value="${BV.escapar(p.modelo_3d || "")}">
                    <input type="file" id="mModelo3DFile" class="input-admin" accept=".glb,model/gltf-binary">
                    <p id="mModelo3DStatus" role="status" aria-live="polite">${p.modelo_3d ? `Modelo actual: ${BV.escapar(p.modelo_3d)}` : "Sin modelo 3D seleccionado."}</p>
                </div>
            </div>

            <!-- SECCIÓN 3: PRECIO E INVENTARIO -->
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-coins"></i> Precio e Inventario
                </div>
                <div class="form-grid-3">
                    <div class="form-field">
                        <label for="mPrecio">Precio (COP) <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-dollar-sign prefix-icon"></i>
                            <input type="number" id="mPrecio" class="input-admin" placeholder="0" value="${p.precio || ""}" required min="0" step="500">
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mStock">Stock actual <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-boxes-stacked prefix-icon"></i>
                            <input type="number" id="mStock" class="input-admin" placeholder="10" value="${p.existencia_actual !== undefined ? p.existencia_actual : p.stock !== undefined ? p.stock : 10}" min="0" required>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mMinimo">Stock mínimo <span class="req">*</span></label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-triangle-exclamation prefix-icon"></i>
                            <input type="number" id="mMinimo" class="input-admin" placeholder="3" value="${p.existencia_minima || 3}" min="1" required>
                        </div>
                    </div>
                </div>
            </div>

            <!-- SECCIÓN 4: CLASIFICACIÓN Y ATRIBUTOS -->
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-sliders"></i> Clasificación y Atributos
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mCategoria">Categoría</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-list-check prefix-icon"></i>
                            <select id="mCategoria" class="input-admin">
                                ${
                                  categoriasMemoria.length > 0
                                    ? categoriasMemoria
                                        .map(
                                          (c) =>
                                            `<option value="${c.id_categoria}" ${p.id_categoria == c.id_categoria ? "selected" : ""}>${BV.escapar(c.nombre)}</option>`,
                                        )
                                        .join("")
                                    : `
                                    <option value="1" ${p.id_categoria == 1 ? "selected" : ""}>Monturas</option>
                                    <option value="2" ${p.id_categoria == 2 ? "selected" : ""}>Gafas de sol</option>
                                    <option value="3" ${p.id_categoria == 3 ? "selected" : ""}>Lentes de contacto</option>
                                    <option value="4" ${p.id_categoria == 4 ? "selected" : ""}>Lentes oftálmicos</option>
                                    <option value="5" ${p.id_categoria == 5 ? "selected" : ""}>Soluciones de limpieza</option>
                                    <option value="6" ${p.id_categoria == 6 ? "selected" : ""}>Accesorios</option>
                                    `
                                }
                            </select>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mMarca">Marca</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-crown prefix-icon"></i>
                            <select id="mMarca" class="input-admin">
                                ${
                                  marcasMemoria.length > 0
                                    ? marcasMemoria
                                        .map(
                                          (m) =>
                                            `<option value="${m.id_marca}" ${p.id_marca == m.id_marca ? "selected" : ""}>${BV.escapar(m.nombre)}</option>`,
                                        )
                                        .join("")
                                    : `
                                    <option value="1" ${p.id_marca == 1 ? "selected" : ""}>Ray-Ban</option>
                                    <option value="2" ${p.id_marca == 2 ? "selected" : ""}>Vogue Eyewear</option>
                                    <option value="3" ${p.id_marca == 3 ? "selected" : ""}>Essilor</option>
                                    <option value="4" ${p.id_marca == 4 ? "selected" : ""}>Acuvue</option>
                                    <option value="5" ${p.id_marca == 5 ? "selected" : ""}>Vision Clara (marca propia)</option>
                                    `
                                }
                            </select>
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mMaterial">Material</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-layer-group prefix-icon"></i>
                            <input type="text" id="mMaterial" class="input-admin" placeholder="Ej. Acetato, Titanio, Metal" value="${BV.escapar(p.material || "Acetato")}">
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mColor">Color / acabado</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-palette prefix-icon"></i>
                            <input type="text" id="mColor" class="input-admin" placeholder="Ej. Dorado y vino" value="${BV.escapar(p.color || "")}">
                        </div>
                    </div>
                    <div class="form-field">
                        <label for="mGenero">Género</label>
                        <div class="input-icon-wrapper">
                            <i class="fa-solid fa-venus-mars prefix-icon"></i>
                            <select id="mGenero" class="input-admin">
                                <option value="Unisex" ${p.genero === "Unisex" ? "selected" : ""}>Unisex</option>
                                <option value="Mujer" ${p.genero === "Mujer" ? "selected" : ""}>Mujer</option>
                                <option value="Hombre" ${p.genero === "Hombre" ? "selected" : ""}>Hombre</option>
                                <option value="Infantil" ${p.genero === "Infantil" ? "selected" : ""}>Infantil</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>
        `;

    if (errorImagenes && modalError) {
      modalError.textContent = `No se pudieron cargar todas las imágenes guardadas (${errorImagenes.message}). Puedes seleccionar una de las imágenes predeterminadas.`;
      modalError.hidden = false;
    }

    const selectImg = document.getElementById("mImagenSelect");
    const fileImg = document.getElementById("mImagenFile");
    const previewImg = document.getElementById("mPreviewImg");
    const fileModelo3d = document.getElementById("mModelo3DFile");
    const modelo3dStatus = document.getElementById("mModelo3DStatus");

    if (selectImg) {
      selectImg.addEventListener("change", () => {
        previewImg.src = RUTA_IMAGENES + selectImg.value;
        nuevaImagenBase64 = null;
        nombreNuevaImagen = null;
        if (fileImg) fileImg.value = "";
      });
    }

    if (fileImg) {
      fileImg.addEventListener("change", (e) => {
        const archivo = e.target.files[0];
        if (!archivo) return;

        const lector = new FileReader();
        lector.onload = (evt) => {
          nuevaImagenBase64 = evt.target.result;
          nombreNuevaImagen = archivo.name;
          previewImg.src = nuevaImagenBase64;
        };
        lector.readAsDataURL(archivo);
      });
    }

    if (fileModelo3d) {
      fileModelo3d.addEventListener("change", (e) => {
        const archivo = e.target.files[0];
        if (!archivo) {
          nuevoModelo3dBase64 = null;
          nombreNuevoModelo3d = null;
          return;
        }
        if (!/\.glb$/i.test(archivo.name) || archivo.size > 10 * 1024 * 1024) {
          nuevoModelo3dBase64 = null;
          nombreNuevoModelo3d = null;
          fileModelo3d.value = "";
          if (modalError) {
            modalError.textContent = "Selecciona un archivo .glb de máximo 10 MB.";
            modalError.hidden = false;
          }
          return;
        }

        const lector = new FileReader();
        lector.onerror = () => {
          nuevoModelo3dBase64 = null;
          nombreNuevoModelo3d = null;
          fileModelo3d.value = "";
          if (modalError) {
            modalError.textContent = "No se pudo leer el modelo 3D seleccionado.";
            modalError.hidden = false;
          }
        };
        lector.onload = (evt) => {
          if (typeof evt.target.result !== "string") {
            if (modalError) {
              modalError.textContent = "No se pudo procesar el modelo 3D seleccionado.";
              modalError.hidden = false;
            }
            return;
          }
          nuevoModelo3dBase64 = evt.target.result;
          nombreNuevoModelo3d = archivo.name;
          if (modelo3dStatus) {
            modelo3dStatus.textContent = `Nuevo modelo seleccionado: ${archivo.name}`;
          }
          if (modalError) modalError.hidden = true;
        };
        lector.readAsDataURL(archivo);
      });
    }

    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar producto';

    if (typeof modal.showModal === "function") {
      modal.showModal();
    } else {
      modal.setAttribute("open", "");
    }
  }

  // Abrir Modal de Categoría
  function abrirModalCategoria(categoria = null) {
    tipoModal = "categoria";
    editandoId = categoria ? categoria.id_categoria : null;

    if (modalTitulo) {
      modalTitulo.innerHTML = categoria
        ? `<i class="fa-solid fa-pen-to-square"></i> <span>Editar categoría #${categoria.id_categoria}</span>`
        : `<i class="fa-solid fa-plus-circle"></i> <span>Nueva categoría</span>`;
    }
    if (modalError) modalError.hidden = true;

    const c = categoria || {};

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-tag"></i> Datos de la categoría
                </div>
                <div class="form-field form-grid-full">
                    <label for="mCatNombre">Nombre de la categoría <span class="req">*</span></label>
                    <div class="input-icon-wrapper">
                        <i class="fa-solid fa-tag prefix-icon"></i>
                        <input type="text" id="mCatNombre" class="input-admin" placeholder="Ej. Lentes de contacto" value="${BV.escapar(c.nombre || "")}" required>
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mCatDescripcion">Descripción</label>
                    <textarea id="mCatDescripcion" class="input-admin" rows="3" placeholder="Descripción breve de la categoría">${BV.escapar(c.descripcion || "")}</textarea>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mCatEstado">Estado</label>
                    <div class="input-icon-wrapper">
                        <i class="fa-solid fa-toggle-on prefix-icon"></i>
                        <select id="mCatEstado" class="input-admin">
                            <option value="Activo" ${c.estado !== "Inactivo" ? "selected" : ""}>Activo</option>
                            <option value="Inactivo" ${c.estado === "Inactivo" ? "selected" : ""}>Inactivo</option>
                        </select>
                    </div>
                </div>
            </div>
        `;

    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar categoría';

    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // Abrir Modal de Marca
  function abrirModalMarca(marca = null) {
    tipoModal = "marca";
    editandoId = marca ? marca.id_marca : null;

    if (modalTitulo) {
      modalTitulo.innerHTML = marca
        ? `<i class="fa-solid fa-pen-to-square"></i> <span>Editar marca #${marca.id_marca}</span>`
        : `<i class="fa-solid fa-plus-circle"></i> <span>Nueva marca</span>`;
    }
    if (modalError) modalError.hidden = true;

    const m = marca || {};

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title">
                    <i class="fa-solid fa-copyright"></i> Datos de la marca
                </div>
                <div class="form-field form-grid-full">
                    <label for="mMarcaNombre">Nombre de la marca <span class="req">*</span></label>
                    <div class="input-icon-wrapper">
                        <i class="fa-solid fa-copyright prefix-icon"></i>
                        <input type="text" id="mMarcaNombre" class="input-admin" placeholder="Ej. Ray-Ban" value="${BV.escapar(m.nombre || "")}" required>
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mMarcaPais">País de origen</label>
                    <div class="input-icon-wrapper">
                        <i class="fa-solid fa-earth-americas prefix-icon"></i>
                        <input type="text" id="mMarcaPais" class="input-admin" placeholder="Ej. Italia" value="${BV.escapar(m.pais_origen || "")}">
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mMarcaEstado">Estado</label>
                    <div class="input-icon-wrapper">
                        <i class="fa-solid fa-toggle-on prefix-icon"></i>
                        <select id="mMarcaEstado" class="input-admin">
                            <option value="Activo" ${m.estado !== "Inactivo" ? "selected" : ""}>Activo</option>
                            <option value="Inactivo" ${m.estado === "Inactivo" ? "selected" : ""}>Inactivo</option>
                        </select>
                    </div>
                </div>
            </div>
        `;

    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar marca';

    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // ── Abrir Modal de Compra ─────────────────────────────────────
  function abrirModalCompra() {
    tipoModal = "compra";
    editandoId = null;
    if (modalTitulo)
      modalTitulo.innerHTML =
        '<i class="fa-solid fa-file-invoice-dollar"></i> <span>Nueva orden de compra</span>';
    if (modalError) modalError.hidden = true;

    const opcProveedores = proveedoresMemoria
      .map(
        (p) =>
          `<option value="${p.codigo_proveedor}">${BV.escapar(p.nombre)}</option>`,
      )
      .join("");

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title"><i class="fa-solid fa-file-invoice-dollar"></i> Datos de la orden</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mCompraComprobante">N° Comprobante <span class="req">*</span></label>
                        <input type="text" id="mCompraComprobante" class="input-admin" placeholder="Ej. FAC-001" required>
                    </div>
                    <div class="form-field">
                        <label for="mCompraProveedor">Proveedor <span class="req">*</span></label>
                        <select id="mCompraProveedor" class="input-admin">
                            <option value="">-- Seleccionar --</option>
                            ${opcProveedores}
                        </select>
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mCompraTotal">Total <span class="req">*</span></label>
                        <input type="number" id="mCompraTotal" class="input-admin" placeholder="0.00" min="0" step="0.01" required>
                    </div>
                    <div class="form-field">
                        <label for="mCompraEstado">Estado</label>
                        <select id="mCompraEstado" class="input-admin">
                            <option value="Confirmada">Confirmada</option>
                            <option value="Pendiente">Pendiente</option>
                            <option value="Cancelada">Cancelada</option>
                        </select>
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mCompraObs">Observaciones</label>
                    <textarea id="mCompraObs" class="input-admin" rows="2" placeholder="Notas adicionales..."></textarea>
                </div>
            </div>
        `;
    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar compra';
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // ── Abrir Modal de Venta ─────────────────────────────────────
  async function abrirModalVenta() {
    await Promise.all([
      cargarProductos(),
      cargarUsuarios(),
      cargarPromociones(),
    ]);
    tipoModal = "venta";
    editandoId = null;
    if (modalTitulo)
      modalTitulo.innerHTML =
        '<i class="fa-solid fa-cash-register"></i> <span>Nueva venta</span>';
    if (modalError) modalError.hidden = true;

    const clientes = usuariosMemoria.filter((u) => u.rol === "Cliente");
    const productos = productosMemoria.filter((p) => p.estado === "Activo");
    const opcClientes = clientes
      .map(
        (u) =>
          `<option value="${u.id_usuario}">${BV.escapar(u.nombre + " " + u.apellido)}</option>`,
      )
      .join("");
    const opcProductos = productos
      .map(
        (p) =>
          `<option value="${p.id}">${BV.escapar(p.nombre)} (${BV.moneda(p.precio)})</option>`,
      )
      .join("");

    const opcPromociones = promosMemoria
      .filter((p) => p.estado === "Activo")
      .map(
        (p) =>
          `<option value="${p.codigo_promocion}">${BV.escapar(p.nombre)} (${p.tipo_descuento === "porcentaje" ? p.valor_descuento + "%" : BV.moneda(p.valor_descuento)})</option>`,
      )
      .join("");

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title"><i class="fa-solid fa-cash-register"></i> Datos de la venta</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mVentaCliente">Cliente <span class="req">*</span></label>
                        <select id="mVentaCliente" class="input-admin">
                            <option value="">-- Seleccionar --</option>
                            ${opcClientes}
                        </select>
                    </div>
                    <div class="form-field">
                        <label for="mVentaProducto">Producto <span class="req">*</span></label>
                        <select id="mVentaProducto" class="input-admin" required>
                            <option value="">-- Seleccionar --</option>
                            ${opcProductos}
                        </select>
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mVentaCantidad">Cantidad <span class="req">*</span></label>
                        <input type="number" id="mVentaCantidad" class="input-admin" value="1" min="1" step="1" required>
                    </div>
                    <div class="form-field">
                        <label for="mVentaTotal">Subtotal</label>
                        <input type="number" id="mVentaTotal" class="input-admin" placeholder="0.00" readonly>
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mVentaEstado">Estado</label>
                        <select id="mVentaEstado" class="input-admin">
                            <option value="Pagada">Pagada</option>
                            <option value="Pendiente">Pendiente</option>
                        </select>
                    </div>
                    <div class="form-field">
                        <label for="mVentaEsCotiz">¿Es cotización?</label>
                        <select id="mVentaEsCotiz" class="input-admin">
                            <option value="0">No</option>
                            <option value="1">Sí</option>
                        </select>
                    </div>
                </div>
                ${
                  opcPromociones
                    ? `
                <div class="form-field form-grid-full">
                    <label for="mVentaPromo">Promoción (opcional)</label>
                    <select id="mVentaPromo" class="input-admin">
                        <option value="">Sin promoción</option>
                        ${opcPromociones}
                    </select>
                </div>`
                    : ""
                }
            </div>
        `;
    const productoSelect = document.getElementById("mVentaProducto");
    const cantidadInput = document.getElementById("mVentaCantidad");
    const subtotalInput = document.getElementById("mVentaTotal");
    const actualizarSubtotal = () => {
      const producto = productos.find(
        (p) => String(p.id) === productoSelect.value,
      );
      const cantidad = Number(cantidadInput.value);
      subtotalInput.value =
        producto && Number.isInteger(cantidad) && cantidad > 0
          ? (Number(producto.precio) * cantidad).toFixed(2)
          : "";
    };
    productoSelect.addEventListener("change", actualizarSubtotal);
    cantidadInput.addEventListener("input", actualizarSubtotal);
    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Registrar venta';
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
    if (promocionesError && modalError) {
      modalError.textContent =
        "No se pudieron cargar las promociones. La venta se puede guardar sin descuento.";
      modalError.hidden = false;
    }
  }

  // ── Abrir Modal de Cita ─────────────────────────────────────
  function abrirModalCita(cita = null) {
    tipoModal = "cita";
    editandoId = cita ? cita.id_cita : null;
    if (modalTitulo)
      modalTitulo.innerHTML = cita
        ? `<i class="fa-solid fa-calendar-check"></i> <span>Editar cita #${cita.id_cita}</span>`
        : '<i class="fa-solid fa-calendar-plus"></i> <span>Nueva cita</span>';
    if (modalError) modalError.hidden = true;

    const clientes = usuariosMemoria.filter((u) => u.rol === "Cliente");
    const staff = usuariosMemoria.filter(
      (u) => u.rol === "Administrador" || u.rol === "Vendedor",
    );
    const opcClientes = clientes
      .map(
        (u) =>
          `<option value="${u.id_usuario}" ${cita && cita.id_cliente == u.id_usuario ? "selected" : ""}>${BV.escapar(u.nombre + " " + u.apellido)}</option>`,
      )
      .join("");
    const opcStaff = staff
      .map(
        (u) =>
          `<option value="${u.id_usuario}" ${cita && cita.id_usuario_atiende == u.id_usuario ? "selected" : ""}>${BV.escapar(u.nombre + " " + u.apellido)}</option>`,
      )
      .join("");

    const c = cita || {};
    const fechaHoraVal = c.fecha_hora
      ? c.fecha_hora.replace(" ", "T").substring(0, 16)
      : "";

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title"><i class="fa-solid fa-calendar-check"></i> Datos de la cita</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mCitaCliente">Cliente <span class="req">*</span></label>
                        <select id="mCitaCliente" class="input-admin">
                            <option value="">-- Seleccionar --</option>
                            ${opcClientes}
                        </select>
                    </div>
                    <div class="form-field">
                        <label for="mCitaAtiende">Atendido por</label>
                        <select id="mCitaAtiende" class="input-admin">
                            <option value="">-- Seleccionar --</option>
                            ${opcStaff}
                        </select>
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mCitaFechaHora">Fecha y hora <span class="req">*</span></label>
                        <input type="datetime-local" id="mCitaFechaHora" class="input-admin" value="${fechaHoraVal}" required>
                    </div>
                    <div class="form-field">
                        <label for="mCitaEstado">Estado</label>
                        <select id="mCitaEstado" class="input-admin">
                            <option value="Programada" ${!c.estado || c.estado === "Programada" ? "selected" : ""}>Programada</option>
                            <option value="Confirmada" ${c.estado === "Confirmada" ? "selected" : ""}>Confirmada</option>
                            <option value="Completada" ${c.estado === "Completada" ? "selected" : ""}>Completada</option>
                            <option value="Cancelada" ${c.estado === "Cancelada" ? "selected" : ""}>Cancelada</option>
                            <option value="No asistio" ${c.estado === "No asistio" ? "selected" : ""}>No asistió</option>
                        </select>
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mCitaMotivo">Motivo <span class="req">*</span></label>
                    <input type="text" id="mCitaMotivo" class="input-admin" value="${BV.escapar(c.motivo || "")}" placeholder="Ej. Examen visual" required>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mCitaObs">Observaciones</label>
                    <textarea id="mCitaObs" class="input-admin" rows="2">${BV.escapar(c.observaciones || "")}</textarea>
                </div>
            </div>
        `;
    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar cita';
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // ── Abrir Modal de Receta ─────────────────────────────────────
  function abrirModalReceta() {
    tipoModal = "receta";
    editandoId = null;
    if (modalTitulo)
      modalTitulo.innerHTML =
        '<i class="fa-solid fa-file-medical"></i> <span>Nueva receta óptica</span>';
    if (modalError) modalError.hidden = true;

    const clientes = usuariosMemoria.filter((u) => u.rol === "Cliente");
    const opcClientes = clientes
      .map(
        (u) =>
          `<option value="${u.id_usuario}">${BV.escapar(u.nombre + " " + u.apellido)}</option>`,
      )
      .join("");

    const hoy = new Date().toISOString().split("T")[0];
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    const unAnio = d.toISOString().split("T")[0];

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title"><i class="fa-solid fa-file-medical"></i> Datos de la receta</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mRecetaCliente">Cliente <span class="req">*</span></label>
                        <select id="mRecetaCliente" class="input-admin">
                            <option value="">-- Seleccionar --</option>
                            ${opcClientes}
                        </select>
                    </div>
                    <div class="form-field">
                        <label for="mRecetaDiagnostico">Diagnóstico</label>
                        <input type="text" id="mRecetaDiagnostico" class="input-admin" placeholder="Ej. Miopía moderada">
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mRecetaEmision">Fecha emisión <span class="req">*</span></label>
                        <input type="date" id="mRecetaEmision" class="input-admin" value="${hoy}" required>
                    </div>
                    <div class="form-field">
                        <label for="mRecetaVencimiento">Fecha vencimiento <span class="req">*</span></label>
                        <input type="date" id="mRecetaVencimiento" class="input-admin" value="${unAnio}" required>
                    </div>
                </div>
                <div class="form-section-title" style="margin-top:10px;"><i class="fa-solid fa-eye"></i> Ojo derecho (OD)</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mOdEsfera">Esfera</label>
                        <input type="number" id="mOdEsfera" class="input-admin" placeholder="0.00" step="0.25">
                    </div>
                    <div class="form-field">
                        <label for="mOdCilindro">Cilindro</label>
                        <input type="number" id="mOdCilindro" class="input-admin" placeholder="0.00" step="0.25">
                    </div>
                </div>
                <div class="form-section-title" style="margin-top:10px;"><i class="fa-solid fa-eye"></i> Ojo izquierdo (OI)</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mOiEsfera">Esfera</label>
                        <input type="number" id="mOiEsfera" class="input-admin" placeholder="0.00" step="0.25">
                    </div>
                    <div class="form-field">
                        <label for="mOiCilindro">Cilindro</label>
                        <input type="number" id="mOiCilindro" class="input-admin" placeholder="0.00" step="0.25">
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mRecetaEntidad">Entidad examinadora</label>
                        <input type="text" id="mRecetaEntidad" class="input-admin" value="Óptica Boutique de la Visión">
                    </div>
                    <div class="form-field">
                        <label for="mRecetaOptometra">Optómetra</label>
                        <input type="text" id="mRecetaOptometra" class="input-admin" value="Dr. Optómetra">
                    </div>
                </div>
            </div>
        `;
    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar receta';
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // ── Abrir Modal de Devolución ─────────────────────────────────
  function abrirModalDevolucion() {
    tipoModal = "devolucion";
    editandoId = null;
    if (modalTitulo)
      modalTitulo.innerHTML =
        '<i class="fa-solid fa-rotate-left"></i> <span>Registrar devolución</span>';
    if (modalError) modalError.hidden = true;

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title"><i class="fa-solid fa-rotate-left"></i> Datos de la devolución</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mDevMotivo">Motivo <span class="req">*</span></label>
                        <select id="mDevMotivo" class="input-admin">
                            <option value="Producto defectuoso">Producto defectuoso</option>
                            <option value="Cambio de formula">Cambio de fórmula</option>
                            <option value="Ajuste o talla incorrecta">Ajuste o talla incorrecta</option>
                            <option value="Cliente se arrepintio">Cliente se arrepintió</option>
                            <option value="Otro">Otro</option>
                        </select>
                    </div>
                    <div class="form-field">
                        <label for="mDevCantidad">Cantidad <span class="req">*</span></label>
                        <input type="number" id="mDevCantidad" class="input-admin" placeholder="1" min="1" value="1" required>
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mDevVenta">Código de venta <span class="req">*</span></label>
                    <input type="number" id="mDevVenta" class="input-admin" placeholder="Ej. 5" min="1" required>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mDevObs">Observaciones</label>
                    <textarea id="mDevObs" class="input-admin" rows="3" placeholder="Descripción adicional..."></textarea>
                </div>
            </div>
        `;
    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Registrar devolución';
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // ── Abrir Modal de Reporte ────────────────────────────────────
  function abrirModalReporte() {
    tipoModal = "reporte";
    editandoId = null;
    if (modalTitulo)
      modalTitulo.innerHTML =
        '<i class="fa-solid fa-file-circle-plus"></i> <span>Generar reporte</span>';
    if (modalError) modalError.hidden = true;

    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title"><i class="fa-solid fa-file-circle-plus"></i> Datos del reporte</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mRepTitulo">Título <span class="req">*</span></label>
                        <input type="text" id="mRepTitulo" class="input-admin" placeholder="Ej. Reporte de ventas Octubre" required>
                    </div>
                    <div class="form-field">
                        <label for="mRepTipo">Tipo <span class="req">*</span></label>
                        <select id="mRepTipo" class="input-admin">
                            <option value="General">General</option>
                            <option value="Ventas">Ventas</option>
                            <option value="Existencias">Existencias</option>
                            <option value="Clientes">Clientes</option>
                            <option value="Recetas">Recetas</option>
                            <option value="Citas">Citas</option>
                        </select>
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mRepDesc">Descripción</label>
                    <textarea id="mRepDesc" class="input-admin" rows="3" placeholder="Descripción del reporte (el contenido se genera automáticamente según el tipo)"></textarea>
                </div>
            </div>
        `;
    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-file-circle-plus"></i> Generar reporte';
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // Guardar cambios del Formulario del Modal
  if (formModal) {
    formModal.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (modalError) modalError.hidden = true;

      if (tipoModal === "producto") {
        const nombre = document.getElementById("mNombre").value.trim();
        const descripcion = document
          .getElementById("mDescripcion")
          .value.trim();
        const precio = parseFloat(document.getElementById("mPrecio").value);
        const existencia_actual = parseInt(
          document.getElementById("mStock").value,
          10,
        );
        const existencia_minima = parseInt(
          document.getElementById("mMinimo").value,
          10,
        );
        const id_categoria = parseInt(
          document.getElementById("mCategoria").value,
          10,
        );
        const id_marca = parseInt(document.getElementById("mMarca").value, 10);
        const material = document.getElementById("mMaterial").value.trim();
        const color = document.getElementById("mColor").value.trim();
        const genero = document.getElementById("mGenero").value;
        let imagenFinal = document.getElementById("mImagenSelect").value;
        let modelo3dFinal = document.getElementById("mModelo3D").value || null;
        const archivoModelo3d = document.getElementById("mModelo3DFile");

        if (!nombre || isNaN(precio)) {
          if (modalError) {
            modalError.textContent =
              "Por favor completa todos los campos obligatorios.";
            modalError.hidden = false;
          }
          return;
        }

        try {
          if (
            archivoModelo3d.files.length > 0 &&
            (!nuevoModelo3dBase64 || !nombreNuevoModelo3d)
          ) {
            throw new Error("Espera a que termine de procesarse el modelo GLB.");
          }
          if (nuevaImagenBase64 && nombreNuevaImagen) {
            const resUpload = await Api.post("/api/upload-imagen", {
              nombreArchivo: nombreNuevaImagen,
              base64Data: nuevaImagenBase64,
            });
            imagenFinal = resUpload.filename;
          }
          if (nuevoModelo3dBase64 && nombreNuevoModelo3d) {
            const resModelo3d = await Api.post("/api/upload-modelo-3d", {
              nombreArchivo: nombreNuevoModelo3d,
              base64Data: nuevoModelo3dBase64,
            });
            modelo3dFinal = resModelo3d.filename;
          }

          const datos = {
            nombre,
            descripcion,
            precio,
            imagen: imagenFinal,
            modelo_3d: modelo3dFinal,
            existencia_actual,
            existencia_minima,
            id_categoria,
            id_marca,
            material,
            color: color || null,
            genero,
            estado: "Activo",
          };

          if (editandoId) {
            await Api.put("/api/productos/" + editandoId, datos);
          } else {
            await Api.post("/api/productos", datos);
          }
          modal.close();
          await cargarProductos();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar el producto.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "categoria") {
        const nombre = document.getElementById("mCatNombre").value.trim();
        const descripcion = document
          .getElementById("mCatDescripcion")
          .value.trim();
        const estado = document.getElementById("mCatEstado").value;

        if (!nombre) {
          if (modalError) {
            modalError.textContent =
              "El nombre de la categoría es obligatorio.";
            modalError.hidden = false;
          }
          return;
        }

        try {
          const datos = { nombre, descripcion, estado };
          if (editandoId) {
            await Api.put("/api/categorias/" + editandoId, datos);
          } else {
            await Api.post("/api/categorias", datos);
          }
          modal.close();
          await cargarCategorias();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar la categoría.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "marca") {
        const nombre = document.getElementById("mMarcaNombre").value.trim();
        const pais_origen = document.getElementById("mMarcaPais").value.trim();
        const estado = document.getElementById("mMarcaEstado").value;

        if (!nombre) {
          if (modalError) {
            modalError.textContent = "El nombre de la marca es obligatorio.";
            modalError.hidden = false;
          }
          return;
        }

        try {
          const datos = { nombre, pais_origen, estado };
          if (editandoId) {
            await Api.put("/api/marcas/" + editandoId, datos);
          } else {
            await Api.post("/api/marcas", datos);
          }
          modal.close();
          await cargarMarcas();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar la marca.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "usuario") {
        const valor = (id) => document.getElementById(id).value.trim();
        const datos = {
          nombre: valor("mUsrNombre"),
          apellido: valor("mUsrApellido"),
          tipo_documento: valor("mUsrTipoDoc"),
          num_documento: valor("mUsrDocumento"),
          telefono: valor("mUsrTelefono"),
          correo: valor("mUsrCorreo"),
          direccion: valor("mUsrDireccion"),
          fecha_nacimiento: valor("mUsrFechaNac"),
          id_rol: parseInt(valor("mUsrRol"), 10),
          estado: valor("mUsrEstado"),
        };
        const contrasena = document.getElementById("mUsrContrasena").value;
        if (contrasena) datos.contrasena = contrasena;

        let errorValidacion = null;
        if (
          !datos.nombre ||
          !datos.apellido ||
          !datos.num_documento ||
          !datos.telefono
        ) {
          errorValidacion = "Por favor completa todos los campos obligatorios.";
        } else if (contrasena && contrasena.length < 8) {
          errorValidacion = "La contraseña debe tener al menos 8 caracteres.";
        }
        if (errorValidacion) {
          if (modalError) {
            modalError.textContent = errorValidacion;
            modalError.hidden = false;
          }
          return;
        }

        try {
          if (editandoId) {
            await Api.put("/api/usuarios/" + editandoId, datos);
          } else {
            await Api.post("/api/usuarios", datos);
          }
          modal.close();
          cargarUsuarios();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar el usuario.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "proveedor") {
        const nombre = document.getElementById("mProvNombre").value.trim();
        const nit = document.getElementById("mProvNit").value.trim();
        const telefono = document.getElementById("mProvTelefono").value.trim();
        const correo = document.getElementById("mProvCorreo").value.trim();
        const direccion = document
          .getElementById("mProvDireccion")
          .value.trim();
        const estado = document.getElementById("mProvEstado").value;

        if (!nombre || !nit || !telefono || !correo) {
          if (modalError) {
            modalError.textContent =
              "Nombre, NIT, teléfono y correo son obligatorios.";
            modalError.hidden = false;
          }
          return;
        }

        try {
          const datos = { nombre, nit, telefono, correo, direccion, estado };
          if (editandoId) {
            await Api.put("/api/proveedores/" + editandoId, datos);
          } else {
            await Api.post("/api/proveedores", datos);
          }
          modal.close();
          cargarProveedores();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar el proveedor.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "promocion") {
        const nombre = document.getElementById("mPromoNombre").value.trim();
        const descripcion = document.getElementById("mPromoDesc").value.trim();
        const tipo_descuento = document.getElementById("mPromoTipo").value;
        const valor_descuento = parseFloat(
          document.getElementById("mPromoValor").value,
        );
        const fecha_inicio =
          document.getElementById("mPromoInicio").value || null;
        const fecha_fin = document.getElementById("mPromoFin").value || null;
        const estado = document.getElementById("mPromoEstado").value;

        if (!nombre || isNaN(valor_descuento)) {
          if (modalError) {
            modalError.textContent =
              "Nombre y valor del descuento son obligatorios.";
            modalError.hidden = false;
          }
          return;
        }

        try {
          const datos = {
            nombre,
            descripcion,
            tipo_descuento,
            valor_descuento,
            fecha_inicio,
            fecha_fin,
            estado,
          };
          if (editandoId) {
            await Api.put("/api/promociones/" + editandoId, datos);
          } else {
            await Api.post("/api/promociones", datos);
          }
          modal.close();
          cargarPromociones();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar la promoción.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "compra") {
        const comprobante = document
          .getElementById("mCompraComprobante")
          .value.trim();
        const id_proveedor = document.getElementById("mCompraProveedor").value;
        const total = parseFloat(document.getElementById("mCompraTotal").value);
        const estado = document.getElementById("mCompraEstado").value;
        const observaciones = document
          .getElementById("mCompraObs")
          .value.trim();

        if (!comprobante || isNaN(total)) {
          if (modalError) {
            modalError.textContent = "Comprobante y total son obligatorios.";
            modalError.hidden = false;
          }
          return;
        }
        try {
          await Api.post("/api/compras", {
            comprobante,
            id_proveedor: id_proveedor || null,
            total,
            estado,
            observaciones,
          });
          modal.close();
          cargarCompras();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar la compra.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "venta") {
        const id_usuario = document.getElementById("mVentaCliente").value;
        const id_producto = parseInt(
          document.getElementById("mVentaProducto").value,
          10,
        );
        const cantidad = Number(
          document.getElementById("mVentaCantidad").value,
        );
        const estado = document.getElementById("mVentaEstado").value;
        const es_cotizacion = parseInt(
          document.getElementById("mVentaEsCotiz").value,
          10,
        );
        const estadoVenta = es_cotizacion ? "Pendiente" : estado;
        const promoEl = document.getElementById("mVentaPromo");
        const codigo_promocion =
          promoEl && promoEl.value ? promoEl.value : null;

        if (
          !id_usuario ||
          !Number.isInteger(id_producto) ||
          !Number.isInteger(cantidad) ||
          cantidad < 1
        ) {
          if (modalError) {
            modalError.textContent =
              "Selecciona un cliente y un producto e indica una cantidad válida.";
            modalError.hidden = false;
          }
          return;
        }
        try {
          await Api.post("/api/ventas", {
            id_usuario,
            items: [{ id_producto, cantidad }],
            estado: estadoVenta,
            observaciones: es_cotizacion ? "[Cotización]" : null,
            codigo_promocion,
          });
          modal.close();
          await Promise.all([cargarVentas(), cargarProductos()]);
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al registrar la venta.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "cita") {
        const id_cliente = document.getElementById("mCitaCliente").value;
        const id_usuario_atiende =
          document.getElementById("mCitaAtiende").value;
        const fecha_hora = document.getElementById("mCitaFechaHora").value;
        const estado = document.getElementById("mCitaEstado").value;
        const motivo = document.getElementById("mCitaMotivo").value.trim();
        const observaciones = document.getElementById("mCitaObs").value.trim();

        if (!id_cliente || !fecha_hora || !motivo) {
          if (modalError) {
            modalError.textContent =
              "Cliente, fecha/hora y motivo son obligatorios.";
            modalError.hidden = false;
          }
          return;
        }
        try {
          const datos = {
            id_cliente,
            id_usuario_atiende: id_usuario_atiende || null,
            fecha_hora,
            estado,
            motivo,
            observaciones,
          };
          if (editandoId) {
            await Api.put("/api/citas/" + editandoId, datos);
          } else {
            await Api.post("/api/citas-admin", datos);
          }
          modal.close();
          await cargarCitas();
        } catch (err) {
          if (modalError) {
            modalError.textContent = err.message || "Error al guardar la cita.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "receta") {
        const id_usuario = document.getElementById("mRecetaCliente").value;
        const diagnostico = document
          .getElementById("mRecetaDiagnostico")
          .value.trim();
        const fecha_emision = document.getElementById("mRecetaEmision").value;
        const fecha_vencimiento =
          document.getElementById("mRecetaVencimiento").value;
        const od_esfera = document.getElementById("mOdEsfera").value || null;
        const od_cilindro =
          document.getElementById("mOdCilindro").value || null;
        const oi_esfera = document.getElementById("mOiEsfera").value || null;
        const oi_cilindro =
          document.getElementById("mOiCilindro").value || null;
        const entidad_examinadora = document
          .getElementById("mRecetaEntidad")
          .value.trim();
        const optometra = document
          .getElementById("mRecetaOptometra")
          .value.trim();

        if (!id_usuario || !fecha_emision || !fecha_vencimiento) {
          if (modalError) {
            modalError.textContent = "Cliente y fechas son obligatorios.";
            modalError.hidden = false;
          }
          return;
        }
        try {
          await Api.post("/api/recetas", {
            id_usuario,
            diagnostico,
            fecha_emision,
            fecha_vencimiento,
            od_esfera,
            od_cilindro,
            oi_esfera,
            oi_cilindro,
            entidad_examinadora,
            optometra,
          });
          modal.close();
          await cargarRecetas();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al guardar la receta.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "devolucion") {
        const motivo = document.getElementById("mDevMotivo").value;
        const cantidad = parseInt(
          document.getElementById("mDevCantidad").value,
          10,
        );
        const codigo_venta = document.getElementById("mDevVenta").value;
        const observaciones = document.getElementById("mDevObs").value.trim();

        if (!motivo || isNaN(cantidad) || cantidad < 1 || !codigo_venta) {
          if (modalError) {
            modalError.textContent =
              "Motivo, cantidad y código de una venta pagada son obligatorios.";
            modalError.hidden = false;
          }
          return;
        }
        try {
          await Api.post("/api/devoluciones", {
            motivo,
            cantidad,
            codigo_venta,
            observaciones,
          });
          modal.close();
          await cargarDevoluciones();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al registrar la devolución.";
            modalError.hidden = false;
          }
        }
      } else if (tipoModal === "reporte") {
        const titulo = document.getElementById("mRepTitulo").value.trim();
        const tipo = document.getElementById("mRepTipo").value;
        const descripcion = document.getElementById("mRepDesc").value.trim();

        if (!titulo) {
          if (modalError) {
            modalError.textContent = "El título es obligatorio.";
            modalError.hidden = false;
          }
          return;
        }
        try {
          await Api.post("/api/reportes", { titulo, tipo, descripcion });
          modal.close();
          await cargarReportes();
        } catch (err) {
          if (modalError) {
            modalError.textContent =
              err.message || "Error al generar el reporte.";
            modalError.hidden = false;
          }
        }
      } else {
        modal.close();
      }
    });
  }

  // Botón Cancelar y Cerrar (X) del Modal
  function cerrarModal() {
    if (typeof modal.close === "function") modal.close();
    else modal.removeAttribute("open");
  }

  if (modalCancelar) modalCancelar.addEventListener("click", cerrarModal);

  const modalCloseBtn = document.getElementById("modalCloseBtn");
  if (modalCloseBtn) modalCloseBtn.addEventListener("click", cerrarModal);

  // Cerrar al hacer clic en el backdrop fuera del modal
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) cerrarModal();
    });
  }

  const cerrarEstadoVenta = document.getElementById("cerrarModalEstadoVenta");
  const cancelarEstadoVenta = document.getElementById("cancelarEstadoVenta");
  if (cerrarEstadoVenta) {
    cerrarEstadoVenta.addEventListener("click", cerrarModalEstadoVenta);
  }
  if (cancelarEstadoVenta) {
    cancelarEstadoVenta.addEventListener("click", cerrarModalEstadoVenta);
  }

  if (modalEstadoVenta) {
    modalEstadoVenta.addEventListener("click", (event) => {
      if (event.target === modalEstadoVenta) cerrarModalEstadoVenta();
    });
  }

  if (formEstadoVenta) {
    formEstadoVenta.addEventListener("submit", async (event) => {
      event.preventDefault();
      const opcionSeleccionada = formEstadoVenta.querySelector(
        'input[name="nuevoEstado"]:checked',
      );
      if (!opcionSeleccionada) {
        errorEstadoVenta.textContent = "Selecciona un estado para continuar.";
        errorEstadoVenta.hidden = false;
        return;
      }

      const id = formEstadoVenta.dataset.ventaId;
      if (!id) {
        errorEstadoVenta.textContent = "No se encontró la venta que quieres actualizar.";
        errorEstadoVenta.hidden = false;
        return;
      }

      if (opcionSeleccionada.value === formEstadoVenta.dataset.estadoActual) {
        cerrarModalEstadoVenta();
        return;
      }

      errorEstadoVenta.hidden = true;
      if (guardarEstadoVenta) guardarEstadoVenta.disabled = true;
      try {
        await Api.put("/api/ventas/" + encodeURIComponent(id), {
          estado: opcionSeleccionada.value,
        });
        cerrarModalEstadoVenta();
        await cargarVentas();
      } catch (error) {
        errorEstadoVenta.textContent =
          error.message || "No se pudo actualizar el estado de la venta.";
        errorEstadoVenta.hidden = false;
      } finally {
        if (guardarEstadoVenta) guardarEstadoVenta.disabled = false;
      }
    });
  }

  // Función para cambiar de pestaña en el inventario
  function cambiarTabInventario(tab) {
    tabActual = tab;
    document.querySelectorAll(".inv-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.invTab === tab);
    });
    document.querySelectorAll(".inv-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `invPanel-${tab}`);
    });

    // Actualizar botón de acción principal de la cabecera
    const btnNuevo = document.getElementById("btnNuevoInventario");
    if (btnNuevo) {
      if (tab === "productos") {
        btnNuevo.setAttribute("data-nuevo", "producto");
        btnNuevo.innerHTML = '<i class="fa-solid fa-plus"></i> Nuevo producto';
      } else if (tab === "marcas") {
        btnNuevo.setAttribute("data-nuevo", "marca");
        btnNuevo.innerHTML = '<i class="fa-solid fa-plus"></i> Nueva marca';
      } else if (tab === "categorias") {
        btnNuevo.setAttribute("data-nuevo", "categoria");
        btnNuevo.innerHTML = '<i class="fa-solid fa-plus"></i> Nueva categoría';
      }
    }
  }

  // Delegación de eventos para clicks en botones, tabs y tablas
  document.addEventListener("click", async (e) => {
    const btnSuspender = e.target.closest("[data-suspender]");
    if (btnSuspender) {
      e.preventDefault();
      const tipo = btnSuspender.dataset.tipoSuspension;
      const id = btnSuspender.dataset.suspender;
      const suspendido = btnSuspender.dataset.suspendido !== "true";
      const accion = suspendido ? "suspender" : "reactivar";
      const recargar = {
        producto: cargarProductos,
        marca: cargarMarcas,
        categoria: cargarCategorias,
        usuario: cargarUsuarios,
        proveedor: cargarProveedores,
        venta: cargarVentas,
        devolucion: cargarDevoluciones,
        compra: cargarCompras,
        cita: cargarCitas,
        receta: cargarRecetas,
        promocion: cargarPromociones,
        reporte: cargarReportes,
      }[tipo];

      if (!recargar) return;
      if ((tipo === "producto" || tipo === "usuario") && suspendido) {
        abrirModalMotivoSuspension(tipo, id);
        return;
      }
      if (
        confirm(
          `¿Deseas ${accion} este registro? ${suspendido ? "Podrás reactivarlo después." : ""}`,
        )
      ) {
        try {
          await Api.put("/api/suspensiones", { tipo, id, suspendido });
          const clave = claveSuspension(tipo, id);
          if (suspendido) suspensionesMemoria.add(clave);
          else suspensionesMemoria.delete(clave);
          let errorLocal = null;
          if (!suspendido && (tipo === "producto" || tipo === "usuario")) {
            try {
              quitarReporteSuspensionLocal(tipo, id);
            } catch (error) {
              errorLocal = error;
              console.error("No se pudo borrar el reporte local de suspensión:", error);
            }
          }
          await recargar();
          if (tipo === "producto" || tipo === "usuario") {
            await cargarReportesSuspension();
          }
          if (errorLocal) {
            alert(
              `El registro se reactivó, pero no se pudo borrar el reporte de este navegador: ${errorLocal.message}`,
            );
          }
        } catch (err) {
          alert(`No se pudo ${accion} el registro: ${err.message}`);
        }
      }
      return;
    }

    // Clic en pestaña interna de citas
    const citasTabBtn = e.target.closest("[data-citas-tab]");
    if (citasTabBtn) {
      e.preventDefault();
      cambiarTabCitas(citasTabBtn.dataset.citasTab);
      return;
    }

    // Clic en eliminar bloqueo de calendario
    const btnEliminarBloqueo = e.target.closest("[data-eliminar-bloqueo]");
    if (btnEliminarBloqueo) {
      e.preventDefault();
      const idBloqueo = btnEliminarBloqueo.dataset.eliminarBloqueo;
      if (
        confirm(
          "¿Deseas desbloquear este periodo del calendario? Los usuarios podrán volver a agendar citas en estas fechas.",
        )
      ) {
        btnEliminarBloqueo.disabled = true;
        try {
          await Api.del("/api/calendario/bloqueos/" + idBloqueo);
          await cargarBloqueosCalendario();
        } catch (err) {
          alert("Error al desbloquear periodo: " + (err.message || err));
        } finally {
          btnEliminarBloqueo.disabled = false;
        }
      }
      return;
    }

    // Clic en pestaña de inventario
    const tabBtn = e.target.closest("[data-inv-tab]");
    if (tabBtn) {
      e.preventDefault();
      cambiarTabInventario(tabBtn.dataset.invTab);
      return;
    }

    // Nuevo Usuario
    const btnNuevoUsuario = e.target.closest('[data-nuevo="usuario"]');
    if (btnNuevoUsuario) {
      e.preventDefault();
      abrirModalUsuario();
      return;
    }

    // Editar Usuario
    const btnEditUsuario = e.target.closest("[data-editar-usuario]");
    if (btnEditUsuario) {
      e.preventDefault();
      const id = btnEditUsuario.dataset.editarUsuario;
      const usuario = usuariosMemoria.find(
        (u) => String(u.id_usuario) === String(id),
      );
      if (usuario) abrirModalUsuario(usuario);
      return;
    }

    // Nuevo Producto
    const btnNuevoProd = e.target.closest('[data-nuevo="producto"]');
    if (btnNuevoProd) {
      e.preventDefault();
      abrirModalProducto();
      return;
    }

    // Nueva Categoría
    const btnNuevoCat = e.target.closest('[data-nuevo="categoria"]');
    if (btnNuevoCat) {
      e.preventDefault();
      abrirModalCategoria();
      return;
    }

    // Nueva Marca
    const btnNuevoMarca = e.target.closest('[data-nuevo="marca"]');
    if (btnNuevoMarca) {
      e.preventDefault();
      abrirModalMarca();
      return;
    }

    // Editar Producto
    const btnEditProd = e.target.closest("[data-editar-prod]");
    if (btnEditProd) {
      e.preventDefault();
      const id = btnEditProd.dataset.editarProd;
      const producto = productosMemoria.find(
        (p) => String(p.id) === String(id),
      );
      if (producto) abrirModalProducto(producto);
      return;
    }

    // Editar Categoría
    const btnEditCat = e.target.closest("[data-editar-cat]");
    if (btnEditCat) {
      e.preventDefault();
      const id = btnEditCat.dataset.editarCat;
      const cat = categoriasMemoria.find(
        (c) => String(c.id_categoria) === String(id),
      );
      if (cat) abrirModalCategoria(cat);
      return;
    }

    // Editar Marca
    const btnEditMarca = e.target.closest("[data-editar-marca]");
    if (btnEditMarca) {
      e.preventDefault();
      const id = btnEditMarca.dataset.editarMarca;
      const marca = marcasMemoria.find(
        (m) => String(m.id_marca) === String(id),
      );
      if (marca) abrirModalMarca(marca);
      return;
    }

    // Nuevo Proveedor
    const btnNuevoProv = e.target.closest('[data-nuevo="proveedor"]');
    if (btnNuevoProv) {
      e.preventDefault();
      abrirModalProveedor();
      return;
    }

    // Editar Proveedor
    const btnEditProv = e.target.closest("[data-editar-prov]");
    if (btnEditProv) {
      e.preventDefault();
      const id = btnEditProv.dataset.editarProv;
      const prov = proveedoresMemoria.find(
        (p) => String(p.codigo_proveedor) === String(id),
      );
      if (prov) abrirModalProveedor(prov);
      return;
    }

    // Nueva Compra
    const btnNuevaCompra = e.target.closest('[data-nuevo="compra"]');
    if (btnNuevaCompra) {
      e.preventDefault();
      abrirModalCompra();
      return;
    }

    // Nueva Venta
    const btnNuevaVenta = e.target.closest('[data-nuevo="venta"]');
    if (btnNuevaVenta) {
      e.preventDefault();
      await abrirModalVenta();
      return;
    }

    // Nueva Cita
    const btnNuevaCita = e.target.closest('[data-nuevo="cita"]');
    if (btnNuevaCita) {
      e.preventDefault();
      abrirModalCita();
      return;
    }

    // Nueva Receta
    const btnNuevaReceta = e.target.closest('[data-nuevo="receta"]');
    if (btnNuevaReceta) {
      e.preventDefault();
      abrirModalReceta();
      return;
    }

    // Nueva Devolución
    const btnNuevaDevol = e.target.closest('[data-nuevo="devolucion"]');
    if (btnNuevaDevol) {
      e.preventDefault();
      abrirModalDevolucion();
      return;
    }

    // Nuevo Reporte
    const btnNuevoRep = e.target.closest('[data-nuevo="reporte"]');
    if (btnNuevoRep) {
      e.preventDefault();
      abrirModalReporte();
      return;
    }
  });

  // Delegación secundaria para ventas, citas, recetas y promociones
  document.addEventListener("click", async (e) => {
    // Nuevo promo
    const btnNuevoPromo = e.target.closest('[data-nuevo="promocion"]');
    if (btnNuevoPromo) {
      e.preventDefault();
      abrirModalPromocion();
      return;
    }

    // Editar promo
    const btnEditPromo = e.target.closest("[data-editar-promo]");
    if (btnEditPromo) {
      e.preventDefault();
      const promo = promosMemoria.find(
        (p) =>
          String(p.codigo_promocion) ===
          String(btnEditPromo.dataset.editarPromo),
      );
      if (promo) abrirModalPromocion(promo);
      return;
    }

    // Cambiar estado venta
    const btnCambiarVenta = e.target.closest("[data-cambiar-venta]");
    if (btnCambiarVenta) {
      e.preventDefault();
      abrirModalEstadoVenta(
        btnCambiarVenta.dataset.cambiarVenta,
        btnCambiarVenta.dataset.estadoVenta,
      );
      return;
    }

    // Editar Cita
    const btnEditCita = e.target.closest("[data-editar-cita]");
    if (btnEditCita) {
      e.preventDefault();
      const id = btnEditCita.dataset.editarCita;
      const cita = citasMemoria
        ? citasMemoria.find((c) => String(c.id_cita) === String(id))
        : null;
      if (cita) abrirModalCita(cita);
      return;
    }
  });

  // ── Ventas ──────────────────────────────────────────────────
  const ESTADO_VENTA_CLASE = {
    Completada: "green",
    Pagada: "green",
    Pendiente: "orange",
    Anulada: "red",
    Cancelada: "red",
    Cotización: "blue",
  };

  async function cargarVentas() {
    if (!tbVentas) return;
    try {
      const ventas = await Api.get("/api/ventas");
      await cargarSuspensiones();

      let ingresos = 0,
        ingresosMes = 0,
        completadas = 0,
        cotizaciones = 0;

      const hoy = new Date();
      const periodoActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;

      tbVentas.innerHTML = "";

      if (ventas.length === 0) {
        tbVentas.innerHTML =
          '<tr><td colspan="9" style="text-align:center;">No hay ventas registradas.</td></tr>';
      } else {
        ventas.forEach((v) => {
          const suspendido = estaSuspendido("venta", v.codigo_venta);
          const esCotiz =
            v.es_cotizacion == 1 ||
            (v.estado === "Pendiente" && v.observaciones === "[Cotización]");
          if (!esCotiz && v.estado === "Pagada") {
            ingresos += parseFloat(v.total || 0);
            completadas++;

            if (v.fecha && String(v.fecha).slice(0, 7) === periodoActual) {
              ingresosMes += parseFloat(v.total || 0);
            }
          }
          if (esCotiz) cotizaciones++;
          const estadoDisplay = esCotiz ? "Cotización" : v.estado;
          const clase = ESTADO_VENTA_CLASE[estadoDisplay] || "blue";
          const tr = document.createElement("tr");
          tr.classList.toggle("fila-suspendida", suspendido);
          tr.innerHTML = `
                        <td><strong>#${v.codigo_venta}</strong></td>
                        <td>${BV.escapar(v.cliente || "—")}</td>
                        <td>${v.fecha ? v.fecha.split(" ")[0] : "—"}</td>
                        <td><strong>${BV.moneda(v.total)}</strong></td>
                        <td>${esCotiz ? '<span class="badge blue">Sí</span>' : '<span class="badge" style="background:rgba(100,100,100,0.15)">No</span>'}</td>
                        <td>${v.codigo_promocion ? `<span class="badge purple">#${v.codigo_promocion}</span>` : "—"}</td>
                        <td>${v.id_receta ? `<span class="badge teal">#${v.id_receta}</span>` : "—"}</td>
                        <td><span class="badge ${clase}">${BV.escapar(estadoDisplay)}</span> ${insigniaSuspension(suspendido)}</td>
                        <td>
                            <div style="display:flex;gap:6px;">
                                <button type="button" class="btn-ghost" data-cambiar-venta="${v.codigo_venta}" data-estado-venta="${BV.escapar(v.estado)}" title="Cambiar estado"><i class="fa-solid fa-pen-to-square"></i></button>
                                ${botonSuspension("venta", v.codigo_venta, suspendido)}
                            </div>
                        </td>
                    `;
          tbVentas.appendChild(tr);
        });
      }
      if (kpiTotalIngresos) kpiTotalIngresos.textContent = BV.moneda(ingresos);
      if (kpiVentasCompletadas) kpiVentasCompletadas.textContent = completadas;
      if (kpiCotizaciones) kpiCotizaciones.textContent = cotizaciones;
      // Actualizar KPIs del dashboard
      if (kpiIngresos) kpiIngresos.textContent = BV.moneda(ingresosMes);
      if (kpiVentas) kpiVentas.textContent = completadas;

      // Renderizar Últimas ventas en el Dashboard
      if (tbUltimasVentas) {
        tbUltimasVentas.innerHTML = "";
        const ultimas = ventas.slice(0, 5);
        if (ultimas.length === 0) {
          tbUltimasVentas.innerHTML =
            '<tr><td colspan="6" style="text-align:center;">No hay ventas registradas.</td></tr>';
        } else {
          ultimas.forEach((v) => {
            const tr = document.createElement("tr");
            const suspendido = estaSuspendido("venta", v.codigo_venta);
            tr.classList.toggle("fila-suspendida", suspendido);
            const esCotiz =
              v.es_cotizacion == 1 ||
              (v.estado === "Pendiente" && v.observaciones === "[Cotización]");
            const estadoDisplay = esCotiz ? "Cotización" : v.estado;
            const clase = ESTADO_VENTA_CLASE[estadoDisplay] || "blue";
            tr.innerHTML = `
                            <td><strong>#${v.codigo_venta}</strong></td>
                            <td>${BV.escapar(v.cliente || "—")}</td>
                            <td><strong>${BV.moneda(v.total)}</strong></td>
                            <td>${v.fecha ? v.fecha.split(" ")[0] : "—"}</td>
                            <td><span class="badge ${clase}">${BV.escapar(estadoDisplay)}</span> ${insigniaSuspension(suspendido)}</td>
                            <td>
                                <button type="button" class="btn-ghost" data-cambiar-venta="${v.codigo_venta}" data-estado-venta="${BV.escapar(v.estado)}" title="Cambiar estado"><i class="fa-solid fa-pen-to-square"></i></button>
                            </td>
                        `;
            tbUltimasVentas.appendChild(tr);
          });
        }
      }

      if (todayDate) {
        const hoy = new Date();
        const opciones = {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        };
        todayDate.textContent = hoy.toLocaleDateString("es-CO", opciones);
      }
    } catch (e) {
      console.error("Error al cargar ventas:", e);
      if (tbVentas)
        tbVentas.innerHTML =
          '<tr><td colspan="9" style="text-align:center;color:var(--red);">Error al cargar ventas del servidor.</td></tr>';
    }
  }

  // ── Devoluciones ─────────────────────────────────────────────
  async function cargarDevoluciones() {
    if (!tbDevoluciones) return;
    try {
      const devs = await Api.get("/api/devoluciones");
      await cargarSuspensiones();
      if (kpiDevoluciones) kpiDevoluciones.textContent = devs.length;
      tbDevoluciones.innerHTML = "";
      if (devs.length === 0) {
        tbDevoluciones.innerHTML =
          '<tr><td colspan="7" style="text-align:center;">No hay devoluciones registradas.</td></tr>';
        return;
      }
      devs.forEach((d) => {
        const suspendido = estaSuspendido("devolucion", d.id_devolucion);
        const tr = document.createElement("tr");
        tr.classList.toggle("fila-suspendida", suspendido);
        tr.innerHTML = `
                    <td><strong>#${d.id_devolucion}</strong> ${insigniaSuspension(suspendido)}</td>
                    <td>${BV.escapar(d.motivo || "—")}</td>
                    <td>${d.cantidad}</td>
                    <td>${BV.escapar(d.observaciones || "—")}</td>
                    <td>${d.codigo_venta ? "#" + d.codigo_venta : "—"}</td>
                    <td>${BV.escapar(d.registrado_por || "—")}</td>
                    <td>
                        ${botonSuspension("devolucion", d.id_devolucion, suspendido)}
                    </td>
                `;
        tbDevoluciones.appendChild(tr);
      });
    } catch (e) {
      console.error("Error al cargar devoluciones:", e);
      if (tbDevoluciones)
        tbDevoluciones.innerHTML =
          '<tr><td colspan="7" style="text-align:center;color:var(--red);">Error al cargar devoluciones.</td></tr>';
    }
  }

  // ── Compras ──────────────────────────────────────────────────
  async function cargarCompras() {
    if (!tbCompras) return;
    try {
      const compras = await Api.get("/api/compras");
      await cargarSuspensiones();
      comprasMemoria = compras;
      const hoy = new Date();
      const periodoActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
      const egresosMes = compras.reduce((total, compra) => {
        const esCompraConfirmada = compra.estado === "Confirmada";
        const esDelMesActual =
          compra.fecha && String(compra.fecha).slice(0, 7) === periodoActual;
        return esCompraConfirmada && esDelMesActual
          ? total + (Number(compra.total) || 0)
          : total;
      }, 0);
      if (kpiEgresos) kpiEgresos.textContent = BV.moneda(egresosMes);

      tbCompras.innerHTML = "";
      if (compras.length === 0) {
        tbCompras.innerHTML =
          '<tr><td colspan="7" style="text-align:center;">No hay órdenes de compra registradas.</td></tr>';
        return;
      }
      compras.forEach((c) => {
        const suspendido = estaSuspendido("compra", c.numero_compra);
        const estadoClase =
          {
            Recibida: "green",
            Pendiente: "orange",
            Cancelada: "red",
            "En tránsito": "blue",
          }[c.estado] || "blue";
        const tr = document.createElement("tr");
        tr.classList.toggle("fila-suspendida", suspendido);
        tr.innerHTML = `
                    <td><strong>#${c.numero_compra}</strong></td>
                    <td>${BV.escapar(c.numero_comprobante || "—")}</td>
                    <td>${BV.escapar(c.proveedor || "—")}</td>
                    <td>${c.fecha ? c.fecha.split(" ")[0] : "—"}</td>
                    <td><strong>${BV.moneda(c.total)}</strong></td>
                    <td><span class="badge ${estadoClase}">${BV.escapar(c.estado || "—")}</span> ${insigniaSuspension(suspendido)}</td>
                    <td>
                        ${botonSuspension("compra", c.numero_compra, suspendido)}
                    </td>
                `;
        tbCompras.appendChild(tr);
      });
    } catch (e) {
      console.error("Error al cargar compras:", e);
      if (kpiEgresos) kpiEgresos.textContent = "—";
      if (tbCompras)
        tbCompras.innerHTML =
          '<tr><td colspan="7" style="text-align:center;color:var(--red);">Error al cargar compras.</td></tr>';
    }
  }

  // ── Citas y Disponibilidad de Calendario ──────────────────────
  const ESTADO_CITA_CLASE = {
    Programada: "blue",
    Confirmada: "blue",
    Atendida: "green",
    Completada: "green",
    Cancelada: "red",
    "No asistió": "orange",
  };

  function cambiarTabCitas(tab) {
    document.querySelectorAll("[data-citas-tab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.citasTab === tab);
    });
    const panelAgendadas = document.getElementById("citasPanel-agendadas");
    const panelHorarios = document.getElementById("citasPanel-horarios");
    const panelCalendario = document.getElementById("citasPanel-calendario");
    const panelRecetas = document.getElementById("citasPanel-recetas");

    if (panelAgendadas) {
      panelAgendadas.style.display = tab === "agendadas" ? "block" : "none";
      panelAgendadas.classList.toggle("active", tab === "agendadas");
      if (tab === "agendadas") cargarCitas();
    }
    if (panelHorarios) {
      panelHorarios.style.display = tab === "horarios" ? "block" : "none";
      panelHorarios.classList.toggle("active", tab === "horarios");
      if (tab === "horarios") {
        inicializarHorariosAtencion();
        cargarHorariosAtencion();
      }
    }
    if (panelCalendario) {
      panelCalendario.style.display = tab === "calendario" ? "block" : "none";
      panelCalendario.classList.toggle("active", tab === "calendario");
      if (tab === "calendario") {
        cargarBloqueosCalendario();
        inicializarFormularioBloqueo();
      }
    }
    if (panelRecetas) {
      panelRecetas.style.display = tab === "recetas" ? "block" : "none";
      panelRecetas.classList.toggle("active", tab === "recetas");
      if (tab === "recetas") cargarRecetas();
    }
  }

  function filtrarYRendearCitas() {
    if (!tbCitas) return;
    const buscarInput = document.getElementById("filtroCitaBuscar");
    const estadoSelect = document.getElementById("filtroCitaEstado");
    const q = buscarInput ? buscarInput.value.toLowerCase().trim() : "";
    const est = estadoSelect ? estadoSelect.value : "";

    let filtradas = citasMemoria;
    if (est) {
      filtradas = filtradas.filter((c) => c.estado === est);
    }
    if (q) {
      filtradas = filtradas.filter(
        (c) =>
          (c.cliente && c.cliente.toLowerCase().includes(q)) ||
          (c.motivo && c.motivo.toLowerCase().includes(q)) ||
          (c.canal && c.canal.toLowerCase().includes(q)) ||
          (c.atiende && c.atiende.toLowerCase().includes(q)) ||
          String(c.id_cita).includes(q),
      );
    }

    tbCitas.innerHTML = "";
    if (filtradas.length === 0) {
      tbCitas.innerHTML =
        '<tr><td colspan="8" style="text-align:center;padding:18px;">No se encontraron citas registradas.</td></tr>';
      return;
    }

    filtradas.forEach((c) => {
      const suspendido = estaSuspendido("cita", c.id_cita);
      const clase = ESTADO_CITA_CLASE[c.estado] || "blue";
      const tr = document.createElement("tr");
      tr.classList.toggle("fila-suspendida", suspendido);
      tr.innerHTML = `
        <td><strong>#${c.id_cita}</strong></td>
        <td>${BV.escapar(c.cliente || "—")}</td>
        <td>${c.fecha_hora ? c.fecha_hora.replace("T", " ").substring(0, 16) : "—"}</td>
        <td>${BV.escapar(c.motivo || "—")}</td>
        <td>${BV.escapar(c.canal || "—")}</td>
        <td>${BV.escapar(c.atiende || "—")}</td>
        <td><span class="badge ${clase}">${BV.escapar(c.estado)}</span> ${insigniaSuspension(suspendido)}</td>
        <td>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn-ghost" data-editar-cita="${c.id_cita}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
            ${botonSuspension("cita", c.id_cita, suspendido)}
          </div>
        </td>
      `;
      tbCitas.appendChild(tr);
    });
  }

  let filtrosCitasIniciados = false;
  function inicializarFiltrosCitas() {
    if (filtrosCitasIniciados) return;
    const buscarInput = document.getElementById("filtroCitaBuscar");
    const estadoSelect = document.getElementById("filtroCitaEstado");
    if (buscarInput) {
      buscarInput.addEventListener("input", filtrarYRendearCitas);
    }
    if (estadoSelect) {
      estadoSelect.addEventListener("change", filtrarYRendearCitas);
    }
    filtrosCitasIniciados = true;
  }

  async function cargarCitas() {
    if (!tbCitas) return;
    try {
      const citas = await Api.get("/api/citas");
      await cargarSuspensiones();
      citasMemoria = citas;
      if (kpiCitas)
        kpiCitas.textContent = citas.filter(
          (c) => c.estado === "Programada",
        ).length;
      inicializarFiltrosCitas();
      filtrarYRendearCitas();
    } catch (e) {
      console.error("Error al cargar citas:", e);
      if (tbCitas)
        tbCitas.innerHTML =
          '<tr><td colspan="8" style="text-align:center;color:var(--red);">Error al cargar citas.</td></tr>';
    }
  }

  let rangosAtencionMemoria = [];
  let horariosAtencionIniciados = false;
  let horariosAtencionCargados = false;
  const FORMATO_HORA_ATENCION = /^(?:[01]\d|2[0-3]):(?:00|30)$/;

  function minutosDesdeHoraAtencion(hora) {
    if (!FORMATO_HORA_ATENCION.test(hora)) {
      throw new Error("Las horas deben estar en intervalos de 30 minutos.");
    }
    const [horas, minutos] = hora.split(":").map(Number);
    return horas * 60 + minutos;
  }

  function horaDesdeMinutosAtencion(minutos) {
    if (minutos === 1440) return "00:00";
    return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
  }

  function rangosDesdeHorariosAtencion(horarios) {
    if (!Array.isArray(horarios) || horarios.some((hora) => !FORMATO_HORA_ATENCION.test(hora))) {
      throw new Error("La respuesta de horarios de atención no es válida.");
    }
    const valores = horarios.map(minutosDesdeHoraAtencion).sort((a, b) => a - b);
    if (new Set(valores).size !== valores.length) {
      throw new Error("La configuración contiene turnos duplicados.");
    }

    const rangos = [];
    let inicio = valores[0];
    let anterior = valores[0];
    for (let indice = 1; indice < valores.length; indice += 1) {
      const actual = valores[indice];
      if (actual !== anterior + 30) {
        rangos.push({
          inicio: horaDesdeMinutosAtencion(inicio),
          fin: horaDesdeMinutosAtencion(anterior + 30),
        });
        inicio = actual;
      }
      anterior = actual;
    }
    if (valores.length > 0) {
      rangos.push({
        inicio: horaDesdeMinutosAtencion(inicio),
        fin: horaDesdeMinutosAtencion(anterior + 30),
      });
    }
    return rangos;
  }

  function leerRangosFormularioAtencion() {
    const contenedor = document.getElementById("rangosHorariosAtencion");
    if (!contenedor) return [];
    return Array.from(contenedor.querySelectorAll(".horario-rango")).map((fila) => ({
      inicio: fila.querySelector("[data-inicio-rango]").value,
      fin: fila.querySelector("[data-fin-rango]").value,
    }));
  }

  function generarHorariosAtencion(rangos) {
    const intervalos = [];
    rangos.forEach((rango) => {
      if (!rango.inicio && !rango.fin) return;
      if (!rango.inicio || !rango.fin) {
        throw new Error("Completa la hora de inicio y de fin de cada rango.");
      }
      const inicio = minutosDesdeHoraAtencion(rango.inicio);
      let fin = minutosDesdeHoraAtencion(rango.fin);
      if (fin === 0 && inicio > 0) fin = 1440;
      if (fin <= inicio) {
        throw new Error("La hora de fin debe ser posterior a la hora de inicio.");
      }
      intervalos.push({ inicio, fin });
    });

    intervalos.sort((a, b) => a.inicio - b.inicio);
    intervalos.forEach((rango, indice) => {
      if (indice > 0 && rango.inicio < intervalos[indice - 1].fin) {
        throw new Error("Los rangos de atención no pueden superponerse.");
      }
    });

    const horarios = [];
    intervalos.forEach(({ inicio, fin }) => {
      for (let minuto = inicio; minuto + 30 <= fin; minuto += 30) {
        horarios.push(horaDesdeMinutosAtencion(minuto));
      }
    });
    return horarios;
  }

  function renderizarRangosAtencion() {
    const contenedor = document.getElementById("rangosHorariosAtencion");
    if (!contenedor) return;
    contenedor.innerHTML = "";
    if (rangosAtencionMemoria.length === 0) {
      const vacio = document.createElement("p");
      vacio.className = "page-subtitle";
      vacio.textContent = "No hay rangos configurados. La agenda permanecerá cerrada.";
      contenedor.appendChild(vacio);
      return;
    }

    rangosAtencionMemoria.forEach((rango, indice) => {
      const fila = document.createElement("div");
      fila.className = "horario-rango";
      fila.style.cssText = "display:flex;align-items:end;gap:12px;flex-wrap:wrap;min-width:0;max-width:100%";
      [
        ["Desde", "data-inicio-rango", rango.inicio],
        ["Hasta", "data-fin-rango", rango.fin],
      ].forEach(([texto, atributo, valor]) => {
        const etiqueta = document.createElement("label");
        etiqueta.style.cssText = "display:grid;gap:6px";
        const titulo = document.createElement("span");
        titulo.textContent = texto;
        const entrada = document.createElement("input");
        entrada.type = "time";
        entrada.step = "1800";
        entrada.className = "input-admin";
        entrada.dataset[atributo === "data-inicio-rango" ? "inicioRango" : "finRango"] = "";
        entrada.value = valor;
        etiqueta.append(titulo, entrada);
        fila.appendChild(etiqueta);
      });

      const quitar = document.createElement("button");
      quitar.type = "button";
      quitar.className = "btn-ghost";
      quitar.dataset.quitarRango = String(indice);
      quitar.setAttribute("aria-label", `Quitar rango ${indice + 1}`);
      quitar.innerHTML = '<i class="fa-solid fa-trash-can" aria-hidden="true"></i> Quitar';
      fila.appendChild(quitar);
      contenedor.appendChild(fila);
    });
  }

  function actualizarVistaHorariosAtencion() {
    const lista = document.getElementById("listaHorariosAtencion");
    if (!lista) return;
    lista.innerHTML = "";
    try {
      const horarios = generarHorariosAtencion(leerRangosFormularioAtencion());
      if (horarios.length === 0) {
        lista.textContent = "Sin turnos configurados; no se podrán agendar citas.";
        return;
      }
      horarios.forEach((hora) => {
        const turno = document.createElement("span");
        turno.className = "badge orange";
        turno.textContent = `${hora} hrs`;
        lista.appendChild(turno);
      });
    } catch (error) {
      lista.textContent = error.message;
    }
  }

  async function cargarHorariosAtencion() {
    const contenedor = document.getElementById("rangosHorariosAtencion");
    if (!contenedor || !window.Sesion || window.Sesion.rol() !== "Administrador" || horariosAtencionCargados) return;
    const btnAgregar = document.getElementById("btnAgregarRangoHorario");
    const btnGuardar = document.getElementById("btnGuardarHorarios");
    const errorBox = document.getElementById("horariosAtencionError");
    try {
      const respuesta = await Api.get("/api/horarios/atencion");
      rangosAtencionMemoria = rangosDesdeHorariosAtencion(respuesta.horarios);
      horariosAtencionCargados = true;
      renderizarRangosAtencion();
      actualizarVistaHorariosAtencion();
      if (btnAgregar) btnAgregar.disabled = false;
      if (btnGuardar) btnGuardar.disabled = false;
      if (errorBox) errorBox.hidden = true;
    } catch (error) {
      console.error("Error al cargar horarios de atención:", error);
      if (errorBox) {
        errorBox.textContent = error.message || "Error al consultar horarios de atención.";
        errorBox.hidden = false;
      }
    }
  }

  function inicializarHorariosAtencion() {
    if (horariosAtencionIniciados) return;
    const contenedor = document.getElementById("rangosHorariosAtencion");
    const btnAgregar = document.getElementById("btnAgregarRangoHorario");
    const btnGuardar = document.getElementById("btnGuardarHorarios");
    const errorBox = document.getElementById("horariosAtencionError");
    const exitoBox = document.getElementById("horariosAtencionExito");
    if (!contenedor || !btnAgregar || !btnGuardar) return;

    contenedor.addEventListener("input", () => {
      if (errorBox) errorBox.hidden = true;
      actualizarVistaHorariosAtencion();
    });
    contenedor.addEventListener("click", (evento) => {
      const boton = evento.target.closest("[data-quitar-rango]");
      if (!boton) return;
      rangosAtencionMemoria = leerRangosFormularioAtencion();
      rangosAtencionMemoria.splice(Number(boton.dataset.quitarRango), 1);
      renderizarRangosAtencion();
      actualizarVistaHorariosAtencion();
      if (errorBox) errorBox.hidden = true;
    });

    btnAgregar.addEventListener("click", () => {
      if (!horariosAtencionCargados) return;
      rangosAtencionMemoria = leerRangosFormularioAtencion();
      rangosAtencionMemoria.push({ inicio: "", fin: "" });
      renderizarRangosAtencion();
      actualizarVistaHorariosAtencion();
    });

    btnGuardar.addEventListener("click", async () => {
      if (errorBox) errorBox.hidden = true;
      if (exitoBox) exitoBox.hidden = true;
      if (!horariosAtencionCargados) {
        if (errorBox) {
          errorBox.textContent = "Espera a que se cargue la configuración antes de guardarla.";
          errorBox.hidden = false;
        }
        return;
      }
      let horarios;
      try {
        horarios = generarHorariosAtencion(leerRangosFormularioAtencion());
      } catch (error) {
        if (errorBox) {
          errorBox.textContent = error.message;
          errorBox.hidden = false;
        }
        return;
      }

      btnGuardar.disabled = true;
      try {
        const respuesta = await Api.put("/api/horarios/atencion", { horarios });
        rangosAtencionMemoria = rangosDesdeHorariosAtencion(respuesta.horarios);
        renderizarRangosAtencion();
        actualizarVistaHorariosAtencion();
        if (exitoBox) {
          exitoBox.textContent = horarios.length === 0
            ? "Agenda cerrada; no hay turnos disponibles."
            : "Horarios de atención guardados correctamente.";
          exitoBox.hidden = false;
        }
      } catch (error) {
        console.error("Error al guardar horarios de atención:", error);
        if (errorBox) {
          errorBox.textContent = error.message || "No se pudieron guardar los horarios.";
          errorBox.hidden = false;
        }
      } finally {
        btnGuardar.disabled = false;
      }
    });

    horariosAtencionIniciados = true;
  }

  // ── Gestión de Bloqueos del Calendario ───────────────────────
  let bloqueosCalendarioMemoria = [];
  let bloqueosCalendarioCargados = false;
  let calendarioBloqueoAdmin = null;

  function fechaLocalISO() {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  }

  function obtenerUsuarioBloqueo() {
    if (window.Sesion && typeof window.Sesion.usuario === "function") {
      return window.Sesion.usuario();
    }
    if (window.SesionUsuario && typeof window.SesionUsuario.obtener === "function") {
      return window.SesionUsuario.obtener();
    }
    try {
      const usuario = localStorage.getItem("bv_usuario") || localStorage.getItem("usuario");
      return usuario ? JSON.parse(usuario) : null;
    } catch (error) {
      return null;
    }
  }

  async function cargarBloqueosCalendario() {
    const tb = document.getElementById("tbBloqueosCalendario");
    const badge = document.getElementById("badgeTotalBloqueos");
    if (!tb) return;

    try {
      bloqueosCalendarioCargados = false;
      const btnGuardar = document.getElementById("btnGuardarBloqueo");
      if (btnGuardar) btnGuardar.disabled = true;
      const bloqueos = await Api.get("/api/calendario/bloqueos");
      if (!Array.isArray(bloqueos)) {
        throw new Error("La respuesta de bloqueos del calendario no es válida.");
      }
      bloqueosCalendarioMemoria = bloqueos;
      bloqueosCalendarioCargados = true;
      if (btnGuardar) btnGuardar.disabled = false;
      if (calendarioBloqueoAdmin) {
        calendarioBloqueoAdmin.setBloqueos(bloqueosCalendarioMemoria);
      }
      if (badge) {
        badge.textContent = `${bloqueosCalendarioMemoria.length} bloqueo(s)`;
      }
      tb.innerHTML = "";
      if (bloqueosCalendarioMemoria.length === 0) {
        tb.innerHTML =
          '<tr><td colspan="4" style="text-align:center;color:var(--admin-text-muted);padding:20px;">No hay días bloqueados en el calendario actualmente.</td></tr>';
        return;
      }

      bloqueosCalendarioMemoria.forEach((b) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><strong>${b.fecha_inicio}</strong></td>
          <td><strong>${b.fecha_fin}</strong></td>
          <td><span class="badge orange">${b.total_dias || 1} día(s)</span></td>
          <td>
            <button type="button" class="btn-ghost" data-eliminar-bloqueo="${b.id_bloqueo}" title="Desbloquear periodo" style="color:var(--red);gap:4px;display:inline-flex;align-items:center;">
              <i class="fa-solid fa-trash-can"></i> Desbloquear
            </button>
          </td>
        `;
        tb.appendChild(tr);
      });
    } catch (err) {
      console.error("Error al cargar bloqueos del calendario:", err);
      bloqueosCalendarioCargados = false;
      if (tb) {
        tb.innerHTML =
          '<tr><td colspan="4" style="text-align:center;color:var(--red);">Error al consultar los bloqueos del calendario.</td></tr>';
      }
    }
  }

  let formBloqueoIniciado = false;
  function inicializarFormularioBloqueo() {
    if (formBloqueoIniciado) return;
    const fInicio = document.getElementById("calFechaInicio");
    const fFin = document.getElementById("calFechaFin");
    const form = document.getElementById("formBloqueoCalendario");
    const errBox = document.getElementById("calError");
    const exitoBox = document.getElementById("calExito");
    const rangoLabel = document.getElementById("calRangoSeleccionado");
    const calendarioContenedor = document.getElementById("calendarioBloqueoAdmin");

    if (!form || !fInicio || !fFin) return;

    if (!window.CalendarioPersonalizado || !calendarioContenedor) {
      if (errBox) {
        errBox.textContent = "No se pudo cargar el calendario para seleccionar el bloqueo.";
        errBox.hidden = false;
      }
      return;
    }
    const btnGuardar = document.getElementById("btnGuardarBloqueo");
    if (btnGuardar) btnGuardar.disabled = !bloqueosCalendarioCargados;

    calendarioBloqueoAdmin = new window.CalendarioPersonalizado({
      contenedor: calendarioContenedor,
      modo: "bloqueo",
      bloqueos: bloqueosCalendarioMemoria,
      alSeleccionarFecha: (inicio, fin) => {
        fInicio.value = inicio || "";
        fFin.value = fin || "";
        if (rangoLabel) {
          rangoLabel.textContent = fin
            ? `Periodo seleccionado: ${inicio} al ${fin}`
            : inicio
              ? `Inicio seleccionado: ${inicio}. Ahora elige el último día.`
              : "Selecciona en el calendario el primer y el último día del bloqueo.";
        }
        if (fin && errBox) errBox.hidden = true;
      },
    });

    async function guardarBloqueo(e) {
      if (e) e.preventDefault();
      if (errBox) errBox.hidden = true;
      if (exitoBox) exitoBox.hidden = true;

      if (!bloqueosCalendarioCargados) {
        if (errBox) {
          errBox.textContent = "Espera a que se cargue la disponibilidad del calendario antes de guardar.";
          errBox.hidden = false;
        }
        return;
      }

      const fecha_inicio = fInicio.value;
      const fecha_fin = fFin.value;

      if (
        !fecha_inicio ||
        !fecha_fin ||
        !calendarioBloqueoAdmin ||
        !calendarioBloqueoAdmin.rangoFin
      ) {
        if (errBox) {
          errBox.textContent = "Selecciona el primer y el último día del bloqueo en el calendario.";
          errBox.hidden = false;
        }
        return;
      }

      if (fecha_inicio < fechaLocalISO()) {
        if (errBox) {
          errBox.textContent = "No se pueden bloquear fechas anteriores al día de hoy.";
          errBox.hidden = false;
        }
        return;
      }

      if (fecha_fin < fecha_inicio) {
        if (errBox) {
          errBox.textContent = "La fecha de fin no puede ser anterior a la fecha de inicio.";
          errBox.hidden = false;
        }
        return;
      }

      const btnGuardar = document.getElementById("btnGuardarBloqueo");
      try {
        if (btnGuardar) btnGuardar.disabled = true;
        const usuarioSesion = obtenerUsuarioBloqueo();
        await Api.post("/api/calendario/bloqueos", {
          fecha_inicio,
          fecha_fin,
          id_usuario: usuarioSesion ? usuarioSesion.id_usuario : null,
        });

        if (exitoBox) {
          exitoBox.textContent = `¡Periodo bloqueado exitosamente (${fecha_inicio} al ${fecha_fin})!`;
          exitoBox.hidden = false;
          setTimeout(() => {
            if (exitoBox) exitoBox.hidden = true;
          }, 5000);
        }

        calendarioBloqueoAdmin.setRango(null, null);
        fInicio.value = "";
        fFin.value = "";
        if (rangoLabel) {
          rangoLabel.textContent = "Selecciona en el calendario el primer y el último día del bloqueo.";
        }
        await cargarBloqueosCalendario();
      } catch (err) {
        console.error("Error al registrar bloqueo:", err);
        if (errBox) {
          errBox.textContent = err.message || "Error al registrar el bloqueo en el calendario";
          errBox.hidden = false;
        }
      } finally {
        if (btnGuardar) btnGuardar.disabled = !bloqueosCalendarioCargados;
      }
    }

    form.addEventListener("submit", guardarBloqueo);
    if (btnGuardar) {
      btnGuardar.addEventListener("click", guardarBloqueo);
    }

    formBloqueoIniciado = true;
  }

  // ── Recetas ──────────────────────────────────────────────────
  async function cargarRecetas() {
    if (!tbRecetas) return;
    try {
      const recetas = await Api.get("/api/recetas");
      await cargarSuspensiones();
      recetasMemoria = recetas;
      if (kpiRecetas) kpiRecetas.textContent = recetas.length;
      tbRecetas.innerHTML = "";
      if (recetas.length === 0) {
        tbRecetas.innerHTML =
          '<tr><td colspan="7" style="text-align:center;">No hay recetas registradas.</td></tr>';
        return;
      }
      const hoy = new Date();
      recetas.forEach((r) => {
        const suspendido = estaSuspendido("receta", r.id_receta);
        const vence = r.fecha_vencimiento
          ? new Date(r.fecha_vencimiento)
          : null;
        const vigente = vence ? vence >= hoy : true;
        const tr = document.createElement("tr");
        tr.classList.toggle("fila-suspendida", suspendido);
        tr.innerHTML = `
                    <td><strong>#${r.id_receta}</strong></td>
                    <td>${BV.escapar(r.cliente || "—")}</td>
                    <td>${r.fecha_emision || "—"}</td>
                    <td>${r.fecha_vencimiento || "—"}</td>
                    <td>${BV.escapar(r.diagnostico || "—")}</td>
                    <td><span class="badge ${vigente ? "green" : "red"}">${vigente ? "Vigente" : "Vencida"}</span> ${insigniaSuspension(suspendido)}</td>
                    <td>
                        ${botonSuspension("receta", r.id_receta, suspendido)}
                    </td>
                `;
        tbRecetas.appendChild(tr);
      });
    } catch (e) {
      console.error("Error al cargar recetas:", e);
      if (tbRecetas)
        tbRecetas.innerHTML =
          '<tr><td colspan="7" style="text-align:center;color:var(--red);">Error al cargar recetas.</td></tr>';
    }
  }

  // ── Promociones ──────────────────────────────────────────────
  let promosMemoria = [];
  let promocionesError = null;

  async function cargarPromociones() {
    try {
      const promos = await Api.get("/api/promociones");
      await cargarSuspensiones();
      promosMemoria = promos;
      promocionesError = null;
      if (!gridPromos) return;
      gridPromos.innerHTML = "";
      if (promos.length === 0) {
        gridPromos.innerHTML =
          '<p style="grid-column:1/-1;text-align:center;color:var(--admin-text-muted);">No hay promociones registradas.</p>';
        return;
      }
      promos.forEach((p) => {
        const suspendido = estaSuspendido("promocion", p.codigo_promocion);
        const activa = p.estado === "Activo";
        const descuento =
          p.tipo_descuento === "porcentaje"
            ? `${p.valor_descuento}%`
            : BV.moneda(p.valor_descuento);
        const card = document.createElement("div");
        card.className = `promo-card${suspendido ? " elemento-suspendido" : ""}`;
        card.innerHTML = `
                    <div class="promo-header">
                        <div style="display:flex;gap:6px;align-items:center;"><span class="promo-badge ${activa ? "green" : "red"}">${activa ? "Activa" : "Inactiva"}</span> ${insigniaSuspension(suspendido)}</div>
                        <div style="display:flex;gap:6px;">
                            <button type="button" class="btn-ghost" data-editar-promo="${p.codigo_promocion}" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                            ${botonSuspension("promocion", p.codigo_promocion, suspendido)}
                        </div>
                    </div>
                    <h3 class="promo-nombre">${BV.escapar(p.nombre)}</h3>
                    <p class="promo-desc">${BV.escapar(p.descripcion || "—")}</p>
                    <div class="promo-descuento"><i class="fa-solid fa-percent"></i> ${descuento} de descuento</div>
                    <div class="promo-fechas">
                        <span><i class="fa-regular fa-calendar"></i> ${p.fecha_inicio || "—"} → ${p.fecha_fin || "—"}</span>
                    </div>
                `;
        gridPromos.appendChild(card);
      });
    } catch (e) {
      console.error("Error al cargar promociones:", e);
      promocionesError = e;
      if (gridPromos)
        gridPromos.innerHTML =
          '<p style="text-align:center;color:var(--red);">Error al cargar promociones.</p>';
    }
  }

  function abrirModalPromocion(promo = null) {
    tipoModal = "promocion";
    editandoId = promo ? promo.codigo_promocion : null;
    if (modalTitulo)
      modalTitulo.innerHTML = promo
        ? `<i class="fa-solid fa-tags"></i> <span>Editar promoción #${promo.codigo_promocion}</span>`
        : `<i class="fa-solid fa-tags"></i> <span>Nueva promoción</span>`;
    if (modalError) modalError.hidden = true;
    const p = promo || {};
    modalCampos.innerHTML = `
            <div class="form-section-group">
                <div class="form-section-title"><i class="fa-solid fa-tags"></i> Datos de la promoción</div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mPromoNombre">Nombre <span class="req">*</span></label>
                        <input type="text" id="mPromoNombre" class="input-admin" value="${BV.escapar(p.nombre || "")}" required>
                    </div>
                    <div class="form-field">
                        <label for="mPromoEstado">Estado</label>
                        <select id="mPromoEstado" class="input-admin">
                            <option value="Activo" ${p.estado !== "Inactivo" ? "selected" : ""}>Activo</option>
                            <option value="Inactivo" ${p.estado === "Inactivo" ? "selected" : ""}>Inactivo</option>
                        </select>
                    </div>
                </div>
                <div class="form-field form-grid-full">
                    <label for="mPromoDesc">Descripción</label>
                    <textarea id="mPromoDesc" class="input-admin" rows="2">${BV.escapar(p.descripcion || "")}</textarea>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mPromoTipo">Tipo descuento <span class="req">*</span></label>
                        <select id="mPromoTipo" class="input-admin">
                            <option value="porcentaje" ${p.tipo_descuento === "porcentaje" ? "selected" : ""}>Porcentaje (%)</option>
                            <option value="valor" ${p.tipo_descuento === "valor" ? "selected" : ""}>Valor fijo ($)</option>
                        </select>
                    </div>
                    <div class="form-field">
                        <label for="mPromoValor">Valor descuento <span class="req">*</span></label>
                        <input type="number" id="mPromoValor" class="input-admin" value="${p.valor_descuento || ""}" min="0" step="0.01" required>
                    </div>
                </div>
                <div class="form-grid-2">
                    <div class="form-field">
                        <label for="mPromoInicio">Fecha inicio</label>
                        <input type="date" id="mPromoInicio" class="input-admin" value="${p.fecha_inicio || ""}">
                    </div>
                    <div class="form-field">
                        <label for="mPromoFin">Fecha fin</label>
                        <input type="date" id="mPromoFin" class="input-admin" value="${p.fecha_fin || ""}">
                    </div>
                </div>
            </div>
        `;
    if (modalGuardar)
      modalGuardar.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Guardar promoción';
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
  }

  // ── Reportes ─────────────────────────────────────────────────
  const TIPO_REPORTE_CLASE = {
    Ventas: "green",
    Inventario: "blue",
    Existencias: "blue",
    Clientes: "purple",
    Compras: "orange",
    Recetas: "teal",
    Citas: "gold",
    General: "teal",
  };
  const TIPO_REPORTE_ICON = {
    Ventas: "fa-solid fa-cash-register",
    Inventario: "fa-solid fa-boxes-stacked",
    Existencias: "fa-solid fa-boxes-stacked",
    Clientes: "fa-solid fa-users",
    Compras: "fa-solid fa-truck-fast",
    Recetas: "fa-solid fa-file-medical",
    Citas: "fa-solid fa-calendar-check",
    General: "fa-solid fa-chart-pie",
  };

  async function cargarReportes() {
    if (!gridReportes) return;
    try {
      const reportes = await Api.get("/api/reportes");
      await cargarSuspensiones();
      gridReportes.innerHTML = "";
      if (reportes.length === 0) {
        gridReportes.innerHTML =
          '<p style="grid-column:1/-1;text-align:center;color:var(--admin-text-muted);">No hay reportes generados.</p>';
        return;
      }
      reportes.forEach((r) => {
        const suspendido = estaSuspendido("reporte", r.id_reporte);
        const tipo = r.tipo_reporte || "General";
        const clase = TIPO_REPORTE_CLASE[tipo] || "teal";
        const icon = TIPO_REPORTE_ICON[tipo] || "fa-solid fa-file-invoice";
        const card = document.createElement("div");
        card.className = `reporte-card${suspendido ? " elemento-suspendido" : ""}`;
        card.innerHTML = `
                    <div class="reporte-header">
                        <div style="display:flex;gap:6px;align-items:center;"><span class="badge ${clase}"><i class="${icon}"></i> ${BV.escapar(tipo)}</span> ${insigniaSuspension(suspendido)}</div>
                        <div style="display:flex;align-items:center;gap:10px;">
                            <span style="font-size:0.75rem;color:var(--admin-text-muted);"><i class="fa-regular fa-calendar"></i> ${r.fecha_generacion ? r.fecha_generacion.split(" ")[0] : "—"}</span>
                            ${botonSuspension("reporte", r.id_reporte, suspendido)}
                        </div>
                    </div>
                    <h3 class="reporte-titulo">${BV.escapar(r.titulo || "Reporte del sistema")}</h3>
                    <p class="reporte-desc">${BV.escapar(r.descripcion || "Sin descripción.")}</p>
                    ${r.contenido ? `<div class="reporte-content"><i class="fa-solid fa-chart-simple"></i> <span>${BV.escapar(r.contenido)}</span></div>` : ""}
                    <div class="reporte-footer">
                        <span><i class="fa-solid fa-user-tie"></i> ${BV.escapar(r.generado_por || "Administrador")}</span>
                        <span class="id-badge">#${r.id_reporte}</span>
                    </div>
                `;
        gridReportes.appendChild(card);
      });
    } catch (e) {
      console.error("Error al cargar reportes:", e);
      if (gridReportes)
        gridReportes.innerHTML =
          '<p style="text-align:center;color:var(--red);">Error al cargar reportes.</p>';
    }
  }

  function pintarReportesSuspension(grid, registros, tipo) {
    if (!grid) return;
    grid.innerHTML = "";
    if (registros.length === 0) {
      grid.innerHTML = `<p class="suspension-report-vacio">No hay ${tipo === "producto" ? "productos" : "usuarios"} suspendidos.</p>`;
      return;
    }

    registros.forEach((registro) => {
      const card = document.createElement("article");
      card.className = "reporte-card suspension-report-card";
      const nombre =
        tipo === "producto"
          ? registro.nombre
          : `${registro.nombre} ${registro.apellido}`.trim();
      const detalle =
        tipo === "producto"
          ? `SKU: ${registro.sku || "—"}`
          : `Correo: ${registro.correo || "—"}`;
      const motivo =
        registro.motivo || "El motivo no está guardado en este navegador.";
      const iconoSuspension = tipo === "producto" ? "fa-ban" : "fa-pause";
      card.innerHTML = `
        <div class="reporte-header">
          <span class="badge orange"><i class="fa-solid ${iconoSuspension}"></i> Suspendido</span>
          <span class="suspension-report-date"><i class="fa-regular fa-clock"></i> Suspendido: ${BV.escapar(registro.fecha_suspension || "—")}</span>
        </div>
        <h3 class="reporte-titulo">${BV.escapar(nombre || "Registro")}</h3>
        <p class="reporte-desc"><strong>Motivo:</strong> ${BV.escapar(motivo)}</p>
        <div class="reporte-content">
          <i class="${tipo === "producto" ? "fa-solid fa-barcode" : "fa-solid fa-envelope"}"></i>
          <span>${BV.escapar(detalle)} · ID: ${BV.escapar(registro.id_registro)}</span>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  function formatearFechaHoraSuspension(fecha) {
    const valor = new Date(fecha);
    if (Number.isNaN(valor.getTime())) return String(fecha || "—");
    return new Intl.DateTimeFormat("es-CO", {
      dateStyle: "short",
      timeStyle: "medium",
    }).format(valor);
  }

  async function cargarReportesSuspension() {
    if (!gridSuspensionesProducto && !gridSuspensionesUsuario) return;

    try {
      const reportes = await Api.get("/api/suspensiones/reportes");
      if (
        !reportes ||
        !Array.isArray(reportes.productos) ||
        !Array.isArray(reportes.usuarios)
      ) {
        throw new Error("La respuesta de reportes de suspensión no es válida.");
      }
      const reportesLocales = leerReportesSuspensionLocal();
      const activos = new Set([
        ...reportes.productos.map((registro) =>
          claveSuspension("producto", registro.id_registro),
        ),
        ...reportes.usuarios.map((registro) =>
          claveSuspension("usuario", registro.id_registro),
        ),
      ]);
      const reportesLocalesActivos = reportesLocales.filter((reporte) =>
        activos.has(claveSuspension(reporte.tipo, reporte.id)),
      );
      if (reportesLocalesActivos.length !== reportesLocales.length) {
        try {
          guardarReportesSuspensionLocal(reportesLocalesActivos);
        } catch (error) {
          console.error("No se pudieron depurar reportes ya reactivados:", error);
        }
      }
      const reportesPorClave = new Map(
        reportesLocalesActivos.map((reporte) => [
          claveSuspension(reporte.tipo, reporte.id),
          reporte,
        ]),
      );
      const completar = (registros, tipo) =>
        registros.map((registro) => {
          const local = reportesPorClave.get(
            claveSuspension(tipo, registro.id_registro),
          );
          return {
            ...registro,
            motivo: local
              ? local.motivo
              : registro.motivo ||
                "El motivo no está guardado en este navegador.",
            fecha_suspension: local
              ? formatearFechaHoraSuspension(local.fecha_suspension)
              : registro.fecha_suspension,
          };
        });
      pintarReportesSuspension(
        gridSuspensionesProducto,
        completar(reportes.productos, "producto"),
        "producto",
      );
      pintarReportesSuspension(
        gridSuspensionesUsuario,
        completar(reportes.usuarios, "usuario"),
        "usuario",
      );
    } catch (error) {
      console.error("Error al cargar reportes de suspensión:", error);
      const detalle =
        error.estado === 404
          ? "El backend activo no reconoce la ruta de reportes de suspensión. Reinícialo desde la carpeta backend y recarga el panel."
          : `No se pudieron cargar los reportes de suspensión: ${error.message}`;
      const mensaje = `<p class="suspension-report-vacio error">${BV.escapar(detalle)}</p>`;
      if (gridSuspensionesProducto) {
        gridSuspensionesProducto.innerHTML = mensaje;
      }
      if (gridSuspensionesUsuario) {
        gridSuspensionesUsuario.innerHTML = mensaje;
      }
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key === CLAVE_REPORTES_SUSPENSION) {
      void cargarReportesSuspension();
    }
  });

  // ── Reporte: ventas por producto ─────────────────────────────
  // GET /api/reportes/ventas-productos?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
  // Cada fila: id_producto, nombre, maneja_inventario, unidades, ingresos, stock_actual, existencia_minima, bajo_minimo (0/1)
  const repVpDesde = document.getElementById("repVpDesde");
  const repVpHasta = document.getElementById("repVpHasta");
  const repVpConsultar = document.getElementById("repVpConsultar");
  const repVpError = document.getElementById("repVpError");
  const tbVentasProducto = document.getElementById("tbVentasProducto");
  const repVpUnidades = document.getElementById("repVpUnidades");
  const repVpIngresos = document.getElementById("repVpIngresos");
  const repVpProductos = document.getElementById("repVpProductos");
  const repVpBajoMinimo = document.getElementById("repVpBajoMinimo");
  let repVpConsultaId = 0;

  // Fecha local (toISOString usaría UTC y en la noche de Colombia saltaría al día siguiente)
  function fechaReporteLocalISO(d) {
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  }

  if (repVpDesde && repVpHasta && !repVpDesde.value && !repVpHasta.value) {
    const hoy = new Date();
    repVpDesde.value = fechaReporteLocalISO(
      new Date(hoy.getFullYear(), hoy.getMonth(), 1),
    );
    repVpHasta.value = fechaReporteLocalISO(hoy);
  }

  function errorVentasProducto(msg) {
    if (!repVpError) return;
    repVpError.textContent = msg;
    repVpError.hidden = !msg;
  }

  function resumenVentasProducto(unidades, ingresos, productos, bajoMinimo) {
    if (repVpUnidades) repVpUnidades.textContent = unidades;
    if (repVpIngresos)
      repVpIngresos.textContent =
        typeof ingresos === "number" ? BV.moneda(ingresos) : ingresos;
    if (repVpProductos) repVpProductos.textContent = productos;
    if (repVpBajoMinimo) repVpBajoMinimo.textContent = bajoMinimo;
  }

  async function cargarVentasProducto() {
    if (!tbVentasProducto || !repVpDesde || !repVpHasta) return;
    const desde = repVpDesde.value;
    const hasta = repVpHasta.value;
    errorVentasProducto("");
    if (!desde || !hasta) {
      errorVentasProducto("Selecciona la fecha inicial y la final.");
      return;
    }
    if (desde > hasta) {
      errorVentasProducto(
        "La fecha inicial no puede ser posterior a la final.",
      );
      return;
    }

    const consulta = ++repVpConsultaId; // descarta respuestas viejas si se consulta dos veces seguidas
    tbVentasProducto.innerHTML =
      '<tr><td colspan="6" style="text-align:center;">Cargando…</td></tr>';
    try {
      const crudo = await Api.get("/api/reportes/ventas-productos", {
        desde,
        hasta,
      });
      if (consulta !== repVpConsultaId) return;

      const filas = (Array.isArray(crudo) ? crudo : []).map((f) => ({
        nombre: f.nombre,
        unidades: Number(f.unidades),
        ingresos: Number(f.ingresos),
        controla: Number(f.maneja_inventario) === 1,
        stock: Number(f.stock_actual),
        minimo: Number(f.existencia_minima),
        bajo: Number(f.bajo_minimo) === 1,
      }));

      tbVentasProducto.innerHTML = "";
      if (filas.length === 0) {
        tbVentasProducto.innerHTML =
          '<tr><td colspan="6" style="text-align:center;">No hay ventas pagadas en este rango de fechas.</td></tr>';
        resumenVentasProducto(0, 0, 0, 0);
        return;
      }

      let totalUnidades = 0,
        totalIngresos = 0,
        bajoMinimo = 0;
      filas.forEach((f) => {
        totalUnidades += f.unidades;
        totalIngresos += f.ingresos;
        if (f.bajo) bajoMinimo++;
        const tr = document.createElement("tr");
        if (f.bajo) tr.className = "rep-bajo-minimo";
        tr.innerHTML = `
                    <td><strong>${BV.escapar(f.nombre)}</strong></td>
                    <td class="rep-num">${f.unidades}</td>
                    <td class="rep-num"><strong>${BV.moneda(f.ingresos)}</strong></td>
                    <td class="rep-num">${f.controla ? `<span class="badge ${f.bajo ? "orange" : "green"}">${f.stock}</span>` : "—"}</td>
                    <td class="rep-num">${f.controla ? f.minimo : "—"}</td>
                    <td>${!f.controla ? '<span class="badge">Sin control</span>' : f.bajo ? '<span class="badge orange"><i class="fa-solid fa-triangle-exclamation"></i> Bajo mínimo</span>' : '<span class="badge green">OK</span>'}</td>
                `;
        tbVentasProducto.appendChild(tr);
      });
      resumenVentasProducto(
        totalUnidades,
        totalIngresos,
        filas.length,
        bajoMinimo,
      );
    } catch (e) {
      if (consulta !== repVpConsultaId) return;
      console.error("Error al cargar ventas por producto:", e);
      tbVentasProducto.innerHTML =
        '<tr><td colspan="6" style="text-align:center;color:var(--red);">No se pudo cargar el reporte.</td></tr>';
      resumenVentasProducto("–", "–", "–", "–");
      errorVentasProducto((e && e.message) || "Error al consultar el reporte.");
    }
  }

  if (repVpConsultar)
    repVpConsultar.addEventListener("click", cargarVentasProducto);
  [repVpDesde, repVpHasta].forEach((el) => {
    if (el)
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          cargarVentasProducto();
        }
      });
  });

  // Cargar todos los datos del inventario y administración
  async function inicializarInventario() {
    await Promise.all([
      cargarProductos(),
      cargarMarcas(),
      cargarCategorias(),
      cargarUsuarios(),
      cargarRoles(),
      cargarProveedores(),
      cargarVentas(),
      cargarDevoluciones(),
      cargarCompras(),
      cargarCitas(),
      cargarRecetas(),
      cargarBloqueosCalendario(),
      cargarPromociones(),
      cargarReportes(),
      cargarReportesSuspension(),
      cargarVentasProducto(),
    ]);
  }

  // Recargar la sección correspondiente cuando el usuario cambia de pestaña
  if (window.PanelNav && typeof window.PanelNav.alCambiar === "function") {
    window.PanelNav.alCambiar((seccion) => {
      if (seccion === "ventas") {
        cargarVentas();
        cargarDevoluciones();
      } else if (seccion === "compras") {
        cargarCompras();
        cargarProveedores();
      } else if (seccion === "citas") {
        cargarCitas();
        cargarRecetas();
        cargarBloqueosCalendario();
        inicializarFormularioBloqueo();
        inicializarHorariosAtencion();
        cargarHorariosAtencion();
      } else if (seccion === "promociones") {
        cargarPromociones();
      } else if (seccion === "reportes") {
        cargarReportes();
        cargarReportesSuspension();
        cargarVentasProducto();
      } else if (seccion === "inventario" || seccion === "catalogo") {
        cargarProductos();
        cargarMarcas();
        cargarCategorias();
      } else if (seccion === "usuarios") {
        cargarUsuarios();
        cargarRoles();
      }
    });
  }

  // Iniciar carga al estar listo el DOM
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializarInventario);
  } else {
    inicializarInventario();
  }
})();
