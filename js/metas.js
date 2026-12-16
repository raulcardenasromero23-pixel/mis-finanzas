/*
  metas.js — LAS METAS DE AHORRO
  Cada meta es una ficha en Firestore:  usuarios / {tu id} / metas / {id}
    { id, nombre, objetivo, ahorrado, orden }
  La barra de progreso se calcula sola: ahorrado ÷ objetivo.
  (Es la misma tarjeta que escribí a mano en la Fase 1, pero ahora la fabrica JavaScript.)
*/
import {
  collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, increment, writeBatch
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { formatearDinero, crear } from "./utilidades.js";

// Las 4 metas con las que empieza la app (el objetivo lo defines tú)
const METAS_INICIALES = ["Fondo de emergencia", "Pago de ortodoncia", "Seguro médico", "Inversión"];

let db = null;
let uid = null;
let metas = [];
let dejarDeEscuchar = null;
let avisarCambio = null;   // función que app.js nos da para enterarse cuando cambian las metas

function carpeta() {
  return collection(db, "usuarios", uid, "metas");
}

function avisarError(error) {
  console.error(error);
  alert("No se pudo guardar la meta: " + error.message);
}

// Porcentaje de avance (0 si todavía no hay objetivo)
export function calcularPorcentaje(ahorrado, objetivo) {
  if (!objetivo || objetivo <= 0) return 0;
  return Math.round((ahorrado / objetivo) * 100);
}

/* ---------- Conectar / desconectar (lo llama la portería en app.js) ---------- */
export function conectarMetas(baseDeDatos, idUsuario) {
  db = baseDeDatos;
  uid = idUsuario;
  dejarDeEscuchar = onSnapshot(carpeta(), function (foto) {
    metas = foto.docs.map(function (ficha) { return ficha.data(); });
    metas.sort(function (a, b) { return a.orden - b.orden; });
    dibujarMetas();
    if (avisarCambio) avisarCambio(metas.slice());
  }, avisarError);
}

// app.js usa esto para llenar el menú "¿A qué meta va?" del tipo Ahorro
export function alCambiarMetas(funcion) {
  avisarCambio = funcion;
}

export function desconectarMetas() {
  if (dejarDeEscuchar) dejarDeEscuchar();
  dejarDeEscuchar = null;
  metas = [];
  if (avisarCambio) avisarCambio([]);
}

/* ---------- Acciones ---------- */
function crearMeta(nombre, objetivo) {
  const id = String(Date.now());
  const orden = metas.length ? metas[metas.length - 1].orden + 1 : 1;
  setDoc(doc(carpeta(), id), { id: id, nombre: nombre, objetivo: objetivo, ahorrado: 0, orden: orden }).catch(avisarError);
}

function crearMetasIniciales() {
  const lote = writeBatch(db);
  METAS_INICIALES.forEach(function (nombre, i) {
    const id = "inicial-" + (i + 1);
    lote.set(doc(carpeta(), id), { id: id, nombre: nombre, objetivo: 0, ahorrado: 0, orden: i + 1 });
  });
  lote.commit().catch(avisarError);
}

// increment() suma en el servidor: si aportas desde el celular y la compu a la vez, no se pierde nada
function moverDinero(meta, monto) {
  updateDoc(doc(carpeta(), meta.id), { ahorrado: increment(monto) }).catch(avisarError);
}

function editarMeta(meta, nombre, objetivo) {
  updateDoc(doc(carpeta(), meta.id), { nombre: nombre, objetivo: objetivo }).catch(avisarError);
}

function borrarMeta(meta) {
  deleteDoc(doc(carpeta(), meta.id)).catch(avisarError);
}

/* ---------- Dibujo ---------- */

// Fabrica la tarjeta de UNA meta
function crearTarjeta(meta) {
  const porcentaje = calcularPorcentaje(meta.ahorrado, meta.objetivo);
  const tarjeta = crear("div", "tarjeta meta");

  // Encabezado: nombre y porcentaje
  const encabezado = crear("div", "meta-encabezado");
  encabezado.append(crear("p", "item-titulo", meta.nombre));
  encabezado.append(crear("p", "item-detalle", meta.objetivo > 0 ? porcentaje + "%" : "—"));
  tarjeta.append(encabezado);

  // Barra de progreso (el relleno nunca pasa del 100%)
  const barra = crear("div", "barra");
  const relleno = crear("div", "barra-relleno" + (porcentaje >= 100 ? " completa" : ""));
  relleno.style.width = Math.min(porcentaje, 100) + "%";
  barra.append(relleno);
  tarjeta.append(barra);

  // Detalle: "$400.00 de $1,000.00"
  let detalle;
  if (meta.objetivo > 0) {
    detalle = formatearDinero(meta.ahorrado) + " de " + formatearDinero(meta.objetivo);
    if (porcentaje >= 100) detalle += " · ✅ ¡Meta cumplida!";
    else detalle += " · faltan " + formatearDinero(meta.objetivo - meta.ahorrado);
  } else {
    detalle = formatearDinero(meta.ahorrado) + " ahorrado · define el monto objetivo en Editar";
  }
  tarjeta.append(crear("p", "item-detalle", detalle));

  // Aportar o retirar dinero
  const fila = crear("div", "meta-acciones");
  const casilla = crear("input", "casilla-chica");
  casilla.type = "number";
  casilla.step = "0.01";
  casilla.min = "0.01";
  casilla.placeholder = "Monto";
  casilla.setAttribute("aria-label", "Monto para " + meta.nombre);
  const botonAportar = crear("button", "boton boton-chico", "Aportar");
  botonAportar.type = "button";
  const botonRetirar = crear("button", "boton boton-chico boton-secundario", "Retirar");
  botonRetirar.type = "button";

  botonAportar.addEventListener("click", function () {
    const monto = Number(casilla.value);
    if (!(monto > 0)) return casilla.focus();
    moverDinero(meta, monto);
  });
  botonRetirar.addEventListener("click", function () {
    const monto = Number(casilla.value);
    if (!(monto > 0)) return casilla.focus();
    if (monto > meta.ahorrado) {
      alert("No puedes retirar más de lo ahorrado (" + formatearDinero(meta.ahorrado) + ").");
      return;
    }
    moverDinero(meta, -monto);
  });
  fila.append(casilla, botonAportar, botonRetirar);
  tarjeta.append(fila);

  // Editar (escondido en un desplegable para no llenar la pantalla)
  const desplegable = crear("details", "meta-editar");
  desplegable.append(crear("summary", "", "Editar"));
  const formulario = crear("form", "formulario");
  const nombre = crear("input");
  nombre.value = meta.nombre;
  nombre.required = true;
  nombre.setAttribute("aria-label", "Nombre de la meta");
  const objetivo = crear("input");
  objetivo.type = "number";
  objetivo.step = "0.01";
  objetivo.min = "0";
  objetivo.value = meta.objetivo || "";
  objetivo.placeholder = "Monto objetivo (USD)";
  objetivo.setAttribute("aria-label", "Monto objetivo");
  const guardar = crear("button", "boton boton-chico", "Guardar cambios");
  guardar.type = "submit";
  const borrar = crear("button", "enlace enlace-peligro", "Borrar esta meta");
  borrar.type = "button";

  formulario.append(crear("label", "", "Nombre"), nombre, crear("label", "", "Monto objetivo (USD)"), objetivo, guardar, borrar);
  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    editarMeta(meta, nombre.value.trim(), Number(objetivo.value) || 0);
  });
  borrar.addEventListener("click", function () {
    if (confirm("¿Borrar la meta \"" + meta.nombre + "\"? Se pierde lo que tenía registrado.")) {
      borrarMeta(meta);
    }
  });
  desplegable.append(formulario);
  tarjeta.append(desplegable);

  return tarjeta;
}

function dibujarMetas() {
  const lista = document.getElementById("lista-metas");
  lista.innerHTML = "";

  if (metas.length === 0) {
    const vacio = crear("div", "vacio");
    vacio.append(crear("p", "", "Aún no tienes metas."));
    const boton = crear("button", "boton boton-chico", "Crear mis 4 metas");
    boton.type = "button";
    boton.addEventListener("click", crearMetasIniciales);
    vacio.append(boton);
    vacio.append(crear("p", "item-detalle", "Fondo de emergencia, ortodoncia, seguro médico e inversión. Luego defines cada monto."));
    lista.append(vacio);
    return;
  }

  for (const meta of metas) {
    lista.append(crearTarjeta(meta));
  }
}

/* ---------- Formulario "Nueva meta" ---------- */
export function prepararFormularioMetas() {
  document.getElementById("form-nueva-meta").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const nombre = document.getElementById("meta-nombre").value.trim();
    const objetivo = Number(document.getElementById("meta-objetivo").value) || 0;
    if (!nombre) return;
    crearMeta(nombre, objetivo);
    evento.target.reset();
  });
}
