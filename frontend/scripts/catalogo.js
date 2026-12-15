(function () {
  "use strict";

  // Ruta de las imágenes respecto a /paginas/ (la BD solo guarda el nombre del archivo).
  const RUTA_IMAGENES = "../imagenes/productos/";

  const lista = document.getElementById("listaProductos");
  const estado = document.getElementById("estadoLista");
  const contenido = document.getElementById("contenidoCatalogo");
  const resumen = document.getElementById("resumenBusqueda");
  const filtros = document.getElementById("filtros");
  const plantilla = document.getElementById("tplProducto");

  const busqueda = (new URLSearchParams(location.search).get("q") || "").trim();
  const productosPorId = new Map();
  let filtroActual = "todos";
  let ultimaPeticion = 0;

  function aItemCarrito(p) {
    return {
      id: p.id,
      nombre: p.nombre,
      marca: p.marca,
      descripcion: p.descripcion,
      precio: p.precio,
      imagen: RUTA_IMAGENES + p.imagen,
      stock: p.stock,
    };
  }

  function mostrarEstado(texto) {
    estado.textContent = texto;
    estado.hidden = false;
  }

  function pintar(productos) {
    lista.innerHTML = "";
    productosPorId.clear();
    contenido.hidden = false;

    if (productos.length === 0) {
      mostrarEstado(
        busqueda
          ? "No encontramos productos para tu búsqueda."
          : "No hay productos en esta categoría.",
      );
      return;
    }
    estado.hidden = true;

    const fragmento = document.createDocumentFragment();
    productos.forEach((p) => {
      productosPorId.set(String(p.id), p);

      const tarjeta = plantilla.content.firstElementChild.cloneNode(true);
      tarjeta.dataset.id = p.id;

      const url = "visualizador-producto.html?id=" + encodeURIComponent(p.id);
      tarjeta.querySelectorAll(".enlace-producto").forEach((a) => {
        a.href = url;
      });

      const img = tarjeta.querySelector(".img-producto");
      const modelo3d = tarjeta.querySelector(".modelo-3d-producto");
      img.alt = p.nombre;
      img.src = RUTA_IMAGENES + (p.imagen || "gafas-modelo1.png");
      img.onerror = () => {
        img.onerror = null;
        img.src = RUTA_IMAGENES + "gafas-modelo1.png";
      };
      modelo3d.hidden = true;
      if (p.modelo_3d) {
        modelo3d.alt = p.nombre || "Modelo 3D del producto";
        modelo3d.dataset.loaded = "false";
        modelo3d.hidden = false;
        modelo3d.addEventListener("load", () => {
          modelo3d.dataset.loaded = "true";
          modelo3d.hidden = false;
          img.hidden = true;
        }, { once: true });
        modelo3d.addEventListener("error", () => {
          modelo3d.dataset.loaded = "false";
          modelo3d.hidden = true;
          img.hidden = false;
        }, { once: true });
        modelo3d.setAttribute(
          "src",
          "../Modelos_3D/" + encodeURIComponent(p.modelo_3d),
        );
      } else {
        modelo3d.removeAttribute("src");
        delete modelo3d.dataset.loaded;
        img.hidden = false;
      }
      tarjeta.querySelector(".nombre-producto").textContent = p.nombre;
      tarjeta.querySelector(".precio").textContent = BV.moneda(p.precio);
      tarjeta.querySelector(".existencia").textContent =
        "Existencias: " + Number(p.stock);

      const categoria = String(p.categoria || "").trim().toLowerCase();
      const genero = String(p.genero || "").trim().toLowerCase();
      const etiqueta =
        categoria === "accesorios"
          ? "Accesorio"
          : genero === "mujer"
            ? "Mujer"
            : genero === "hombre"
              ? "Hombre"
              : genero === "infantil"
                ? "Niños"
                : "Unisex";
      tarjeta.querySelector(".producto-etiqueta").textContent = etiqueta;

      const agotado = p.stock <= 0;
      tarjeta.classList.toggle("agotado", agotado);
      tarjeta.querySelector(".badge-agotado").hidden = !agotado;
      tarjeta.querySelectorAll("button[data-accion]").forEach((b) => {
        b.disabled = agotado;
      });

      fragmento.appendChild(tarjeta);
    });
    lista.appendChild(fragmento);
  }

  function filtrarProductos(productos) {
    if (filtroActual === "todos") return productos;

    const [campo, valor] = filtroActual.split(":");
    return productos.filter((producto) => {
      const valorProducto =
        campo === "genero"
          ? producto.genero
          : campo === "categoria"
            ? producto.categoria
            : "";
      return (
        String(valorProducto || "").trim().toLowerCase() ===
        valor.toLowerCase()
      );
    });
  }

  async function cargar() {
    const peticion = ++ultimaPeticion;
    const params = { q: busqueda, vista: "publica" };

    // "genero:Mujer" / "categoria:Accesorios" -> ?genero=Mujer / ?categoria=Accesorios
    if (filtroActual !== "todos") {
      const [campo, valor] = filtroActual.split(":");
      params[campo] = valor;
    }

    lista.innerHTML = "";
    mostrarEstado("Cargando productos…");

    try {
      const estadoApi = await Api.get("/api/health");
      if (!estadoApi || estadoApi.database !== "ok") {
        throw new Error("La base de datos no está disponible.");
      }

      const productos = await Api.get("/api/productos", params);
      if (peticion !== ultimaPeticion) return; // llegó una respuesta más nueva
      pintar(filtrarProductos(productos));
    } catch (error) {
      if (peticion !== ultimaPeticion) return;
      mostrarEstado(
        "El catálogo estará disponible cuando se inicie la base de datos. " +
          error.message,
      );
    }
  }

  // Filtros
  filtros.addEventListener("click", (e) => {
    const enlace = e.target.closest("a[data-filtro]");
    if (!enlace) return;
    e.preventDefault();

    filtros.querySelectorAll("a").forEach((a) => a.classList.remove("activo"));
    enlace.classList.add("activo");
    filtroActual = enlace.dataset.filtro;
    cargar();
  });

  // Botones de cada tarjeta
  lista.addEventListener("click", (e) => {
    const boton = e.target.closest("button[data-accion]");
    if (!boton) return;

    const producto = productosPorId.get(
      boton.closest(".producto-card").dataset.id,
    );
    if (!producto) return;

    const item = aItemCarrito(producto);

    if (boton.dataset.accion === "agregar") {
      const resultado = Carrito.agregar(item, 1);
      if (!resultado.ok) alert(resultado.mensaje);
    } else if (boton.dataset.accion === "comprar") {
      // formulario-pedido.html pide iniciar sesión si hace falta y vuelve a esa página.
      Carrito.iniciarCompra([Object.assign({}, item, { cantidad: 1 })]);
      location.href = "formulario-pedido.html";
    }
  });

  if (busqueda) {
    resumen.textContent = "Resultados para “" + busqueda + "”";
    resumen.hidden = false;
  }

  cargar();
})();
// =====================================
// MODALES DE AYUDA DEL FOOTER
// =====================================

document.addEventListener("DOMContentLoaded", () => {
  const botonesAyuda = document.querySelectorAll(".ayuda-link");
  const modalesAyuda = document.querySelectorAll(".ayuda-modal");

  // Abrir modal correspondiente
  botonesAyuda.forEach((boton) => {
    boton.addEventListener("click", () => {
      const idModal = boton.dataset.modal;
      const modal = document.getElementById(idModal);

      if (modal) {
        modal.style.display = "flex";
      }
    });
  });

  // Cerrar con la X
  document.querySelectorAll(".ayuda-cerrar").forEach((boton) => {
    boton.addEventListener("click", () => {
      const modal = boton.closest(".ayuda-modal");

      modal.style.display = "none";
    });
  });

  // Cerrar al hacer clic fuera del contenido
  modalesAyuda.forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        modal.style.display = "none";
      }
    });
  });

  // Cerrar presionando ESC
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      modalesAyuda.forEach((modal) => {
        modal.style.display = "none";
      });
    }
  });
});
