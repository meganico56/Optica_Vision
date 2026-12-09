// inicio.js — Optimizado para rendimiento
// Comportamiento de la página de Inicio: animaciones, carruseles,
// navbar scroll y modales de ayuda.

document.addEventListener("DOMContentLoaded", () => {
    const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const modeloPodio = document.querySelector(".glasses-model");
    const manoModelo = document.getElementById("guiaModelo");
    if (movimientoReducido && modeloPodio) modeloPodio.removeAttribute("auto-rotate");

    if (modeloPodio && manoModelo && !movimientoReducido) {
        const contenedorModelo = modeloPodio.closest(".viewer-container");
        let temporizadorGuia = null;
        let temporizadorMovimiento = null;
        let temporizadorSoltar = null;
        let punteroActivo = false;
        let tecladoActivo = false;
        let posicionMano = { x: 0.5, y: 0.5 };

        function ocultarGuia() {
            clearTimeout(temporizadorGuia);
            clearTimeout(temporizadorMovimiento);
            clearTimeout(temporizadorSoltar);
            temporizadorGuia = null;
            temporizadorMovimiento = null;
            temporizadorSoltar = null;
            manoModelo.classList.remove("is-visible", "is-presionado");
        }

        function moverModeloConGuia() {
            if (!modeloPodio.loaded) return;

            const modeloRect = modeloPodio.getBoundingClientRect();
            const contenedorRect = contenedorModelo.getBoundingClientRect();
            const destino = {
                x: 0.2 + Math.random() * 0.6,
                y: 0.2 + Math.random() * 0.6,
            };
            const deltaX = (destino.x - posicionMano.x) * modeloRect.width;
            const deltaY = (destino.y - posicionMano.y) * modeloRect.height;
            const distancia = Math.hypot(deltaX, deltaY);
            const duracion = Math.min(
                1250,
                Math.max(450, distancia * (3 + Math.random() * 1.5)),
            );
            const orbita = modeloPodio.getCameraOrbit();
            const theta = orbita.theta - (deltaX / modeloRect.width) * Math.PI * 2;
            const phi = Math.min(
                2,
                Math.max(
                    0.75,
                    orbita.phi - (deltaY / modeloRect.height) * Math.PI * 0.65,
                ),
            );
            const manoX =
                modeloRect.left -
                contenedorRect.left +
                modeloRect.width * posicionMano.x;
            const manoY =
                modeloRect.top -
                contenedorRect.top +
                modeloRect.height * posicionMano.y;
            const destinoX =
                modeloRect.left - contenedorRect.left + modeloRect.width * destino.x;
            const destinoY =
                modeloRect.top - contenedorRect.top + modeloRect.height * destino.y;

            manoModelo.style.setProperty("--duracion-arrastre", duracion + "ms");
            manoModelo.style.left = manoX + "px";
            manoModelo.style.top = manoY + "px";
            manoModelo.classList.add("is-visible", "is-presionado");

            temporizadorSoltar = setTimeout(() => {
                manoModelo.style.left = destinoX + "px";
                manoModelo.style.top = destinoY + "px";
                modeloPodio.setAttribute(
                    "camera-orbit",
                    theta + "rad " + phi + "rad " + orbita.radius + "m",
                );
                temporizadorSoltar = setTimeout(() => {
                    manoModelo.classList.remove("is-presionado");
                    posicionMano = destino;
                    temporizadorMovimiento = setTimeout(
                        moverModeloConGuia,
                        350 + Math.random() * 800,
                    );
                }, duracion);
            }, 120);
        }

        function programarGuia() {
            clearTimeout(temporizadorGuia);
            if (punteroActivo || tecladoActivo) return;
            temporizadorGuia = setTimeout(() => {
                if (!modeloPodio.loaded) return;
                posicionMano = { x: 0.5, y: 0.5 };
                moverModeloConGuia();
            }, 4500);
        }

        modeloPodio.addEventListener("pointerdown", () => {
            punteroActivo = true;
            ocultarGuia();
        });
        window.addEventListener("pointerup", () => {
            if (!punteroActivo) return;
            punteroActivo = false;
            programarGuia();
        });
        window.addEventListener("pointercancel", () => {
            punteroActivo = false;
            programarGuia();
        });
        modeloPodio.addEventListener("keydown", () => {
            tecladoActivo = true;
            ocultarGuia();
        });
        modeloPodio.addEventListener("keyup", () => {
            tecladoActivo = false;
            programarGuia();
        });

        if (modeloPodio.loaded) programarGuia();
        else modeloPodio.addEventListener("load", programarGuia, { once: true });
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