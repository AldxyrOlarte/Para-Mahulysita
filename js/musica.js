/* =========================================================
   Reproductor de música  ->  js/musica.js
   Script normal (sin módulos): no depende de Firebase.

   CÓMO AGREGAR CANCIONES:
   1) Pon tus archivos .mp3 en la carpeta  music/
   2) Escribe cada canción en la lista LISTA de abajo
      (t = título, a = artista, d = dedicatoria que se muestra debajo, src = ruta).
   ========================================================= */

(function () {
    // Las rutas de LISTA se cuentan desde la carpeta principal del sitio,
    // así funcionan igual en index.html y en las páginas de pag/
    var SCRIPT = document.currentScript;
    var RAIZ = "";
    try { if (SCRIPT && SCRIPT.src) { RAIZ = new URL("../", SCRIPT.src).href; } } catch (e) {}

    var LISTA = [
        { t: "Nuestra canción", a: "Artista", d: "Esta es la que suena en mi cabeza cuando pienso en ti 💗", src: "music/cancion1.mp3" },
        { t: "Para bailar contigo", a: "Artista", d: "Algún día la bailamos en la sala 💃", src: "music/cancion2.mp3" },
        { t: "Para soñar", a: "Artista", d: "Para que sueñes bonito, mi vida 🌙", src: "music/cancion3.mp3" }
    ];

    // true = intenta empezar sola al abrir la página (después de la broma).
    // Algunos celulares la bloquean: en ese caso se activa tocando el disco.
    var AUTO = true;

    var raiz = document.createElement("div");
    raiz.className = "musica";
    raiz.innerHTML =
        '<div class="musica-panel" id="mu-panel">' +
            '<button type="button" class="mu-cerrar" id="mu-cerrar" aria-label="Cerrar">✕</button>' +
            '<p class="mu-titulo" id="mu-titulo"></p>' +
            '<p class="mu-artista" id="mu-artista"></p>' +
            '<p class="mu-dedic" id="mu-dedic"></p>' +
            '<div class="mu-prog-fila">' +
                '<span id="mu-actual">0:00</span>' +
                '<input type="range" id="mu-prog" min="0" max="1000" value="0" aria-label="Progreso">' +
                '<span id="mu-total">0:00</span>' +
            '</div>' +
            '<div class="mu-botones">' +
                '<button type="button" class="mu-btn mu-mini" id="mu-azar" aria-label="Modo aleatorio" aria-pressed="false">🔀</button>' +
                '<button type="button" class="mu-btn" id="mu-ant" aria-label="Anterior">⏮</button>' +
                '<button type="button" class="mu-btn mu-play" id="mu-play" aria-label="Reproducir">▶</button>' +
                '<button type="button" class="mu-btn" id="mu-sig" aria-label="Siguiente">⏭</button>' +
            '</div>' +
            '<div class="mu-vol">🔈<input type="range" id="mu-vol" min="0" max="100" value="70" aria-label="Volumen">🔊</div>' +
            '<p class="mu-aviso" id="mu-aviso" aria-live="polite"></p>' +
        '</div>' +
        '<button type="button" class="musica-disco" id="mu-disco" aria-label="Abrir reproductor de música">' +
            '<span class="mu-vinilo"></span><span class="mu-nota">🎵</span>' +
        '</button>';
    document.body.appendChild(raiz);

    function $(id) { return document.getElementById(id); }
    var elTitulo = $("mu-titulo"), elArtista = $("mu-artista"), elProg = $("mu-prog");
    var elDedic = $("mu-dedic"), elAzar = $("mu-azar");
    var elActual = $("mu-actual"), elTotal = $("mu-total"), elPlay = $("mu-play"), elAviso = $("mu-aviso");

    var audio = new Audio();
    audio.preload = "none";
    audio.volume = 0.7;

    var idx = 0;
    var aleatorio = false;
    var cargado = false;   // el archivo solo se pide cuando se quiere escuchar
    var fallos = 0;
    var arrastrando = false;
    var queria = false;      // la persona la dejó sonando
    var pendiente = 0;       // segundo al que volver cuando cargue
    var restaurada = false;
    var CLAVE = "musicaEstado";

    function formato(s) {
        if (!isFinite(s)) { return "0:00"; }
        var m = Math.floor(s / 60), r = Math.floor(s % 60);
        return m + ":" + (r < 10 ? "0" : "") + r;
    }

    function mostrar() {
        var c = LISTA[idx];
        elTitulo.textContent = c.t;
        elArtista.textContent = c.a;
        elDedic.textContent = c.d || "";
        elProg.value = 0;
        elActual.textContent = "0:00";
        elTotal.textContent = "0:00";

        if ("mediaSession" in navigator && window.MediaMetadata) {
            navigator.mediaSession.metadata = new MediaMetadata({ title: c.t, artist: c.a });
        }
    }

    function estado(suena) {
        raiz.classList.toggle("sonando", suena);
        elPlay.textContent = suena ? "⏸" : "▶";
        elPlay.setAttribute("aria-label", suena ? "Pausar" : "Reproducir");
    }

    function reproducir() {
        if (!cargado) {
            audio.src = RAIZ + LISTA[idx].src;
            cargado = true;
        }
        var p = audio.play();
        if (p && p.catch) { p.catch(function () { estado(false); }); }
    }

    function proximo() {
        if (!aleatorio || LISTA.length < 2) { return idx + 1; }
        var n;
        do { n = Math.floor(Math.random() * LISTA.length); } while (n === idx);
        return n;
    }

    function marcarAzar() {
        elAzar.classList.toggle("activo", aleatorio);
        elAzar.setAttribute("aria-pressed", aleatorio ? "true" : "false");
    }

    function poner(n, seguir) {
        idx = (n + LISTA.length) % LISTA.length;
        cargado = false;
        audio.pause();
        mostrar();
        estado(false);
        queria = !!seguir;
        if (seguir) { reproducir(); }
    }

    audio.addEventListener("play", function () { queria = true; estado(true); elAviso.textContent = ""; fallos = 0; });
    audio.addEventListener("pause", function () { estado(false); });
    audio.addEventListener("loadedmetadata", function () {
        elTotal.textContent = formato(audio.duration);
        if (pendiente) { try { audio.currentTime = pendiente; } catch (e) {} pendiente = 0; }
    });
    audio.addEventListener("timeupdate", function () {
        if (arrastrando || !audio.duration) { return; }
        elProg.value = (audio.currentTime / audio.duration) * 1000;
        elActual.textContent = formato(audio.currentTime);
    });
    audio.addEventListener("ended", function () { poner(proximo(), true); });

    // Si el archivo no existe, salta al siguiente; si ninguno existe, avisa
    audio.addEventListener("error", function () {
        fallos++;
        estado(false);
        if (fallos >= LISTA.length) {
            elAviso.textContent = "Agrega tus canciones en la carpeta music/ 🎶";
            fallos = 0;
        } else {
            poner(idx + 1, true);
        }
    });

    $("mu-play").addEventListener("click", function () {
        if (audio.paused) { reproducir(); } else { queria = false; audio.pause(); }
    });
    $("mu-sig").addEventListener("click", function () { poner(proximo(), !audio.paused || raiz.classList.contains("sonando")); });
    elAzar.addEventListener("click", function () { aleatorio = !aleatorio; marcarAzar(); guardar(); });
    $("mu-ant").addEventListener("click", function () {
        // Si ya pasaron 4 segundos, vuelve al inicio de la misma canción
        if (cargado && audio.currentTime > 4) { audio.currentTime = 0; return; }
        poner(idx - 1, raiz.classList.contains("sonando"));
    });

    elProg.addEventListener("input", function () {
        arrastrando = true;
        if (audio.duration) { elActual.textContent = formato((elProg.value / 1000) * audio.duration); }
    });
    elProg.addEventListener("change", function () {
        if (audio.duration) { audio.currentTime = (elProg.value / 1000) * audio.duration; }
        arrastrando = false;
    });
    $("mu-vol").addEventListener("input", function (e) { audio.volume = e.target.value / 100; });

    $("mu-disco").addEventListener("click", function () { raiz.classList.toggle("abierto"); });
    $("mu-cerrar").addEventListener("click", function () { raiz.classList.remove("abierto"); });

    // Controles de la pantalla de bloqueo del celular
    if ("mediaSession" in navigator) {
        try {
            navigator.mediaSession.setActionHandler("play", reproducir);
            navigator.mediaSession.setActionHandler("pause", function () { audio.pause(); });
            navigator.mediaSession.setActionHandler("nexttrack", function () { poner(proximo(), true); });
            navigator.mediaSession.setActionHandler("previoustrack", function () { poner(idx - 1, true); });
        } catch (e) {}
    }

    mostrar();

    function guardar() {
        try {
            sessionStorage.setItem(CLAVE, JSON.stringify({
                i: idx,
                t: cargado ? audio.currentTime : 0,
                s: queria,
                a: aleatorio
            }));
        } catch (e) {}
    }
    setInterval(guardar, 1000);
    window.addEventListener("pagehide", guardar);

    // Al llegar a otra página, retoma donde iba (si el navegador deja sonar sola)
    try {
        var g = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
        if (g && typeof g.i === "number") {
            idx = ((g.i % LISTA.length) + LISTA.length) % LISTA.length;
            mostrar();
            restaurada = true;
            aleatorio = !!g.a;
            marcarAzar();
            if (g.s) {
                pendiente = g.t || 0;
                queria = true;
                reproducir();
            }
        }
    } catch (e) {}

    // Al terminar la broma y abrirse la página, intenta empezar la música
    if (AUTO && typeof window.abrirIntro === "function") {
        var original = window.abrirIntro;
        window.abrirIntro = function () {
            original.apply(this, arguments);
            setTimeout(function () { if (audio.paused) { reproducir(); } }, 700);
        };
    }
    if (AUTO && typeof window.abrirCarta === "function") {
        var abrirOriginal = window.abrirCarta;
        window.abrirCarta = function () {
            abrirOriginal.apply(this, arguments);
            if (audio.paused && !restaurada) { reproducir(); }
        };
    }
})();
