/*
  recordatorios.js — EL CALENDARIO DE OBRA
  Cada recordatorio es una ficha en Firestore:  usuarios / {tu id} / recordatorios / {id}
    { id, titulo, dia, monto, ultimoHecho, orden }
      dia         → día del mes en que toca (1 a 31; si el mes es más corto, se usa el último día)
      monto       → opcional (0 = sin monto)
      ultimoHecho → mes en que lo marcaste como hecho, por ejemplo "2026-12" (o null)
  Como un cronograma de obra que se repite cada mes: al llegar un mes nuevo,
  todo vuelve a estar "pendiente" solo, sin borrar nada.

  Avisos con sonido en el celular necesitarían un servidor de pago, así que la app
  ofrece "Agregar a mi calendario": descarga un archivo .ics que el calendario del
  celular (o de la compu) repite cada mes y te avisa a las 9:00 de la mañana.
*/
import {
  collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, writeBatch
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { formatearDinero, mesActual, crear, mostrarMensaje } from "./utilidades.js";

// Sugerencias para empezar (sin montos: los pones tú si quieres)
const SUGERIDOS = [
  { titulo: "Transferir a inversión", dia: 1 },
  { titulo: "Pagar tarjeta de crédito", dia: 15 },
  { titulo: "Cuota de ortodoncia", dia: 20 }
];

// Cuántos días antes empieza a "avisar" la campanita 🔔
const DIAS_DE_AVISO = 3;

let db = null;
let uid = null;
let recordatorios = [];
let dejarDeEscuchar = null;

function carpeta() {
  return collection(db, "usuarios", uid, "recordatorios");
}

function avisarError(error) {
  console.error(error);
  alert("No se pudo guardar el recordatorio: " + error.message);
}

/* ---------- Cálculos de fechas ---------- */

// Último día de un mes: el "día 0" del mes siguiente es el último del actual
function ultimoDiaDelMes(anio, mes) {
  return new Date(anio, mes + 1, 0).getDate();
}

// Fecha en que toca este mes (si dice 31 y el mes tiene 30, toca el 30)
function fechaQueToca(dia, anio, mes) {
  return new Date(anio, mes, Math.min(dia, ultimoDiaDelMes(anio, mes)));
}

// Días entre hoy y la fecha que toca (negativo = ya pasó)
function diasQueFaltan(dia, hoy) {
  const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const toca = fechaQueToca(dia, hoy.getFullYear(), hoy.getMonth());
  return Math.round((toca - hoySinHora) / 86400000); // 86,400,000 ms = 1 día
}

// Estado de un recordatorio este mes: { clase, texto, dias, hecho }
export function estadoDelMes(rec, hoy) {
  hoy = hoy || new Date();
  if (rec.ultimoHecho === mesActual()) {
    return { clase: "hecho", texto: "✅ Hecho este mes", dias: null, hecho: true };
  }
  const dias = diasQueFaltan(rec.dia, hoy);
  if (dias === 0) return { clase: "urgente", texto: "Toca hoy", dias: 0, hecho: false };
  if (dias === 1) return { clase: "urgente", texto: "Toca mañana", dias: 1, hecho: false };
  if (dias < 0) {
    const atraso = -dias;
    return { clase: "atrasado", texto: "Atrasado " + atraso + (atraso === 1 ? " día" : " días"), dias: dias, hecho: false };
  }
  return {
    clase: dias <= DIAS_DE_AVISO ? "urgente" : "normal",
    texto: "Faltan " + dias + " días",
    dias: dias,
    hecho: false
  };
}

// El más urgente: primero los atrasados, luego el más cercano. Si todo está hecho, el primero del mes que viene.
export function proximoRecordatorio(lista, hoy) {
  hoy = hoy || new Date();
  const pendientes = lista
    .map(function (rec) { return { rec: rec, estado: estadoDelMes(rec, hoy) }; })
    .filter(function (x) { return !x.estado.hecho; })
    .sort(function (a, b) { return a.estado.dias - b.estado.dias; });
  if (pendientes.length) return pendientes[0];
  if (!lista.length) return null;
  const primero = lista.slice().sort(function (a, b) { return a.dia - b.dia; })[0];
  return { rec: primero, estado: { clase: "hecho", texto: "Todo listo este mes · el próximo es el día " + primero.dia, hecho: true } };
}

/* ---------- Conectar / desconectar (lo llama la portería en app.js) ---------- */
export function conectarRecordatorios(baseDeDatos, idUsuario) {
  db = baseDeDatos;
  uid = idUsuario;
  dejarDeEscuchar = onSnapshot(carpeta(), function (foto) {
    recordatorios = foto.docs.map(function (ficha) { return ficha.data(); });
    recordatorios.sort(function (a, b) { return a.dia - b.dia || a.orden - b.orden; });
    dibujarTodo();
  }, avisarError);
}

export function desconectarRecordatorios() {
  if (dejarDeEscuchar) dejarDeEscuchar();
  dejarDeEscuchar = null;
  recordatorios = [];
  dibujarTodo();
}

/* ---------- Acciones ---------- */
function crearRecordatorio(titulo, dia, monto) {
  const id = String(Date.now());
  setDoc(doc(carpeta(), id), {
    id: id, titulo: titulo, dia: dia, monto: monto, ultimoHecho: null, orden: Date.now()
  }).catch(avisarError);
}

function crearSugeridos() {
  const lote = writeBatch(db);
  SUGERIDOS.forEach(function (s, i) {
    const id = "sugerido-" + (i + 1);
    lote.set(doc(carpeta(), id), { id: id, titulo: s.titulo, dia: s.dia, monto: 0, ultimoHecho: null, orden: i + 1 });
  });
  lote.commit().catch(avisarError);
}

// Marcar = guardar el mes actual; desmarcar = volver a null
function marcarHecho(rec, hecho) {
  updateDoc(doc(carpeta(), rec.id), { ultimoHecho: hecho ? mesActual() : null }).catch(avisarError);
}

function editarRecordatorio(rec, titulo, dia, monto) {
  updateDoc(doc(carpeta(), rec.id), { titulo: titulo, dia: dia, monto: monto }).catch(avisarError);
}

function borrarRecordatorio(rec) {
  deleteDoc(doc(carpeta(), rec.id)).catch(avisarError);
}

/* ---------- Archivo de calendario (.ics) ----------
   Es un formato de texto que entienden el calendario del iPhone, Google Calendar y Outlook.
   RRULE = "regla de repetición": FREQ=MONTHLY (cada mes) en el día indicado.
   VALARM = la alarma que suena a la hora del evento. */

function dosDigitos(n) { return String(n).padStart(2, "0"); }

function eventoIcs(rec, hoy) {
  // Primera vez: este mes si todavía no pasa, si no el mes que viene
  let anio = hoy.getFullYear();
  let mes = hoy.getMonth();
  if (diasQueFaltan(rec.dia, hoy) < 0) {
    mes += 1;
    if (mes > 11) { mes = 0; anio += 1; }
  }
  const inicio = fechaQueToca(rec.dia, anio, mes);
  const fechaTexto = inicio.getFullYear() + dosDigitos(inicio.getMonth() + 1) + dosDigitos(inicio.getDate());

  // Días 29-31: "el último que exista hasta ese día" (en febrero cae el 28 o 29)
  let regla = "FREQ=MONTHLY;BYMONTHDAY=" + rec.dia;
  if (rec.dia > 28) {
    const dias = [];
    for (let d = 28; d <= rec.dia; d++) dias.push(d);
    regla = "FREQ=MONTHLY;BYMONTHDAY=" + dias.join(",") + ";BYSETPOS=-1";
  }

  const titulo = limpiarTextoIcs(rec.titulo + (rec.monto > 0 ? " · " + formatearDinero(rec.monto) : ""));
  const sello = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";

  return [
    "BEGIN:VEVENT",
    "UID:" + rec.id + "@mis-finanzas",
    "DTSTAMP:" + sello,
    "DTSTART:" + fechaTexto + "T090000",
    "DURATION:PT15M",
    "RRULE:" + regla,
    "SUMMARY:" + titulo,
    "DESCRIPTION:Recordatorio de Mis Finanzas",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + titulo,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT"
  ];
}

// En .ics las comas, punto y coma y barras necesitan una "\" delante
function limpiarTextoIcs(texto) {
  return texto.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, " ");
}

