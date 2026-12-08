import * as cfg from "./firebase-config.js";
import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    getFirestore, collection, addDoc, deleteDoc, doc, onSnapshot, query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* =========================================================
   CONFIGURACIÓN: correos de Google que pueden añadir fotos
   ========================================================= */
const ESCRITORES = [
    "tu-correo@gmail.com",
    "correo-de-ella@gmail.com"
].map(c => c.toLowerCase());

/* ---------- Firebase (reutiliza lo de firebase-config.js) ---------- */

const app = cfg.app ?? (getApps().length ? getApp() : initializeApp(cfg.firebaseConfig ?? cfg.default));
const auth = cfg.auth ?? getAuth(app);
const db = cfg.db ?? getFirestore(app);

/* ---------- Elementos ---------- */

const galeria = document.querySelector(".galeria");
const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const btnEntrar = document.getElementById("btn-entrar");
const btnSubir = document.getElementById("btn-subir");
const btnSalir = document.getElementById("btn-salir");
const estado = document.getElementById("estado");
const selector = document.getElementById("selector");
const dialogo = document.getElementById("dialogo-subir");
const formSubir = document.getElementById("form-subir");
const previas = document.getElementById("previas");
const leyendaNueva = document.getElementById("leyenda-nueva");
const progreso = document.getElementById("progreso");
const btnPublicar = document.getElementById("publicar");
const btnCancelar = document.getElementById("cancelar-subida");
const total = document.querySelector(".total");

const botones = () => Array.from(galeria.querySelectorAll(".foto"));
const fotos = () => botones().map(b => b.querySelector("img"));

function actualizarTotal() {
    if (total) total.textContent = `${botones().length} momentos guardados`;
}
actualizarTotal();

/* =========================================================
   VISOR
   ========================================================= */

const lightbox = document.createElement("div");
lightbox.className = "lightbox";
lightbox.setAttribute("role", "dialog");
lightbox.setAttribute("aria-modal", "true");
lightbox.setAttribute("aria-label", "Visor de fotos");

lightbox.innerHTML = `
    <div class="lightbox__fondo" aria-hidden="true"></div>
    <button class="nav cerrar" type="button" aria-label="Cerrar">&times;</button>
    <button class="nav anterior" type="button" aria-label="Foto anterior">&#10094;</button>
    <figure>
        <img src="" alt="">
        <figcaption>
            <p class="leyenda"></p>
            <p class="autor"></p>
            <p class="contador" aria-live="polite"></p>
            <p class="pista">Doble clic en la foto para soltar corazones 💕</p>
            <button class="eliminar" type="button" hidden>🗑 Eliminar esta foto</button>
        </figcaption>
    </figure>
    <button class="nav siguiente" type="button" aria-label="Foto siguiente">&#10095;</button>
    <div class="miniaturas" aria-label="Miniaturas"></div>
`;
document.body.appendChild(lightbox);

const fondo = lightbox.querySelector(".lightbox__fondo");
const imagen = lightbox.querySelector("figure img");
const leyenda = lightbox.querySelector(".leyenda");
const autorEl = lightbox.querySelector(".autor");
const contador = lightbox.querySelector(".contador");
const cerrar = lightbox.querySelector(".cerrar");
const anterior = lightbox.querySelector(".anterior");
const siguiente = lightbox.querySelector(".siguiente");
const eliminar = lightbox.querySelector(".eliminar");
const tira = lightbox.querySelector(".miniaturas");

let indice = 0;
let botonPrevio = null;
let cambio = 0;
let miniaturas = [];

function construirMiniaturas() {
    tira.innerHTML = "";
    miniaturas = fotos().map((foto, i) => {
        const m = document.createElement("button");
        m.type = "button";
        m.className = "miniatura";
        m.setAttribute("aria-label", `Ir a la foto ${i + 1}`);
        const img = document.createElement("img");
        img.src = foto.src;
        img.alt = "";
        img.loading = "lazy";
        m.appendChild(img);
        m.addEventListener("click", () => irA(i));
        tira.appendChild(m);
        return m;
    });
}

