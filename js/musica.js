/* =========================================================
   Reproductor de música  ->  js/musica.js
   Script normal (sin módulos): no depende de Firebase.

   DOS TIPOS DE CANCIONES:
   1) Las tuyas (Thiago): archivos .mp3 en la carpeta  musica/
      y escritas en la lista LISTA de abajo.
   2) Las de ella: con el botón "➕ Agregar canciones" elige
      archivos de su celular. Se guardan en SU navegador
      (no hace falta subir nada a GitHub).
   ========================================================= */

(function () {
    var SCRIPT = document.currentScript;
    var RAIZ = "";
    try { if (SCRIPT && SCRIPT.src) { RAIZ = new URL("../", SCRIPT.src).href; } } catch (e) {}

    /* ---------- TUS CANCIONES ----------
       t = título, a = artista, d = dedicatoria (opcional),
       src = ruta del archivo (desde la carpeta principal del sitio).
       Escribe el nombre EXACTO del archivo, con mayúsculas y la extensión.
       Ejemplo:  src: "musica/mi-cancion.mp3"                              */
    var LISTA = [
        { t: "Nuestra canción", a: "Thiago", d: "Esta es para ti, mi amor 💗", src: "musica/cancion.mp3" }
    ];

    // true = intenta empezar sola al abrir la página (después de la broma).
    var AUTO = true;

    /* ---------- Guardado de las canciones de ella (IndexedDB) ---------- */
    var DB_NOMBRE = "musicaMahu", ALM = "canciones";
    var memoria = [];          // por si el navegador no deja guardar (modo privado)
    var memoriaId = 0;

    function abrirDB() {
        return new Promise(function (ok, mal) {
            if (!window.indexedDB) { mal(new Error("sin indexedDB")); return; }
            var r = indexedDB.open(DB_NOMBRE, 1);
            r.onupgradeneeded = function () { r.result.createObjectStore(ALM, { keyPath: "id", autoIncrement: true }); };
            r.onsuccess = function () { ok(r.result); };
            r.onerror = function () { mal(r.error); };
        });
    }
    function dbOperar(modo, fn) {
        return abrirDB().then(function (db) {
            return new Promise(function (ok, mal) {
                var q = fn(db.transaction(ALM, modo).objectStore(ALM));
                q.onsuccess = function () { ok(q.result); };
                q.onerror = function () { mal(q.error); };
            });
        });
    }
    function dbTodas() { return dbOperar("readonly", function (s) { return s.getAll(); }); }
    function dbAgregar(reg) { return dbOperar("readwrite", function (s) { return s.add(reg); }); }
    function dbBorrar(id) { return dbOperar("readwrite", function (s) { return s["delete"](id); }); }

    /* ---------- Lista de pistas (tuyas + de ella) ---------- */
    var fijas = LISTA.map(function (c, i) {
        return { key: "b" + i, t: c.t, a: c.a || "", d: c.d || "", src: c.src };
    });
    var pistas = fijas.slice();

    function limpiarNombre(n) {
        return n.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim() || "Canción";
    }

    function aPista(reg, esMemoria) {
        return {
            key: (esMemoria ? "m" : "o") + reg.id,
            id: reg.id,
            propia: true,
            memoria: !!esMemoria,
            t: limpiarNombre(reg.nombre),
            a: "Elegida por ti 💗",
            d: "",
            blob: reg.blob
        };
    }

    function recargar() {
        var actual = pistas[idx] ? pistas[idx].key : null;
        function armar(regs) {
            var propias = regs.map(function (r) { return aPista(r, false); })
                .concat(memoria.map(function (r) { return aPista(r, true); }));
            // conserva las marcas de "roto" y las direcciones ya creadas
            var previas = {};
            pistas.forEach(function (p) { previas[p.key] = p; });
            pistas = fijas.concat(propias).map(function (p) {
                var v = previas[p.key];
                if (v) { p.roto = v.roto; p.url = v.url; }
                return p;
            });
            if (actual) {
                for (var i = 0; i < pistas.length; i++) { if (pistas[i].key === actual) { idx = i; break; } }
            }
            if (idx >= pistas.length) { idx = 0; }
        }
        return dbTodas().then(armar, function () { armar([]); });
    }

    /* ---------- Panel ---------- */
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
                '<button type="button" class="mu-btn mu-mini" id="mu-ver" aria-label="Ver lista de canciones">📃</button>' +
            '</div>' +
            '<div class="mu-vol">🔈<input type="range" id="mu-vol" min="0" max="100" value="70" aria-label="Volumen">🔊</div>' +
            '<div class="mu-lista" id="mu-lista">' +
                '<ul id="mu-ul"></ul>' +
                '<label class="mu-agregar">➕ Agregar canciones' +
                    '<input type="file" id="mu-archivo" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac" multiple>' +
                '</label>' +
            '</div>' +
            '<p class="mu-aviso" id="mu-aviso" aria-live="polite"></p>' +
        '</div>' +
        '<button type="button" class="musica-disco" id="mu-disco" aria-label="Abrir reproductor de música">' +
            '<span class="mu-vinilo"></span><span class="mu-nota">🎵</span>' +
        '</button>';
    document.body.appendChild(raiz);

    function $(id) { return document.getElementById(id); }
    var elTitulo = $("mu-titulo"), elArtista = $("mu-artista"), elProg = $("mu-prog");
    var elDedic = $("mu-dedic"), elAzar = $("mu-azar"), elUl = $("mu-ul"), elArchivo = $("mu-archivo");
    var elActual = $("mu-actual"), elTotal = $("mu-total"), elPlay = $("mu-play"), elAviso = $("mu-aviso");

    var audio = new Audio();
    audio.preload = "none";

    var idx = 0;
    var aleatorio = false;
    var cargado = false;     // el archivo solo se pide cuando se quiere escuchar
    var intentos = 0;        // errores seguidos (evita bucles)
    var arrastrando = false;
    var queria = false;      // la persona la dejó sonando
    var pendiente = 0;       // segundo al que volver cuando cargue
    var restaurada = false;
    var CLAVE = "musicaEstado";

    try { var v = parseInt(localStorage.getItem("musicaVol"), 10); if (v >= 0 && v <= 100) { $("mu-vol").value = v; } } catch (e) {}
    audio.volume = $("mu-vol").value / 100;

    function formato(s) {
        if (!isFinite(s)) { return "0:00"; }
        var m = Math.floor(s / 60), r = Math.floor(s % 60);
        return m + ":" + (r < 10 ? "0" : "") + r;
    }

    function aviso(t) { elAviso.textContent = t || ""; }

    function hayBuena() { return pistas.some(function (p) { return !p.roto; }); }

    function siguienteBuena() {
        var n = pistas.length;
        for (var i = 1; i <= n; i++) {
            var j = (idx + i) % n;
            if (!pistas[j].roto) { return j; }
        }
        return idx;
    }

    function proximo() {
        var buenas = [];
        pistas.forEach(function (p, i) { if (!p.roto && i !== idx) { buenas.push(i); } });
        if (!buenas.length) { return idx; }
        if (aleatorio) { return buenas[Math.floor(Math.random() * buenas.length)]; }
        return siguienteBuena();
    }

    function pintarLista() {
        elUl.innerHTML = "";
        if (!pistas.length) {
            var vacio = document.createElement("li");
            vacio.className = "mu-vacio";
            vacio.textContent = "Aún no hay canciones. ¡Agrega las que quieras! 🎶";
            elUl.appendChild(vacio);
            return;
        }
        pistas.forEach(function (p, i) {
            var li = document.createElement("li");
            var b = document.createElement("button");
            b.type = "button";
            b.className = "mu-item" + (i === idx ? " actual" : "") + (p.roto ? " roto" : "");
            b.textContent = (i === idx ? "▶ " : "🎵 ") + p.t + (p.roto ? " ⚠️" : "");
            b.addEventListener("click", function () { p.roto = false; poner(i, true); });
            li.appendChild(b);
            if (p.propia) {
                var d = document.createElement("button");
                d.type = "button";
                d.className = "mu-del";
                d.setAttribute("aria-label", "Quitar " + p.t);
                d.textContent = "🗑";
                d.addEventListener("click", function () { quitar(p); });
                li.appendChild(d);
            }
            elUl.appendChild(li);
        });
    }

    function mostrar() {
        var c = pistas[idx];
        if (c) {
            elTitulo.textContent = c.t;
            elArtista.textContent = c.a;
            elDedic.textContent = c.d || "";
        } else {
            elTitulo.textContent = "Sin canciones";
            elArtista.textContent = "";
            elDedic.textContent = "";
        }
        elProg.value = 0;
        elActual.textContent = "0:00";
        elTotal.textContent = "0:00";
        pintarLista();

        if (c && "mediaSession" in navigator && window.MediaMetadata) {
            navigator.mediaSession.metadata = new MediaMetadata({ title: c.t, artist: c.a });
        }
    }

    function estado(suena) {
        raiz.classList.toggle("sonando", suena);
        elPlay.textContent = suena ? "⏸" : "▶";
        elPlay.setAttribute("aria-label", suena ? "Pausar" : "Reproducir");
    }

    function urlDe(p) {
        if (p.blob) {
            if (!p.url) { p.url = URL.createObjectURL(p.blob); }
            return p.url;
        }
        return RAIZ + p.src;
    }

    function reproducir() {
        var p = pistas[idx];
        if (!p) { aviso("Agrega tu primera canción con ➕"); raiz.classList.add("abierto", "lista"); return; }
        if (!cargado) {
            audio.src = urlDe(p);
            cargado = true;
        }
        var pr = audio.play();
        if (pr && pr.catch) { pr.catch(function () { estado(false); }); }
    }

    function poner(n, seguir) {
        if (!pistas.length) { mostrar(); estado(false); return; }
        idx = ((n % pistas.length) + pistas.length) % pistas.length;
        cargado = false;
        audio.pause();
        mostrar();
        estado(false);
        queria = !!seguir;
        if (seguir) { reproducir(); }
    }

    /* ---------- Eventos del audio ---------- */
    // "playing" (no "play"): solo cuenta cuando de verdad está sonando
    audio.addEventListener("playing", function () { queria = true; intentos = 0; estado(true); aviso(""); });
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

    // Si un archivo falla: lo marca, intenta UNA vez con las demás y se detiene (sin bucles)
    audio.addEventListener("error", function () {
        var p = pistas[idx];
        if (!p || !cargado) { return; }
        p.roto = true;
        estado(false);
        intentos++;
        if (intentos >= pistas.length || !hayBuena()) {
            aviso("No pude reproducir «" + p.t + "». Revisa que el archivo esté en la carpeta musica/ y que el nombre sea igual 🎶");
            queria = false;
            intentos = 0;
            pintarLista();
            return;
        }
        aviso("No encontré «" + p.t + "», paso a la siguiente");
        poner(siguienteBuena(), true);
    });

    /* ---------- Botones ---------- */
    $("mu-play").addEventListener("click", function () {
        if (audio.paused) {
            if (pistas[idx]) { pistas[idx].roto = false; }
            intentos = 0;
            reproducir();
        } else {
            queria = false;
            audio.pause();
        }
    });
    $("mu-sig").addEventListener("click", function () {
        poner(proximo(), !audio.paused || raiz.classList.contains("sonando"));
    });
    $("mu-ant").addEventListener("click", function () {
        if (cargado && audio.currentTime > 4) { audio.currentTime = 0; return; }
        poner(idx - 1, raiz.classList.contains("sonando"));
    });

    function marcarAzar() {
        elAzar.classList.toggle("activo", aleatorio);
        elAzar.setAttribute("aria-pressed", aleatorio ? "true" : "false");
    }
    elAzar.addEventListener("click", function () { aleatorio = !aleatorio; marcarAzar(); guardar(); });

    $("mu-ver").addEventListener("click", function () { raiz.classList.toggle("lista"); });

    elProg.addEventListener("input", function () {
        arrastrando = true;
        if (audio.duration) { elActual.textContent = formato((elProg.value / 1000) * audio.duration); }
    });
    elProg.addEventListener("change", function () {
        if (audio.duration) { audio.currentTime = (elProg.value / 1000) * audio.duration; }
        arrastrando = false;
    });
    $("mu-vol").addEventListener("input", function (e) {
        audio.volume = e.target.value / 100;
        try { localStorage.setItem("musicaVol", e.target.value); } catch (er) {}
    });

    $("mu-disco").addEventListener("click", function () { raiz.classList.toggle("abierto"); });
    $("mu-cerrar").addEventListener("click", function () { raiz.classList.remove("abierto"); });

    /* ---------- Agregar y quitar canciones de ella ---------- */
    elArchivo.addEventListener("change", function () {
        var archivos = Array.prototype.slice.call(elArchivo.files || []).filter(function (f) {
            return (f.type && f.type.indexOf("audio") === 0) || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name);
        });
        elArchivo.value = "";
        if (!archivos.length) { aviso("Elige archivos de audio (mp3, m4a...) 🎶"); return; }

        var cadena = Promise.resolve();
        var enMemoria = false;
        var agregadas = 0;
        var primeraKey = null;

        archivos.forEach(function (f) {
            cadena = cadena.then(function () {
                var blob = f.slice(0, f.size, f.type || "audio/mpeg");
                var reg = { nombre: f.name, blob: blob, fecha: Date.now() };
                return dbAgregar(reg).then(function (id) {
                    agregadas++;
                    if (!primeraKey) { primeraKey = "o" + id; }
                }, function () {
                    // El navegador no deja guardar: suena mientras la página esté abierta
                    memoriaId++;
                    reg.id = memoriaId;
                    memoria.push(reg);
                    enMemoria = true;
                    agregadas++;
                    if (!primeraKey) { primeraKey = "m" + memoriaId; }
                });
            });
        });

        cadena.then(recargar).then(function () {
            mostrar();
            raiz.classList.add("lista");
            aviso(
                (agregadas === 1 ? "Agregaste 1 canción 🎶" : "Agregaste " + agregadas + " canciones 🎶") +
                (enMemoria ? " (este navegador no las guarda: solo suenan ahora)" : "")
            );
            if (audio.paused && primeraKey) {
                for (var i = 0; i < pistas.length; i++) {
                    if (pistas[i].key === primeraKey) { poner(i, true); break; }
                }
            }
        });
    });

    function quitar(p) {
        if (!window.confirm("¿Quitar «" + p.t + "» de tu lista?")) { return; }
        var eraActual = pistas[idx] === p;
        var hecho = p.memoria
            ? Promise.resolve().then(function () { memoria = memoria.filter(function (m) { return m.id !== p.id; }); })
            : dbBorrar(p.id);
        hecho.then(function () {
            if (p.url) { try { URL.revokeObjectURL(p.url); } catch (e) {} }
            if (eraActual) { audio.pause(); cargado = false; queria = false; estado(false); }
            return recargar();
        }).then(function () {
            if (eraActual) { idx = 0; }
            mostrar();
            aviso("Canción quitada");
        });
    }

    /* ---------- Controles de la pantalla de bloqueo ---------- */
    if ("mediaSession" in navigator) {
        try {
            navigator.mediaSession.setActionHandler("play", reproducir);
            navigator.mediaSession.setActionHandler("pause", function () { queria = false; audio.pause(); });
            navigator.mediaSession.setActionHandler("nexttrack", function () { poner(proximo(), true); });
            navigator.mediaSession.setActionHandler("previoustrack", function () { poner(idx - 1, true); });
        } catch (e) {}
    }

    /* ---------- La música sigue al cambiar de página ---------- */
    function guardar() {
        try {
            sessionStorage.setItem(CLAVE, JSON.stringify({
                k: pistas[idx] ? pistas[idx].key : "",
                t: cargado ? audio.currentTime : 0,
                s: queria,
                a: aleatorio
            }));
        } catch (e) {}
    }
    setInterval(guardar, 1000);
    window.addEventListener("pagehide", guardar);

    function restaurar() {
        try {
            var g = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
            if (g && g.k) {
                for (var i = 0; i < pistas.length; i++) {
                    if (pistas[i].key === g.k) {
                        idx = i;
                        restaurada = true;
                        aleatorio = !!g.a;
                        marcarAzar();
                        mostrar();
                        if (g.s) { pendiente = g.t || 0; queria = true; reproducir(); }
                        return;
                    }
                }
            }
        } catch (e) {}
        mostrar();
    }

    mostrar();
    recargar().then(restaurar, restaurar);

    /* ---------- Empieza sola al abrir la portada o la carta ---------- */
    if (AUTO && typeof window.abrirIntro === "function") {
        var original = window.abrirIntro;
        window.abrirIntro = function () {
            original.apply(this, arguments);
            setTimeout(function () { if (audio.paused && pistas.length && hayBuena()) { reproducir(); } }, 700);
        };
    }
    if (AUTO && typeof window.abrirCarta === "function") {
        var abrirOriginal = window.abrirCarta;
        window.abrirCarta = function () {
            abrirOriginal.apply(this, arguments);
            if (audio.paused && !restaurada && pistas.length && hayBuena()) { reproducir(); }
        };
    }
})();