export function crearArchivoIcs(lista, hoy) {
  hoy = hoy || new Date();
  let lineas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mis Finanzas//ES", "CALSCALE:GREGORIAN"];
  lista.forEach(function (rec) { lineas = lineas.concat(eventoIcs(rec, hoy)); });
  lineas.push("END:VCALENDAR");
  return lineas.join("\r\n") + "\r\n"; // el formato pide saltos de línea "\r\n"
}

function descargarCalendario(lista, nombreArchivo) {
  const archivo = new Blob([crearArchivoIcs(lista)], { type: "text/calendar;charset=utf-8" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(function () { URL.revokeObjectURL(enlace.href); }, 10000);
}

/* ---------- Dibujo ---------- */

function textoDetalle(rec) {
  return "Cada día " + rec.dia + (rec.monto > 0 ? " · " + formatearDinero(rec.monto) : "");
}

function crearTarjeta(rec) {
  const estado = estadoDelMes(rec);
  const li = crear("li", "tarjeta recordatorio " + estado.clase);

  // Fila de arriba: casilla + texto
  const fila = crear("label", "recordatorio-fila");
  const casilla = document.createElement("input");
  casilla.type = "checkbox";
  casilla.className = "casilla-grande";
  casilla.checked = estado.hecho;
  casilla.setAttribute("aria-label", "Marcar " + rec.titulo + " como hecho este mes");
  casilla.addEventListener("change", function () { marcarHecho(rec, casilla.checked); });

  const textos = crear("div", "recordatorio-textos");
  textos.appendChild(crear("p", "item-titulo", rec.titulo));
  textos.appendChild(crear("p", "item-detalle", textoDetalle(rec)));
  textos.appendChild(crear("p", "recordatorio-estado", estado.texto));
  fila.appendChild(casilla);
  fila.appendChild(textos);
  li.appendChild(fila);

  // Desplegable "Editar"
  const detalles = crear("details", "meta-editar");
  detalles.appendChild(crear("summary", "", "Editar"));
  const form = crear("form", "formulario");

  const etTitulo = crear("label", "", "Nombre");
  const inTitulo = document.createElement("input");
  inTitulo.type = "text"; inTitulo.required = true; inTitulo.maxLength = 60; inTitulo.value = rec.titulo;
  inTitulo.setAttribute("aria-label", "Nombre");

  const etDia = crear("label", "", "Día del mes (1 a 31)");
  const inDia = document.createElement("input");
  inDia.type = "number"; inDia.required = true; inDia.min = "1"; inDia.max = "31"; inDia.step = "1"; inDia.value = rec.dia;
  inDia.inputMode = "numeric";
  inDia.setAttribute("aria-label", "Día del mes");

  const etMonto = crear("label", "", "Monto (opcional)");
  const inMonto = document.createElement("input");
  inMonto.type = "number"; inMonto.min = "0"; inMonto.step = "0.01"; inMonto.inputMode = "decimal";
  inMonto.value = rec.monto > 0 ? rec.monto : "";
  inMonto.setAttribute("aria-label", "Monto");

  const guardar = crear("button", "boton boton-chico", "Guardar cambios");
  guardar.type = "submit";

  const calendario = crear("button", "boton-secundario boton-chico", "📅 Agregar este a mi calendario");
  calendario.type = "button";
  calendario.addEventListener("click", function () {
    descargarCalendario([rec], "recordatorio-" + rec.id + ".ics");
  });

  const borrar = crear("button", "enlace enlace-peligro", "Borrar este recordatorio");
  borrar.type = "button";
  borrar.addEventListener("click", function () {
    if (confirm("¿Borrar el recordatorio \"" + rec.titulo + "\"?")) borrarRecordatorio(rec);
  });

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const dia = Math.round(Number(inDia.value));
    const monto = Number(inMonto.value) || 0;
    if (dia < 1 || dia > 31 || monto < 0) return;
    editarRecordatorio(rec, inTitulo.value.trim(), dia, monto);
    detalles.open = false;
  });

  form.append(etTitulo, inTitulo, etDia, inDia, etMonto, inMonto, guardar, calendario, borrar);
  detalles.appendChild(form);
  li.appendChild(detalles);
  return li;
}

