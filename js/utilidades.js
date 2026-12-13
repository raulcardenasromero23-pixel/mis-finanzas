/*
  utilidades.js — LA CAJA DE HERRAMIENTAS
  Funciones pequeñas que usan varias partes de la app (dinero, fechas, mensajes).
  Están aquí para no repetirlas en cada archivo.
*/

// Convierte un número en dinero: 1234.5 → "$1,234.50"
const formatoDolares = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export function formatearDinero(numero) {
  return formatoDolares.format(numero || 0);
}

// Versión corta para los ejes de los gráficos: 12500 → "$12.5k"
export function formatearDineroCorto(numero) {
  const abs = Math.abs(numero);
  const signo = numero < 0 ? "−" : "";
  if (abs >= 1000000) return signo + "$" + (abs / 1000000).toFixed(1).replace(".0", "") + "M";
  if (abs >= 1000) return signo + "$" + (abs / 1000).toFixed(1).replace(".0", "") + "k";
  return signo + "$" + Math.round(abs);
}

// Convierte "2026-11-27" en "27 nov"
export function formatearFecha(textoFecha) {
  const partes = textoFecha.split("-");
  const fecha = new Date(partes[0], partes[1] - 1, partes[2]); // en JS los meses van de 0 a 11
  return fecha.toLocaleDateString("es-EC", { day: "numeric", month: "short" }).replace(".", "");
}

// Convierte "2026-11" en "nov 2026"
export function formatearMes(textoMes) {
  const partes = textoMes.split("-");
  const fecha = new Date(partes[0], partes[1] - 1, 1);
  return fecha.toLocaleDateString("es-EC", { month: "short", year: "numeric" }).replace(".", "");
}

// Fecha de hoy como "2026-11-30"
export function fechaDeHoy() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return anio + "-" + mes + "-" + dia;
}

// Mes actual como "2026-11"
export function mesActual() {
  return fechaDeHoy().slice(0, 7);
}

// Lee un número de una casilla; si está vacía o mal escrita, devuelve 0
export function leerNumero(idCasilla) {
  const valor = Number(document.getElementById(idCasilla).value);
  return Number.isFinite(valor) ? valor : 0;
}

// Escribe un mensaje debajo de un formulario (verde si salió bien, rojo si no)
export function mostrarMensaje(idMensaje, texto, tipo) {
  const p = document.getElementById(idMensaje);
  p.textContent = texto;
  p.className = "mensaje " + (tipo || "");
}

// Atajo para fabricar un elemento HTML con clase y texto
export function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}
