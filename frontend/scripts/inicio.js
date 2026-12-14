// inicio.js — Optimizado para rendimiento
// Comportamiento de la página de Inicio: animaciones, carruseles y modales de ayuda.

document.addEventListener("DOMContentLoaded", () => {
    const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const modeloPodio = document.querySelector(".glasses-model");
    const cursorModelo = document.getElementById("cursorModelo3d");
    if (movimientoReducido && modeloPodio) modeloPodio.removeAttribute("auto-rotate");

    if (modeloPodio && cursorModelo && !movimientoReducido) {
        const contenedorModelo = modeloPodio.closest(".viewer-container");
        let temporizadorGuia = null;
        let temporizadorMovimiento = null;
        let temporizadorSoltar = null;
        let punteroActivo = false;
        let tecladoActivo = false;
        let posicionCursor = { x: 0.5, y: 0.5 };
        let indiceRutaCursor = 0;
        const puntoContactoCursor = { x: 0.963, y: 0.597 };
        const rutaCursor = [
            { x: 0.26, y: 0.3 },
            { x: 0.72, y: 0.32 },
            { x: 0.7, y: 0.68 },
            { x: 0.3, y: 0.68 },
            { x: 0.5, y: 0.48 },
        ];

        function ocultarGuia() {
            clearTimeout(temporizadorGuia);
            clearTimeout(temporizadorMovimiento);
            clearTimeout(temporizadorSoltar);
            temporizadorGuia = null;
            temporizadorMovimiento = null;
            temporizadorSoltar = null;
            cursorModelo.classList.remove(
                "is-visible",
                "is-presionado",
                "is-desplazando",
            );
        }

        function moverModeloConGuia() {
            if (!modeloPodio.loaded) {
                modeloPodio.addEventListener("load", programarGuia, { once: true });
                return;
            }

            const modeloRect = modeloPodio.getBoundingClientRect();
            const contenedorRect = contenedorModelo.getBoundingClientRect();
            const destino = rutaCursor[indiceRutaCursor];
            indiceRutaCursor = (indiceRutaCursor + 1) % rutaCursor.length;
            const deltaX = (destino.x - posicionCursor.x) * modeloRect.width;
            const deltaY = (destino.y - posicionCursor.y) * modeloRect.height;
            const distancia = Math.hypot(deltaX, deltaY);
            const duracion = Math.min(
                1400,
                Math.max(900, distancia * (3 + Math.random() * 1.5)),
            );
            const orbita = modeloPodio.getCameraOrbit();
            const theta = orbita.theta - (deltaX / modeloRect.width) * Math.PI;
            const phi = Math.min(
                2,
                Math.max(
                    0.75,
                    orbita.phi - (deltaY / modeloRect.height) * Math.PI * 0.3,
                ),
            );
            const inicioCursorX =
                modeloRect.left -
                contenedorRect.left +
                modeloRect.width * posicionCursor.x;
            const inicioCursorY =
                modeloRect.top -
                contenedorRect.top +
                modeloRect.height * posicionCursor.y;
            const destinoCursorX =
                modeloRect.left - contenedorRect.left + modeloRect.width * destino.x;
            const destinoCursorY =
                modeloRect.top - contenedorRect.top + modeloRect.height * destino.y;
            const desplazamientoContactoX =
                cursorModelo.offsetWidth * puntoContactoCursor.x;
            const desplazamientoContactoY =
                cursorModelo.offsetHeight * puntoContactoCursor.y;

            cursorModelo.style.setProperty("--duracion-arrastre", duracion + "ms");
            cursorModelo.style.left = inicioCursorX - desplazamientoContactoX + "px";
            cursorModelo.style.top = inicioCursorY - desplazamientoContactoY + "px";
            cursorModelo.classList.add("is-visible", "is-presionado");

            temporizadorSoltar = setTimeout(() => {
                cursorModelo.classList.add("is-desplazando");
                cursorModelo.style.left =
                    destinoCursorX - desplazamientoContactoX + "px";
                cursorModelo.style.top =
                    destinoCursorY - desplazamientoContactoY + "px";
                modeloPodio.setAttribute(
                    "camera-orbit",
                    theta + "rad " + phi + "rad " + orbita.radius + "m",
                );
                temporizadorSoltar = setTimeout(() => {
                    cursorModelo.classList.remove(
                        "is-presionado",
                        "is-desplazando",
                    );
                    posicionCursor = destino;
                    temporizadorMovimiento = setTimeout(
                        moverModeloConGuia,
                        350 + Math.random() * 800,
                    );
                }, duracion);
            }, 120);
        }

        function programarGuia(espera = 0) {
            clearTimeout(temporizadorGuia);
            if (punteroActivo || tecladoActivo || !modeloPodio.loaded) return;
            temporizadorGuia = setTimeout(() => {
                if (!modeloPodio.loaded) return;
                posicionCursor = { x: 0.5, y: 0.5 };
                moverModeloConGuia();
            }, espera);
        }

        modeloPodio.addEventListener("pointerdown", () => {
            punteroActivo = true;
            ocultarGuia();
        });
        window.addEventListener("pointerup", () => {
            if (!punteroActivo) return;
            punteroActivo = false;
            programarGuia(4500);
        });
        window.addEventListener("pointercancel", () => {
            punteroActivo = false;
            programarGuia(4500);
        });
        modeloPodio.addEventListener("keydown", () => {
            tecladoActivo = true;
            ocultarGuia();
        });
        modeloPodio.addEventListener("keyup", () => {
            tecladoActivo = false;
            programarGuia(4500);
        });

        if (modeloPodio.loaded) programarGuia();
        else modeloPodio.addEventListener("load", programarGuia, { once: true });
    }

    const visorModelos3d = document.getElementById("modelo3dInicio");
    const estadoModelo3d = document.getElementById("estadoModelo3d");
    const indicadoresModelos3d = document.getElementById("indicadoresModelos3d");
    const botonModeloAnterior = document.getElementById("modelo3dAnterior");
    const botonModeloSiguiente = document.getElementById("modelo3dSiguiente");
    const modelos3dInicio = [
        {
            archivo: "modelo_claude.glb",
            nombre: "Gafas de exhibición",
        },
        {
            archivo: "gafas.glb",
            nombre: "Gafas modelo principal",
        },
    ];

    if (
        visorModelos3d &&
        estadoModelo3d &&
        indicadoresModelos3d &&
        botonModeloAnterior &&
        botonModeloSiguiente
    ) {
        let indiceModeloActual = 0;
        let temporizadorModelos3d = null;
        let modeloCargado = visorModelos3d.loaded;
        let punteroPresionadoEnModelo = false;
        let alCargarModelo = null;
        let alFallarModelo = null;
        const INTERVALO_MODELOS_3D = 4000;

        function precargarSiguienteModelo() {
            const siguienteModelo = modelos3dInicio[1];
            const precarga = document.createElement("link");
            precarga.rel = "prefetch";
            precarga.as = "fetch";
            precarga.crossOrigin = "anonymous";
            precarga.href = `../Modelos_3D/${siguienteModelo.archivo}`;
            document.head.append(precarga);
        }

        function detenerRotacionModelos3d() {
            clearTimeout(temporizadorModelos3d);
            temporizadorModelos3d = null;
        }

        function programarRotacionModelos3d() {
            detenerRotacionModelos3d();
            if (
                movimientoReducido ||
                document.hidden ||
                !modeloCargado ||
                punteroPresionadoEnModelo
            ) {
                return;
            }
            temporizadorModelos3d = setTimeout(() => {
                mostrarModelo(indiceModeloActual + 1);
            }, INTERVALO_MODELOS_3D);
        }

        visorModelos3d.addEventListener("pointerdown", () => {
            punteroPresionadoEnModelo = true;
            detenerRotacionModelos3d();
        });
        window.addEventListener("pointerup", () => {
            if (!punteroPresionadoEnModelo) return;
            punteroPresionadoEnModelo = false;
            programarRotacionModelos3d();
        });
        window.addEventListener("pointercancel", () => {
            if (!punteroPresionadoEnModelo) return;
            punteroPresionadoEnModelo = false;
            programarRotacionModelos3d();
        });

        function actualizarIndicadores() {
            indicadoresModelos3d.replaceChildren(
                ...modelos3dInicio.map((modelo, indice) => {
                    const indicador = document.createElement("button");
                    indicador.type = "button";
                    indicador.className = "modelo-3d-indicador";
                    indicador.setAttribute(
                        "aria-label",
                        `Mostrar ${modelo.nombre}`,
                    );
                    indicador.setAttribute(
                        "aria-current",
                        String(indice === indiceModeloActual),
                    );
                    indicador.addEventListener("click", () => mostrarModelo(indice));
                    return indicador;
                }),
            );
        }

        function mostrarModelo(indiceSolicitado) {
            detenerRotacionModelos3d();
            indiceModeloActual =
                (indiceSolicitado + modelos3dInicio.length) % modelos3dInicio.length;
            const indiceSeleccionado = indiceModeloActual;
            const modelo = modelos3dInicio[indiceModeloActual];
            const rutaModelo = `../Modelos_3D/${modelo.archivo}`;
            const etiqueta = `${modelo.nombre} (${indiceModeloActual + 1} de ${modelos3dInicio.length})`;

            actualizarIndicadores();
            visorModelos3d.alt = `Modelo 3D: ${modelo.nombre}`;
            visorModelos3d.setAttribute("camera-orbit", "0deg 75deg auto");

            if (visorModelos3d.getAttribute("src") === rutaModelo) {
                estadoModelo3d.textContent = etiqueta;
                modeloCargado = visorModelos3d.loaded;
                programarRotacionModelos3d();
                return;
            }

            if (alCargarModelo) {
                visorModelos3d.removeEventListener("load", alCargarModelo);
            }
            if (alFallarModelo) {
                visorModelos3d.removeEventListener("error", alFallarModelo);
            }

            estadoModelo3d.textContent = `Cargando ${etiqueta}...`;
            modeloCargado = false;
            alCargarModelo = () => {
                visorModelos3d.removeEventListener("error", alFallarModelo);
                if (indiceModeloActual !== indiceSeleccionado) return;
                estadoModelo3d.textContent = etiqueta;
                modeloCargado = true;
                programarRotacionModelos3d();
            };
            alFallarModelo = () => {
                visorModelos3d.removeEventListener("load", alCargarModelo);
                if (indiceModeloActual !== indiceSeleccionado) return;
                estadoModelo3d.textContent = `No se pudo cargar ${modelo.nombre}.`;
                modeloCargado = true;
                programarRotacionModelos3d();
            };
            visorModelos3d.addEventListener("load", alCargarModelo, { once: true });
            visorModelos3d.addEventListener("error", alFallarModelo, { once: true });
            visorModelos3d.setAttribute("src", rutaModelo);
        }

        botonModeloAnterior.addEventListener("click", () => {
            mostrarModelo(indiceModeloActual - 1);
        });
        botonModeloSiguiente.addEventListener("click", () => {
            mostrarModelo(indiceModeloActual + 1);
        });
        actualizarIndicadores();

        if (modeloCargado) {
            precargarSiguienteModelo();
            programarRotacionModelos3d();
        } else {
            const rutaInicial = visorModelos3d.getAttribute("src");
            const iniciarAlCargar = () => {
                if (
                    indiceModeloActual !== 0 ||
                    visorModelos3d.getAttribute("src") !== rutaInicial
                ) {
                    return;
                }
                modeloCargado = true;
                if (visorModelos3d.loaded) precargarSiguienteModelo();
                programarRotacionModelos3d();
            };
            visorModelos3d.addEventListener("load", iniciarAlCargar, { once: true });
            visorModelos3d.addEventListener("error", iniciarAlCargar, { once: true });
        }

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) detenerRotacionModelos3d();
            else programarRotacionModelos3d();
        });
    }

    // Animación de entrada del hero 
    const elementosAnimados = document.querySelectorAll(".fade-in-up");
    elementosAnimados.forEach((el, index) => {
        setTimeout(() => el.classList.add("visible"), 150 * index);
    });


    // Carrusel de Servicios

    const slides = [
        document.getElementById("slide1"),
        document.getElementById("slide2"),
        document.getElementById("slide3")
    ].filter(Boolean);

    const btnPrev = document.getElementById("servicioPrev");
    const btnNext = document.getElementById("servicioNext");
    const contenedorServicios = document.querySelector(".servicios-contenedor");

    let indiceActual = 0;
    let temporizador = null;
    const INTERVALO = 5000;

    function obtenerIndiceActivo() {
        const idx = slides.findIndex(radio => radio.checked);
        return idx !== -1 ? idx : 0;
    }

    function mostrarSlide(idx) {
        indiceActual = (idx + slides.length) % slides.length;
        if (slides[indiceActual]) {
            slides[indiceActual].checked = true;
        }
    }

    function siguienteSlide() {
        indiceActual = obtenerIndiceActivo();
        mostrarSlide(indiceActual + 1);
    }

    function anteriorSlide() {
        indiceActual = obtenerIndiceActivo();
        mostrarSlide(indiceActual - 1);
    }

    function iniciarRotacion() {
        detenerRotacion();
        if (!movimientoReducido && !document.hidden) {
            temporizador = setInterval(siguienteSlide, INTERVALO);
        }
    }

    function detenerRotacion() {
        if (temporizador) {
            clearInterval(temporizador);
            temporizador = null;
        }
    }

    if (slides.length > 0) {
        iniciarRotacion();

        if (btnNext) {
            btnNext.addEventListener("click", () => {
                siguienteSlide();
                iniciarRotacion();
            });
        }

        if (btnPrev) {
            btnPrev.addEventListener("click", () => {
                anteriorSlide();
                iniciarRotacion();
            });
        }

        if (contenedorServicios) {
            contenedorServicios.addEventListener("mouseenter", detenerRotacion);
            contenedorServicios.addEventListener("mouseleave", iniciarRotacion);
        }

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) detenerRotacion();
            else iniciarRotacion();
        });

        document.querySelectorAll(".carrusel-puntos label").forEach((label, i) => {
            label.addEventListener("click", () => {
                indiceActual = i;
                iniciarRotacion();
            });
        });
    }


    // Galería de fotos de "Quiénes somos"

    const nosotrosCarrusel = document.getElementById("nosotrosCarrusel");
    const nosotrosTrack = document.getElementById("nosotrosCarruselTrack");
    const nosotrosFotos = nosotrosTrack ? Array.from(nosotrosTrack.querySelectorAll("img")) : [];
    const fotoAnterior = document.getElementById("nosotrosFotoAnterior");
    const fotoSiguiente = document.getElementById("nosotrosFotoSiguiente");
    const dash = nosotrosCarrusel ? nosotrosCarrusel.querySelector(".nosotros-carrusel-dash") : null;
    let indiceFoto = 0;
    let temporizadorFotos = null;
    let dashFrame = null;

    function mostrarFoto(indice) {
        indiceFoto = (indice + nosotrosFotos.length) % nosotrosFotos.length;
        nosotrosTrack.style.transform = `translateX(-${indiceFoto * (100 / nosotrosFotos.length)}%)`;
        nosotrosFotos.forEach((foto, i) => {
            foto.setAttribute("aria-hidden", i === indiceFoto ? "false" : "true");
        });

        if (dash) {
            dash.classList.remove("is-activo");
            if (dashFrame) cancelAnimationFrame(dashFrame);
            dashFrame = requestAnimationFrame(() => {
                dash.classList.add("is-activo");
                dashFrame = null;
            });
        }
    }

    function detenerRotacionFotos() {
        if (temporizadorFotos) {
            clearInterval(temporizadorFotos);
            temporizadorFotos = null;
        }
    }

    function iniciarRotacionFotos() {
        detenerRotacionFotos();
        if (!movimientoReducido && !document.hidden && nosotrosFotos.length > 1) {
            temporizadorFotos = setInterval(() => mostrarFoto(indiceFoto + 1), 4000);
        }
    }

    if (nosotrosCarrusel && nosotrosFotos.length > 1) {
        if (fotoSiguiente) {
            fotoSiguiente.addEventListener("click", () => {
                mostrarFoto(indiceFoto + 1);
                iniciarRotacionFotos();
            });
        }

        if (fotoAnterior) {
            fotoAnterior.addEventListener("click", () => {
                mostrarFoto(indiceFoto - 1);
                iniciarRotacionFotos();
            });
        }

        document.addEventListener("visibilitychange", iniciarRotacionFotos);
        iniciarRotacionFotos();
    }


    // Carrusel de Reseñas (con IntersectionObserver)

    const resenasWrapper = document.querySelector(".resenas-carrusel-wrapper");
    const resenasTrack = document.getElementById("resenasTrack");

    if (resenasWrapper && resenasTrack) {
        const originalCards = Array.from(resenasTrack.children);
        originalCards.forEach(card => {
            resenasTrack.appendChild(card.cloneNode(true));
        });

        let posX = 0;
        let isDown = false;
        let startX = 0;
        let scrollStart = 0;
        const speed = 0.8;
        let resenasVisible = false;
        let rafId = null;

        function obtenerAnchoMitad() {
            return resenasTrack.scrollWidth / 2;
        }

        function animar() {
            if (!resenasVisible) { rafId = null; return; }
            if (!isDown) {
                posX -= speed;
                const mitad = obtenerAnchoMitad();
                if (Math.abs(posX) >= mitad) {
                    posX = 0;
                }
                resenasTrack.style.transform = `translateX(${posX}px)`;
            }
            rafId = requestAnimationFrame(animar);
        }

        // IntersectionObserver: solo anima cuando es visible
        const resenasObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                resenasVisible = entry.isIntersecting && !movimientoReducido && !document.hidden;
                if (resenasVisible && !rafId) {
                    rafId = requestAnimationFrame(animar);
                }
                if (!resenasVisible && rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
            });
        }, { threshold: 0.1 });

        resenasObserver.observe(resenasWrapper);

        document.addEventListener("visibilitychange", () => {
            if (document.hidden && rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
                resenasVisible = false;
            } else if (!document.hidden && !movimientoReducido) {
                resenasVisible = true;
                if (!rafId) rafId = requestAnimationFrame(animar);
            }
        });

        // Eventos de arrastre: registrar mousemove/touchmove solo cuando se necesitan
        function onMouseMove(e) {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - resenasWrapper.offsetLeft;
            const walk = (x - startX) * 1.3;
            posX = scrollStart + walk;
            resenasTrack.style.transform = `translateX(${posX}px)`;
        }

        function onMouseUp() {
            if (!isDown) return;
            isDown = false;
            resenasWrapper.style.cursor = "grab";
            const mitad = obtenerAnchoMitad();
            if (posX > 0) posX = -mitad + (posX % mitad);
            if (Math.abs(posX) >= mitad) posX = -(Math.abs(posX) % mitad);
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("mouseup", onMouseUp);
        }

        resenasWrapper.addEventListener("mousedown", (e) => {
            isDown = true;
            startX = e.pageX - resenasWrapper.offsetLeft;
            scrollStart = posX;
            resenasWrapper.style.cursor = "grabbing";
            window.addEventListener("mousemove", onMouseMove);
            window.addEventListener("mouseup", onMouseUp);
        });

        // Eventos táctiles
        function onTouchMove(e) {
            if (!isDown) return;
            const x = e.touches[0].pageX - resenasWrapper.offsetLeft;
            const walk = (x - startX) * 1.3;
            posX = scrollStart + walk;
            resenasTrack.style.transform = `translateX(${posX}px)`;
        }

        function onTouchEnd() {
            if (!isDown) return;
            isDown = false;
            const mitad = obtenerAnchoMitad();
            if (posX > 0) posX = -mitad + (posX % mitad);
            if (Math.abs(posX) >= mitad) posX = -(Math.abs(posX) % mitad);
            window.removeEventListener("touchmove", onTouchMove);
            window.removeEventListener("touchend", onTouchEnd);
        }

        resenasWrapper.addEventListener("touchstart", (e) => {
            isDown = true;
            startX = e.touches[0].pageX - resenasWrapper.offsetLeft;
            scrollStart = posX;
            window.addEventListener("touchmove", onTouchMove, { passive: true });
            window.addEventListener("touchend", onTouchEnd);
        }, { passive: true });
    }


});