function dibujarLista() {
  const lista = document.getElementById("lista-recordatorios");
  const botonTodos = document.getElementById("boton-calendario-todos");
  if (!lista) return;
  lista.innerHTML = "";

  if (!recordatorios.length) {
    const vacio = crear("li", "vacio");
    vacio.appendChild(crear("p", "", "Todavía no tienes recordatorios."));
    const boton = crear("button", "boton boton-chico", "Crear los sugeridos");
    boton.type = "button";
    boton.addEventListener("click", crearSugeridos);
    vacio.appendChild(boton);
    vacio.appendChild(crear("p", "item-detalle", "Transferir a inversión (día 1), Pagar tarjeta (día 15) y Cuota de ortodoncia (día 20). Luego los editas."));
    lista.appendChild(vacio);
    if (botonTodos) botonTodos.hidden = true;
    return;
  }

  recordatorios.forEach(function (rec) { lista.appendChild(crearTarjeta(rec)); });
  if (botonTodos) botonTodos.hidden = false;
}

// Tarjeta "Próximo recordatorio" en la pantalla de Inicio
function dibujarProximo() {
  const caja = document.getElementById("proximo-recordatorio");
  if (!caja) return;
  caja.innerHTML = "";
  const proximo = proximoRecordatorio(recordatorios);

  if (!proximo) {
    caja.className = "tarjeta";
    caja.appendChild(crear("p", "item-detalle", "No tienes recordatorios todavía."));
    const enlace = crear("a", "enlace", "Crear recordatorios →");
    enlace.href = "#recordatorios";
    caja.appendChild(enlace);
    return;
  }

  caja.className = "tarjeta " + (proximo.estado.hecho ? "" : "aviso ") + "proximo " + proximo.estado.clase;
  caja.appendChild(crear("p", "item-titulo", proximo.rec.titulo));
  caja.appendChild(crear("p", "item-detalle", textoDetalle(proximo.rec) + " · " + proximo.estado.texto));
  const enlace = crear("a", "enlace", "Ver recordatorios →");
  enlace.href = "#recordatorios";
  caja.appendChild(enlace);
}

