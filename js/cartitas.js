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
            m: "Amorr recuerda aquellos pequeños detalles, aquellas sonrisas y aquellos momentos, recuerda y sonrie porque apesar de las cosas malas thiago te va amar y te elegira siempree🥹💗"
        },
        {
            e: "🥺", t: "Cuando me extrañes",
            m: "Negraa yo tambienn te extrañoo un montonassooo amorshitoo.\nCierra los ojos un segundito: Y imagina que te abrazo que te beso en la frente y no te sueltoo 💞.\nPresiona el botón de abrazo y me llega el aviso al instante. 🤗"
        },
        {
            e: "🌙", t: "Cuando no puedas dormir",
            m: "Amorr pongase comoda, apaga las luces, cierra los ojos y luego piensa en algo bonitoo🥹.\nImagina que estoy a tu lado diciéndote que todo esta bien y que estare ahi contigoou negra.\nDuerme tranquila, mañana también estare dispuesto a estar contigoo. 🌙"
        },
        {
            e: "😤", t: "Cuando estés enojada conmigo",
            m: "Primeramente perdon: perdón si no fui Yo, por perder el control o cometer un error.\nSegundo: Te quieroo un monton aunque estes enojada conmigo.\nHablemolos con calma, quee lo nuestro vale mas que cualquier discusionn mi niña💕"
        },
        {
            e: "😂", t: "Cuando necesites reír",
            m: "(esperoo te riass negra) —Amor, acabo de leer una noticia súper preocupante en internet. —¿Qué pasó? —Dicen que hay una nueva ley que prohíbe tener cosas tan ricas escondidas en la casa sin compartirlas. —¿Y qué tenemos escondido nosotros?. —Pues no sé… tú dime a qué hora te quitas esa ropa para no meternos en problemas con la justicia."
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