function actualizar(animar = true, direccion = "sig") {
    const lista = botones();
    if (!lista.length) { cerrarLightbox(); return; }
    indice = Math.min(indice, lista.length - 1);

    const boton = lista[indice];
    const foto = boton.querySelector("img");
    const clase = direccion === "sig" ? "cambiando-sig" : "cambiando-ant";
    const miCambio = ++cambio;

    const poner = () => {
        if (miCambio !== cambio) return;
        const src = foto.currentSrc || foto.src;
        imagen.src = src;
        imagen.alt = foto.alt;
        fondo.style.backgroundImage = `url("${src}")`;
        leyenda.textContent = boton.dataset.leyenda || "";
        autorEl.textContent = boton.dataset.autor ? `Añadida por ${boton.dataset.autor}` : "";
        contador.textContent = `${indice + 1} / ${lista.length}`;
        eliminar.hidden = !(boton.dataset.id && esEscritor);
        imagen.classList.remove("cambiando-sig", "cambiando-ant");
    };

    miniaturas.forEach((m, i) => {
        const activa = i === indice;
        m.classList.toggle("activa", activa);
        m.setAttribute("aria-current", activa ? "true" : "false");
    });
    if (miniaturas[indice]) {
        miniaturas[indice].scrollIntoView({ inline: "center", block: "nearest", behavior: movimientoReducido ? "auto" : "smooth" });
    }

    if (animar && !movimientoReducido) {
        imagen.classList.add(clase);
        setTimeout(poner, 150);
    } else {
        poner();
    }

    [(indice + 1) % lista.length, (indice - 1 + lista.length) % lista.length]
        .forEach(i => { new Image().src = lista[i].querySelector("img").src; });
}

function abrir(i) {
    botonPrevio = document.activeElement;
    indice = i;
    construirMiniaturas();
    actualizar(false);

    const barra = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = barra ? `${barra}px` : "";
    document.body.style.overflow = "hidden";

    lightbox.classList.add("active");
    cerrar.focus();
}

function cerrarLightbox() {
    lightbox.classList.remove("active");
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    if (botonPrevio && document.contains(botonPrevio)) botonPrevio.focus();
}

function irA(i) {
    if (i === indice) return;
    const direccion = i > indice ? "sig" : "ant";
    indice = i;
    actualizar(true, direccion);
}

function siguienteFoto() {
    indice = (indice + 1) % botones().length;
    actualizar(true, "sig");
}

function anteriorFoto() {
    indice = (indice - 1 + botones().length) % botones().length;
    actualizar(true, "ant");
}

galeria.addEventListener("click", (e) => {
    const b = e.target.closest(".foto");
    if (b) abrir(botones().indexOf(b));
});

cerrar.addEventListener("click", cerrarLightbox);
siguiente.addEventListener("click", siguienteFoto);
anterior.addEventListener("click", anteriorFoto);

lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox || e.target === fondo || e.target.tagName === "FIGURE") cerrarLightbox();
});

document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("active")) return;

    if (e.key === "ArrowRight") siguienteFoto();
    else if (e.key === "ArrowLeft") anteriorFoto();
    else if (e.key === "Escape") cerrarLightbox();
    else if (e.key === "Home") irA(0);
    else if (e.key === "End") irA(botones().length - 1);
    else if (e.key === "Tab") {
        const focos = Array.from(lightbox.querySelectorAll("button")).filter(b => !b.hidden);
        const primero = focos[0];
        const ultimo = focos[focos.length - 1];
        if (e.shiftKey && document.activeElement === primero) {
            e.preventDefault();
            ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
            e.preventDefault();
            primero.focus();
        }
    }
});

let inicioX = 0;
let inicioY = 0;

lightbox.addEventListener("touchstart", (e) => {
    inicioX = e.changedTouches[0].clientX;
    inicioY = e.changedTouches[0].clientY;
}, { passive: true });

lightbox.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - inicioX;
    const dy = e.changedTouches[0].clientY - inicioY;

    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) siguienteFoto();
        else anteriorFoto();
    } else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) {
        cerrarLightbox();
    }
}, { passive: true });

