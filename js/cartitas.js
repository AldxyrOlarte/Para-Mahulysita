/* =========================================================
   Cartitas "Ábrelo cuando..."  ->  js/cartitas.js
   Script normal (sin módulos): no depende de Firebase.

   PARA CAMBIAR LOS MENSAJES: edita la lista CARTITAS de abajo.
   (e = emoji, t = título del sobre, m = el mensaje; \n = salto de línea)
   Puedes agregar o quitar sobres libremente.
   ========================================================= */

(function () {
    var CARTITAS = [
        {
            e: "😢", t: "Cuando estés triste",
            m: "Ven aquí, mi vida.\nSi hoy el día pesa, acuérdate de que no lo cargas sola.\nRespira, tómate un ratito y piensa en cuánto te quiero.\nTodo pasa, y yo me quedo contigo. 💗"
        },
        {
            e: "🥺", t: "Cuando me extrañes",
            m: "Yo también te extraño, más de lo que te imaginas.\nCierra los ojos un segundito: ya te mandé un abrazo gigante.\nPresiona el botón de abrazo y me llega el aviso al instante. 🤗"
        },
        {
            e: "🌙", t: "Cuando no puedas dormir",
            m: "Ponte cómoda, apaga las luces y piensa en algo bonito.\nImagina que estoy a tu lado diciéndote que todo está bien.\nDuerme tranquila, mañana también estoy contigo. 🌙"
        },
        {
            e: "😤", t: "Cuando estés enojada conmigo",
            m: "Primero: perdón si fui yo.\nSegundo: te quiero aunque estemos enojados.\nHablemos con calma, que lo nuestro vale más que cualquier discusión. 💕"
        },
        {
            e: "😂", t: "Cuando necesites reír",
            m: "Recuerda esa vez que nos reímos sin parar.\nSi no te acuerdas de cuál, tranquila: ya habrá otra.\nY si no, aquí estoy para hacerte reír con mis cosas raras. 🤪"
        }
    ];

    var grid = document.getElementById("cartitas-grid");
    var lectura = document.getElementById("cartita-lectura");
    var elTitulo = document.getElementById("cartita-titulo");
    var elTexto = document.getElementById("cartita-texto");
    var cerrar = document.getElementById("cartita-cerrar");
    if (!grid || !lectura) { return; }

    var CLAVE = "cartitasLeidas";
    var leidas = {};
    try { leidas = JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (e) { leidas = {}; }

    var abiertaIdx = -1;
    var botones = [];

    function guardar() {
        try { localStorage.setItem(CLAVE, JSON.stringify(leidas)); } catch (e) {}
    }

    function pintar(i) {
        var b = botones[i];
        var leida = !!leidas[i];
        b.classList.toggle("activa", abiertaIdx === i);
        b.setAttribute("aria-expanded", abiertaIdx === i ? "true" : "false");
        b.querySelector(".c-emoji").textContent = leida ? "💌" : "✉️";
        b.querySelector(".c-estado").textContent = leida ? "ya la leíste 💗" : "sin abrir";
    }

    function cerrarCarta() {
        var previo = abiertaIdx;
        abiertaIdx = -1;
        lectura.classList.remove("abierta");
        if (previo >= 0) { pintar(previo); }
    }

    function abrirCarta(i) {
        if (abiertaIdx === i) { cerrarCarta(); return; }

        var previo = abiertaIdx;
        abiertaIdx = i;
        leidas[i] = true;
        guardar();

        elTitulo.textContent = CARTITAS[i].e + " " + CARTITAS[i].t;
        elTexto.textContent = CARTITAS[i].m;
        lectura.classList.add("abierta");

        if (previo >= 0) { pintar(previo); }
        pintar(i);

        if (window.lluviaCorazones) { window.lluviaCorazones(); }

        // Lleva la carta a la vista (por si el celular la deja abajo)
        setTimeout(function () {
            var r = lectura.getBoundingClientRect();
            if (r.bottom > window.innerHeight || r.top < 0) {
                lectura.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        }, 250);
    }

    CARTITAS.forEach(function (c, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "cartita";
        b.innerHTML = '<span class="c-emoji"></span><span class="c-txt"></span><span class="c-estado"></span>';
        b.querySelector(".c-txt").textContent = c.t;
        b.addEventListener("click", function () { abrirCarta(i); });
        grid.appendChild(b);
        botones.push(b);
        pintar(i);
    });

    cerrar.addEventListener("click", cerrarCarta);
})();