// Numerito rojo sobre la 🔔: atrasados + los que tocan en los próximos días
function dibujarCampanita() {
  const globo = document.getElementById("globo-recordatorios");
  if (!globo) return;
  const cuantos = recordatorios.filter(function (rec) {
    const e = estadoDelMes(rec);
    return !e.hecho && e.dias <= DIAS_DE_AVISO;
  }).length;
  globo.textContent = cuantos;
  globo.hidden = cuantos === 0;
}

function dibujarTodo() {
  dibujarLista();
  dibujarProximo();
  dibujarCampanita();
}

/* ---------- Formulario "Nuevo recordatorio" (se prepara una sola vez al abrir la app) ---------- */
export function prepararRecordatorios() {
  const form = document.getElementById("form-nuevo-recordatorio");
  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const titulo = document.getElementById("rec-titulo").value.trim();
    const dia = Math.round(Number(document.getElementById("rec-dia").value));
    const monto = Number(document.getElementById("rec-monto").value) || 0;
    if (!titulo || dia < 1 || dia > 31 || monto < 0) {
      mostrarMensaje("mensaje-recordatorio", "Revisa el nombre y que el día esté entre 1 y 31.", "error");
      return;
    }
    crearRecordatorio(titulo, dia, monto);
    form.reset();
    mostrarMensaje("mensaje-recordatorio", "Recordatorio creado.", "ok");
  });

  document.getElementById("boton-calendario-todos").addEventListener("click", function () {
    descargarCalendario(recordatorios, "mis-recordatorios.ics");
  });

  // Si la app queda abierta y cambia el día, recalculamos los estados cada hora
  setInterval(dibujarTodo, 60 * 60 * 1000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) dibujarTodo();
  });
}