imagen.addEventListener("dblclick", (e) => {
    if (movimientoReducido) return;
    const emojis = ["💖", "💕", "💗", "❤️", "💘"];
    for (let i = 0; i < 8; i++) {
        const c = document.createElement("span");
        c.className = "corazon-burst";
        c.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        c.style.left = `${e.clientX - 14}px`;
        c.style.top = `${e.clientY - 14}px`;
        c.style.setProperty("--dx", `${(Math.random() - 0.5) * 220}px`);
        c.style.setProperty("--dy", `${-80 - Math.random() * 160}px`);
        document.body.appendChild(c);
        c.addEventListener("animationend", () => c.remove());
    }
});

/* =========================================================
   ANIMACIONES DE LA GALERÍA
   ========================================================= */

function revelar(boton, retraso) {
    boton.style.transitionDelay = `${retraso}ms`;
    boton.classList.add("visible");
    setTimeout(() => { boton.style.transitionDelay = ""; }, retraso + 800);
}

let observador = null;

if ("IntersectionObserver" in window && !movimientoReducido) {
    observador = new IntersectionObserver((entradas) => {
        let orden = 0;
        entradas.forEach((entrada) => {
            if (entrada.isIntersecting) {
                revelar(entrada.target, orden * 110);
                observador.unobserve(entrada.target);
                orden++;
            }
        });
    }, { threshold: 0.15 });

    botones().forEach((b) => observador.observe(b));
} else {
    botones().forEach((b) => b.classList.add("visible"));
}

const emojisFondo = ["💖", "💕", "💗", "❤️", "💘"];

function crearCorazon() {
    if (document.hidden) return;

    const c = document.createElement("span");
    c.className = "corazon-flotante";
    c.textContent = emojisFondo[Math.floor(Math.random() * emojisFondo.length)];
    c.style.left = `${Math.random() * 100}vw`;
    c.style.fontSize = `${14 + Math.random() * 22}px`;
    c.style.animationDuration = `${7 + Math.random() * 6}s`;

    document.body.appendChild(c);
    c.addEventListener("animationend", () => c.remove());
}

if (!movimientoReducido) setInterval(crearCorazon, 1400);

/* =========================================================
   CUENTAS Y FOTOS AÑADIDAS (Firebase)
   ========================================================= */

let esEscritor = false;
let desuscribir = null;

function mostrarEstado(texto) {
    estado.textContent = texto;
}

function actualizarAcciones(usuario) {
    btnEntrar.hidden = !!usuario;
    btnSalir.hidden = !usuario;
    btnSubir.hidden = !esEscritor;

    if (!usuario) mostrarEstado("Entra con Google para añadir fotos.");
    else if (esEscritor) mostrarEstado(`Hola, ${usuario.displayName || usuario.email} 💕`);
    else mostrarEstado("Esta cuenta no tiene permiso para añadir fotos.");
}

function quitarDinamicas() {
    galeria.querySelectorAll(".foto[data-id]").forEach(b => b.remove());
}

function crearFoto(id, datos) {
    const boton = document.createElement("button");
    boton.className = "foto visible";
    boton.type = "button";
    boton.dataset.id = id;
    boton.dataset.autor = datos.autor || "";
    boton.dataset.leyenda = datos.leyenda || "";
    boton.setAttribute("aria-label", datos.leyenda ? `Abrir foto: ${datos.leyenda}` : "Abrir foto añadida");

    const img = document.createElement("img");
    img.src = datos.img;
    img.alt = datos.leyenda || `Foto añadida por ${datos.autor || "alguien"}`;
    img.loading = "lazy";

    boton.appendChild(img);
    return boton;
}

function renderizar(snap) {
    quitarDinamicas();
    snap.docs.forEach(d => galeria.appendChild(crearFoto(d.id, d.data())));
    actualizarTotal();

    if (lightbox.classList.contains("active")) {
        construirMiniaturas();
        actualizar(false);
    }
}

