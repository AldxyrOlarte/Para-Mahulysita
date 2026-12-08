/* =========================================================
   Broma de entrada  ->  js/broma.js
   Script normal (sin módulos): no depende de Firebase.
   Se ve una vez por sesión (igual que la pantalla de bienvenida).
   Para verla otra vez: agrega ?intro a la dirección.
   ========================================================= */

(function () {
    var intro = document.getElementById("intro");
    var btn = document.getElementById("intro-btn");
    if (!intro || !btn) { return; }

    var emoji = document.getElementById("intro-emoji");
    var panel = document.getElementById("broma");
    var titulo = document.getElementById("broma-titulo");
    var linea = document.getElementById("broma-linea");
    var relleno = document.getElementById("broma-relleno");
    var pct = document.getElementById("broma-pct");
    var zona = intro.querySelector(".intro-zona");

    /* ---------- Parte 1: el botón se escapa ---------- */
    var TEXTOS = [
        "Descúbrelo ✨",
        "¡Uy, casi! 😏",
        "Más rápido, amor 🏃‍♀️",
        "Estoy fuera de tu alcance 😎",
        "Ya, ya… te dejo 🥺"
    ];
    var MAX = TEXTOS.length - 1;   // veces que se escapa
    var intentos = 0;
    var listo = false;             // true cuando ya se deja tocar
    var iniciada = false;

    function mover() {
        var r = btn.getBoundingClientRect();

        // La primera vez, fija el botón donde está para que no pegue un salto
        if (!btn.classList.contains("huye")) {
            btn.style.left = r.left + "px";
            btn.style.top = r.top + "px";
            btn.classList.add("huye");
            void btn.offsetWidth;
        }

        var m = 16;
        var maxX = Math.max(m, window.innerWidth - r.width - m);
        var maxY = Math.max(m, window.innerHeight - r.height - m);
        var x, y, i = 0;

        // Busca un lugar lejos de donde estaba
        do {
            x = m + Math.random() * (maxX - m);
            y = m + Math.random() * (maxY - m);
            i++;
        } while (i < 15 && Math.hypot(x - r.left, y - r.top) < 140);

        btn.style.left = x + "px";
        btn.style.top = y + "px";
    }

    function volverAlCentro() {
        var z = zona.getBoundingClientRect();
        var r = btn.getBoundingClientRect();
        btn.style.left = (z.left + (z.width - r.width) / 2) + "px";
        btn.style.top = (z.top + (z.height - r.height) / 2) + "px";

        setTimeout(function () {
            // Lo devuelve a su lugar normal (misma posición, sin saltos)
            btn.classList.remove("huye");
            btn.style.left = "";
            btn.style.top = "";
            listo = true;
        }, 520);
    }

    function esquivar(e) {
        if (listo || iniciada) { return; }
        if (intentos >= MAX) { e.preventDefault(); return; }

        e.preventDefault();
        intentos++;
        btn.textContent = TEXTOS[intentos];
        mover();

        if (intentos === MAX) {
            setTimeout(volverAlCentro, 900);
        }
    }

    // Mouse: se escapa apenas se le acerca. Celular: se escapa al tocarlo.
    btn.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "mouse") { esquivar(e); }
    });
    btn.addEventListener("pointerdown", esquivar);

    btn.addEventListener("click", function (e) {
        if (!listo || iniciada) { e.preventDefault(); return; }
        iniciada = true;
        empezarBroma();
    });

    /* ---------- Parte 2: la falsa alerta ---------- */
    function paso(p, t, titulo_) {
        relleno.style.width = p + "%";
        pct.textContent = p + "%";
        linea.textContent = t;
        if (titulo_) { titulo.textContent = titulo_; }
    }

    function empezarBroma() {
        intro.classList.add("broma-on");
        emoji.textContent = "🚨";

        var pasos = [
            { p: 3,  t: "Verificando que seas Mahulysita…", d: 1100, tit: "Alerta de amor" },
            { p: 38, t: "Identidad confirmada: la más bonita del mundo 💅", d: 1500 },
            { p: 74, t: "Detectando exceso de cariño…", d: 1500 },
            { p: 99, t: "Cargando todo el amor de Thiago…", d: 1900 }
        ];
        var i = 0;

        function siguiente() {
            if (i < pasos.length) {
                var s = pasos[i++];
                paso(s.p, s.t, s.tit);
                setTimeout(siguiente, s.d);
            } else {
                error();
            }
        }
        siguiente();
    }

    function error() {
        panel.classList.add("error");
        emoji.textContent = "😳";
        paso(99, "⚠️ Error: hay demasiado amor para una sola página", "¡Ay no!");

        setTimeout(function () {
            panel.classList.remove("error");
            panel.classList.add("final");
            emoji.textContent = "😜";
            paso(100, "¡Era broma! Pasa, mi vida 💗", "Te lo creíste");

            setTimeout(function () {
                emoji.textContent = "💗";
                window.abrirIntro();
            }, 1500);
        }, 1900);
    }
})();
