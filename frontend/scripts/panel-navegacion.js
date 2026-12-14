
(function () {
    'use strict';

    const archivo = location.pathname.split('/').pop() || 'panel';
    const CLAVE = 'bv_seccion:' + archivo;
    const oyentes = [];
    let actual = null;

    function cambiar(nombre) {
        const destino = document.getElementById('sec-' + nombre);
        if (!destino) return false;

        document.querySelectorAll('.nav-item').forEach((item) => {
            item.classList.toggle('active', item.dataset.section === nombre);
        });
        document.querySelectorAll('.section-content').forEach((sec) => {
            sec.classList.toggle('active', sec === destino);
        });

        actual = nombre;
        try { localStorage.setItem(CLAVE, nombre); } catch (e) { /* almacenamiento bloqueado */ }

        oyentes.forEach((fn) => {
            try { fn(nombre); } catch (e) { console.error('Error al cargar la sección ' + nombre, e); }
        });
        return true;
    }

    window.PanelNav = {
        ir: cambiar,
        actual: () => actual,
        alCambiar: (fn) => { oyentes.push(fn); }
    };

    // Manejo unificado de tema Claro / Oscuro para todos los paneles (admin, empleado, usuario)
    const MANEJA_TEMA = true;
    const CLAVE_TEMA = 'pub_theme';
    const CLAVES_TEMA_ANTERIORES = ['bv_admin_theme', 'theme', 'bv-theme'];
    const LOGO_OSCURO = '../imagenes/logos/Logo_modo_oscuro.png';
    const LOGO_CLARO = '../imagenes/logos/Logo_modo_claro.png';
    let temporizadorAnimacionTema;

    function aplicarTema(tema) {
        const raiz = document.documentElement;
        const icon = document.getElementById('themeToggleIcon');
        const texto = document.getElementById('themeToggleText');
        const botonTema = document.getElementById('themeToggleBtn');
        const logo = document.getElementById('mainLogo');

        if (tema === 'light') {
            raiz.classList.add('light-mode');
            raiz.classList.remove('dark-mode');
            if (icon) icon.className = 'fa-solid fa-moon';
            if (texto) texto.textContent = 'Modo oscuro';
            if (botonTema) {
                botonTema.setAttribute('aria-label', 'Activar modo oscuro');
                botonTema.title = 'Activar modo oscuro';
            }
            if (logo) logo.src = LOGO_CLARO;
        } else {
            raiz.classList.remove('light-mode');
            raiz.classList.add('dark-mode');
            if (icon) icon.className = 'fa-solid fa-sun';
            if (texto) texto.textContent = 'Modo claro';
            if (botonTema) {
                botonTema.setAttribute('aria-label', 'Activar modo claro');
                botonTema.title = 'Activar modo claro';
            }
            if (logo) logo.src = LOGO_OSCURO;
        }

    }

    function toggleTema() {
        const raiz = document.documentElement;
        const botonTema = document.getElementById('themeToggleBtn');
        raiz.classList.remove('theme-transition');
        if (botonTema) botonTema.classList.remove('is-animating');
        void raiz.offsetWidth;
        raiz.classList.add('theme-transition');
        if (botonTema) botonTema.classList.add('is-animating');

        window.clearTimeout(temporizadorAnimacionTema);
        temporizadorAnimacionTema = window.setTimeout(() => {
            raiz.classList.remove('theme-transition');
            if (botonTema) botonTema.classList.remove('is-animating');
        }, 900);

        const esClaro = raiz.classList.contains('light-mode');
        const nuevoTema = esClaro ? 'dark' : 'light';
        aplicarTema(nuevoTema);
        guardarTema(nuevoTema);
    }

    function obtenerTemaInicial() {
        let temaGuardado = null;
        try {
            temaGuardado = localStorage.getItem(CLAVE_TEMA);
            if (temaGuardado !== 'dark' && temaGuardado !== 'light') {
                temaGuardado = CLAVES_TEMA_ANTERIORES
                    .map((clave) => localStorage.getItem(clave))
                    .find((tema) => tema === 'dark' || tema === 'light') || null;
            }
            if (temaGuardado) localStorage.setItem(CLAVE_TEMA, temaGuardado);
        } catch (error) {
            console.error('No se pudo leer o guardar la preferencia de tema:', error);
        }

        return temaGuardado === 'dark' || temaGuardado === 'light'
            ? temaGuardado
            : 'light';
    }

    function guardarTema(tema) {
        try {
            localStorage.setItem(CLAVE_TEMA, tema);
        } catch (error) {
            console.error('No se pudo guardar la preferencia de tema:', error);
        }
    }

    // Aplicar clase a :root de inmediato para evitar parpadeos visuales al cargar
    (function precargarTema() {
        if (!MANEJA_TEMA) return;
        const tema = obtenerTemaInicial();
        if (tema === 'light') {
            document.documentElement.classList.add('light-mode');
            document.documentElement.classList.remove('dark-mode');
        } else {
            document.documentElement.classList.remove('light-mode');
            document.documentElement.classList.add('dark-mode');
        }
    })();

    window.addEventListener('storage', (evento) => {
        if (
            MANEJA_TEMA &&
            evento.key === CLAVE_TEMA &&
            (evento.newValue === 'dark' || evento.newValue === 'light')
        ) {
            aplicarTema(evento.newValue);
        }
    });

    function iniciarTema() {
        if (!MANEJA_TEMA) return;
        const tema = obtenerTemaInicial();
        aplicarTema(tema);

        const btnToggle = document.getElementById('themeToggleBtn');
        if (btnToggle) {
            btnToggle.addEventListener('click', toggleTema);
        }
    }

    // Un solo listener para el menú lateral y para los botones "Ver todas" (data-goto).
    document.addEventListener('click', (e) => {
        const el = e.target.closest('.nav-item[data-section], [data-goto]');
        if (el) {
            e.preventDefault();
            cambiar(el.dataset.section || el.dataset.goto);
            // Si está en pantalla pequeña, cerrar sidebar al navegar
            const sidebar = document.getElementById('sidebar');
            if (sidebar && sidebar.classList.contains('open')) {
                sidebar.classList.remove('open');
            }
            return;
        }

        // Abrir menú móvil
        if (e.target.closest('#menuToggle')) {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) sidebar.classList.add('open');
            return;
        }

        const sidebar = document.getElementById('sidebar');
        if (
            sidebar &&
            sidebar.classList.contains('open') &&
            window.matchMedia('(max-width: 768px)').matches &&
            !sidebar.contains(e.target)
        ) {
            sidebar.classList.remove('open');
        }
    });

    function iniciar() {
        iniciarTema();

        let guardada = null;
        try { guardada = localStorage.getItem(CLAVE); } catch (e) { /* ignorar */ }

        // Si la sección guardada ya no existe (otro rol, por ejemplo) se cae al dashboard.
        if (!cambiar(guardada || 'dashboard')) cambiar('dashboard');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();