onAuthStateChanged(auth, (usuario) => {
    esEscritor = !!usuario && ESCRITORES.includes((usuario.email || "").toLowerCase());
    actualizarAcciones(usuario);

    if (desuscribir) { desuscribir(); desuscribir = null; }
    quitarDinamicas();
    actualizarTotal();

    if (esEscritor) {
        const q = query(collection(db, "galeria"), orderBy("fecha", "asc"));
        desuscribir = onSnapshot(q, renderizar, (err) => {
            console.error(err);
            mostrarEstado("No se pudieron cargar las fotos añadidas. Revisa las reglas de Firestore.");
        });
    }
});

btnEntrar.addEventListener("click", async () => {
    try {
        await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
        console.error(err);
        mostrarEstado("No se pudo iniciar sesión. Inténtalo de nuevo.");
    }
});

btnSalir.addEventListener("click", () => signOut(auth));

/* ---------- Elegir y comprimir fotos ---------- */

let archivos = [];

btnSubir.addEventListener("click", () => selector.click());

selector.addEventListener("change", () => {
    archivos = Array.from(selector.files).filter(f => f.type.startsWith("image/"));
    selector.value = "";
    if (!archivos.length) return;

    previas.innerHTML = "";
    archivos.forEach(f => {
        const img = document.createElement("img");
        img.alt = "";
        img.src = URL.createObjectURL(f);
        img.onload = () => URL.revokeObjectURL(img.src);
        previas.appendChild(img);
    });

    leyendaNueva.value = "";
    progreso.textContent = "";
    btnPublicar.disabled = false;
    btnCancelar.disabled = false;
    dialogo.showModal();
});

btnCancelar.addEventListener("click", () => dialogo.close());

function cargarImagen(file) {
    return new Promise((resolver, rechazar) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolver(img); };
        img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error("No se pudo leer una de las imágenes (¿formato HEIC?)")); };
        img.src = url;
    });
}

// Reduce la foto para que quepa en Firestore (límite de 1 MB por documento)
async function comprimir(file) {
    const img = await cargarImagen(file);
    let lado = 1280;
    let calidad = 0.82;

    for (let i = 0; i < 6; i++) {
        const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.naturalWidth * escala);
        canvas.height = Math.round(img.naturalHeight * escala);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

        const datos = canvas.toDataURL("image/jpeg", calidad);
        if (datos.length < 750000) return datos;

        lado *= 0.8;
        calidad = Math.max(0.5, calidad - 0.08);
    }
    throw new Error("Una de las fotos es demasiado pesada");
}

formSubir.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!esEscritor || !archivos.length) return;

    btnPublicar.disabled = true;
    btnCancelar.disabled = true;

    const usuario = auth.currentUser;
    const texto = leyendaNueva.value.trim();
    let subidas = 0;

    try {
        for (const archivo of archivos) {
            progreso.textContent = `Subiendo ${subidas + 1} de ${archivos.length}…`;
            const img = await comprimir(archivo);
            await addDoc(collection(db, "galeria"), {
                img,
                leyenda: texto,
                autor: usuario.displayName || usuario.email,
                uid: usuario.uid,
                fecha: serverTimestamp()
            });
            subidas++;
        }
        dialogo.close();
        mostrarEstado(subidas === 1 ? "Foto añadida 💖" : `${subidas} fotos añadidas 💖`);
    } catch (err) {
        console.error(err);
        progreso.textContent = `${err.message || "No se pudo subir."} Se subieron ${subidas} de ${archivos.length}.`;
        btnPublicar.disabled = false;
        btnCancelar.disabled = false;
    }
});

/* ---------- Eliminar una foto añadida ---------- */

eliminar.addEventListener("click", async () => {
    const boton = botones()[indice];
    if (!boton || !boton.dataset.id || !esEscritor) return;
    if (!confirm("¿Eliminar esta foto de la galería?")) return;

    try {
        await deleteDoc(doc(db, "galeria", boton.dataset.id));
    } catch (err) {
        console.error(err);
        mostrarEstado("No se pudo eliminar la foto.");
    }
});
