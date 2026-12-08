/* =========================================================
   Ruleta de citas  ->  js/ruleta.js
   Script normal (sin módulos): no depende de Firebase.
   Para cambiar los planes, edita la lista PLANES (deben ser 8).
   ========================================================= */

(function () {
    var PLANES = [
        { e: "🍿", t: "Noche de película con snacks (juntos o en videollamada)" },
        { e: "🍕", t: "Pedir lo que más nos guste y comer viendo series" },
        { e: "🎮", t: "Maratón de juegos, el que pierde paga un abrazo" },
        { e: "🌅", t: "Ver el atardecer, aunque sea cada quien desde su lado" },
        { e: "🍦", t: "Salir por un helado y caminar sin prisa" },
        { e: "📸", t: "Sesión de fotos tontas para el cuaderno" },
        { e: "💃", t: "Poner nuestra canción y bailar como locos" },
        { e: "🍳", t: "Cocinar algo juntos (o competir quién lo hace mejor)" }
    ];

    var rueda = document.getElementById("rueda");
    var btn = document.getElementById("ruleta-btn");
    var resultado = document.getElementById("ruleta-resultado");
    if (!rueda || !btn || !resultado) { return; }

    var N = PLANES.length;
    var SEG = 360 / N;
    var angulo = 0;
    var girando = false;

    // Ponemos los emojis en el centro de cada gajo
    PLANES.forEach(function (p, i) {
        var s = document.createElement("span");
        var cont = document.createElement("i");
        cont.textContent = p.e;
        s.appendChild(cont);
        var centro = i * SEG + SEG / 2;
        s.style.transform = "rotate(" + centro + "deg) translateY(-" + 0.33 + "em) translateY(-105px)";
        s.dataset.centro = centro;
        rueda.appendChild(s);
    });

    // El radio depende del tamaño de la rueda: se recalcula al medirla
    function acomodar() {
        var radio = rueda.clientWidth * 0.34;
        Array.prototype.forEach.call(rueda.children, function (s) {
            if (!s.dataset || s.dataset.centro === undefined) { return; }
            s.style.transform = "rotate(" + s.dataset.centro + "deg) translateY(-" + radio + "px)";
        });
    }
    acomodar();
    window.addEventListener("resize", acomodar);

    var ultimo = -1;

    function girar() {
        if (girando) { return; }
        girando = true;
        btn.disabled = true;
        resultado.classList.remove("nuevo");
        resultado.textContent = "…";

        // Elige un gajo distinto al anterior
        var idx;
        do { idx = Math.floor(Math.random() * N); } while (idx === ultimo && N > 1);
        ultimo = idx;

        var centro = idx * SEG + SEG / 2;
        var salto = (Math.random() - 0.5) * (SEG * 0.6);   // para que no caiga siempre al centro
        var vueltas = 360 * (4 + Math.floor(Math.random() * 2));
        var base = Math.ceil(angulo / 360) * 360;
        angulo = base + vueltas + (360 - centro) + salto;

        rueda.style.transform = "rotate(" + angulo + "deg)";

        var reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(function () {
            var plan = PLANES[idx];
            resultado.textContent = plan.e + " " + plan.t;
            void resultado.offsetWidth;
            resultado.classList.add("nuevo");
            girando = false;
            btn.disabled = false;
            btn.textContent = "Girar otra vez 🎡";
            if (window.lluviaCorazones) { window.lluviaCorazones(); }
        }, reducido ? 50 : 4700);
    }

    btn.addEventListener("click", girar);
})();
