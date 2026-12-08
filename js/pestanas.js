/* =========================================================
   Pestañas de la página principal  ->  js/pestanas.js
   Script normal (sin módulos): no depende de Firebase.
   ========================================================= */

(function () {
    var barra = document.getElementById("pestanas");
    if (!barra) { return; }

    var botones = barra.querySelectorAll(".pestana");
    var grupos = document.querySelectorAll(".grupo");

    function ir(id, desplazar) {
        Array.prototype.forEach.call(grupos, function (g) {
            var activo = g.id === id;
            g.classList.toggle("activo", activo);
            // Las secciones que estaban escondidas aparecen de una vez
            if (activo) {
                Array.prototype.forEach.call(g.querySelectorAll(".revelar"), function (r) {
                    r.classList.add("visible");
                });
            }
        });

        Array.prototype.forEach.call(botones, function (b) {
            var on = b.getAttribute("data-grupo") === id;
            b.classList.toggle("activa", on);
            b.setAttribute("aria-selected", on ? "true" : "false");
        });

        try { sessionStorage.setItem("pestana", id); } catch (e) {}

        // Si ya bajó por la página, vuelve a la barra para empezar arriba del bloque
        if (desplazar) {
            var y = barra.getBoundingClientRect().top + window.pageYOffset;
            if (window.pageYOffset > y) { window.scrollTo({ top: y, behavior: "smooth" }); }
        }
    }

    Array.prototype.forEach.call(botones, function (b) {
        b.addEventListener("click", function () { ir(b.getAttribute("data-grupo"), true); });
    });

    // Avisa al CSS que las pestañas funcionan: recién ahí esconde los otros bloques
    document.documentElement.classList.add("con-pestanas");

    // Recuerda la pestaña mientras no cierre la página
    var guardada = "";
    try { guardada = sessionStorage.getItem("pestana") || ""; } catch (e) {}
    ir(document.getElementById(guardada) ? guardada : "g-nosotros", false);
})();
