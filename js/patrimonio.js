/*
  patrimonio.js — EL BALANCE DE CADA MES
  Una vez al mes anotas cuánto TIENES (activos) y cuánto DEBES (pasivos).
  Cada mes es una ficha en:  usuarios / {tu id} / patrimonio / {"2026-12"}
    { mes, banco, efectivo, inversiones, tarjeta, prestamos, otrasDeudas }
  Patrimonio neto = activos − pasivos. El gráfico muestra cómo cambia mes a mes.
*/
import {
  collection, doc, setDoc, deleteDoc, onSnapshot
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { formatearDinero, formatearMes, mesActual, leerNumero, mostrarMensaje, crear } from "./utilidades.js";
import { dibujarGraficoLineas } from "./graficos.js";

// Los campos del formulario: [nombre en la ficha, texto que ves]
const ACTIVOS = [["banco", "Banco"], ["efectivo", "Efectivo"], ["inversiones", "Inversiones"]];
const PASIVOS = [["tarjeta", "Tarjeta"], ["prestamos", "Préstamos"], ["otrasDeudas", "Otras"]];

let db = null;
let uid = null;
let registros = [];   // un registro por mes, ordenados del más antiguo al más nuevo
let dejarDeEscuchar = null;

function carpeta() {
  return collection(db, "usuarios", uid, "patrimonio");
}

/* ---------- Cálculos (funciones puras: solo reciben datos y devuelven un número) ---------- */
export function totalActivos(r) {
  return (r.banco || 0) + (r.efectivo || 0) + (r.inversiones || 0);
}
export function totalPasivos(r) {
  return (r.tarjeta || 0) + (r.prestamos || 0) + (r.otrasDeudas || 0);
}
export function patrimonioNeto(r) {
  return totalActivos(r) - totalPasivos(r);
}

/* ---------- Conectar / desconectar ---------- */
export function conectarPatrimonio(baseDeDatos, idUsuario) {
  db = baseDeDatos;
  uid = idUsuario;
  dejarDeEscuchar = onSnapshot(carpeta(), function (foto) {
    registros = foto.docs.map(function (ficha) { return ficha.data(); });
    registros.sort(function (a, b) { return a.mes.localeCompare(b.mes); });
    dibujarPatrimonio();
    llenarFormulario(document.getElementById("patrimonio-mes").value);
  }, function (error) {
    console.error(error);
    mostrarMensaje("mensaje-patrimonio", "No se pudo leer el patrimonio: " + error.message, "error");
  });
}

export function desconectarPatrimonio() {
  if (dejarDeEscuchar) dejarDeEscuchar();
  dejarDeEscuchar = null;
  registros = [];
}

/* ---------- Formulario ---------- */

// Si el mes elegido ya tiene datos, los pone en las casillas para corregirlos
function llenarFormulario(mes) {
  const existente = registros.find(function (r) { return r.mes === mes; });
  for (const [campo] of ACTIVOS.concat(PASIVOS)) {
    document.getElementById("pat-" + campo).value = existente ? existente[campo] || "" : "";
  }
  document.getElementById("boton-guardar-patrimonio").textContent = existente ? "Actualizar este mes" : "Guardar este mes";
}

export function prepararFormularioPatrimonio() {
  const casillaMes = document.getElementById("patrimonio-mes");
  casillaMes.value = mesActual();
  casillaMes.addEventListener("change", function () {
    llenarFormulario(casillaMes.value);
  });

  document.getElementById("form-patrimonio").addEventListener("submit", function (evento) {
    evento.preventDefault();
    const mes = casillaMes.value;
    if (!mes) return;
    const ficha = { mes: mes };
    for (const [campo] of ACTIVOS.concat(PASIVOS)) {
      ficha[campo] = leerNumero("pat-" + campo);
    }
    // El id de la ficha es el mes: si guardas dos veces el mismo mes, se actualiza (no se duplica)
    setDoc(doc(carpeta(), mes), ficha)
      .catch(function (error) {
        mostrarMensaje("mensaje-patrimonio", "No se pudo guardar: " + error.message, "error");
      });
    mostrarMensaje("mensaje-patrimonio", "Guardado " + formatearMes(mes) + ".", "ok");
  });
}

/* ---------- Dibujo ---------- */
function filaDesglose(texto, monto) {
  const li = crear("li");
  li.append(crear("span", "", texto), crear("span", "", formatearDinero(monto)));
  return li;
}

function dibujarPatrimonio() {
  const resumen = document.getElementById("patrimonio-resumen");
  const contenedorGrafico = document.getElementById("grafico-patrimonio");
  const historial = document.getElementById("historial-patrimonio");
  resumen.innerHTML = "";
  historial.innerHTML = "";

  if (registros.length === 0) {
    resumen.append(crear("div", "vacio", "Aún no registras ningún mes. Llena el formulario de abajo con lo que tienes y lo que debes hoy."));
    contenedorGrafico.innerHTML = "";
    contenedorGrafico.append(crear("div", "espacio-grafico", "El gráfico aparece cuando registres tu primer mes"));
    return;
  }

  // Resumen del mes más reciente
  const ultimo = registros[registros.length - 1];
  const anterior = registros.length > 1 ? registros[registros.length - 2] : null;

  const destacada = crear("div", "tarjeta tarjeta-destacada");
  destacada.append(crear("p", "etiqueta", "Patrimonio neto · " + formatearMes(ultimo.mes)));
  destacada.append(crear("p", "monto-grande", formatearDinero(patrimonioNeto(ultimo))));
  if (anterior) {
    const cambio = patrimonioNeto(ultimo) - patrimonioNeto(anterior);
    const flecha = cambio >= 0 ? "▲ +" : "▼ −";
    destacada.append(crear("p", "etiqueta", flecha + formatearDinero(Math.abs(cambio)) + " vs " + formatearMes(anterior.mes)));
  }
  resumen.append(destacada);

  const fila = crear("div", "fila-dos");
  const tarjetaActivos = crear("div", "tarjeta");
  tarjetaActivos.append(crear("h3", "", "Activos"));
  const listaActivos = crear("ul", "lista-simple");
  for (const [campo, texto] of ACTIVOS) listaActivos.append(filaDesglose(texto, ultimo[campo] || 0));
  tarjetaActivos.append(listaActivos);
  const totalA = crear("p", "total", "Total: ");
  totalA.append(crear("strong", "", formatearDinero(totalActivos(ultimo))));
  tarjetaActivos.append(totalA);

  const tarjetaPasivos = crear("div", "tarjeta");
  tarjetaPasivos.append(crear("h3", "", "Pasivos"));
  const listaPasivos = crear("ul", "lista-simple");
  for (const [campo, texto] of PASIVOS) listaPasivos.append(filaDesglose(texto, ultimo[campo] || 0));
  tarjetaPasivos.append(listaPasivos);
  const totalP = crear("p", "total", "Total: ");
  totalP.append(crear("strong", "", formatearDinero(totalPasivos(ultimo))));
  tarjetaPasivos.append(totalP);

  fila.append(tarjetaActivos, tarjetaPasivos);
  resumen.append(fila);

  // Gráfico de evolución
  if (registros.length === 1) {
    contenedorGrafico.innerHTML = "";
    contenedorGrafico.append(crear("div", "espacio-grafico", "Registra un segundo mes para ver la evolución"));
  } else {
    dibujarGraficoLineas(
      contenedorGrafico,
      registros.map(function (r) { return formatearMes(r.mes); }),
      [
        { nombre: "Patrimonio neto", valores: registros.map(patrimonioNeto), clase: "serie-principal" },
        { nombre: "Activos", valores: registros.map(totalActivos), clase: "serie-positiva" },
        { nombre: "Pasivos", valores: registros.map(totalPasivos), clase: "serie-negativa" }
      ]
    );
  }

  // Historial (del más nuevo al más antiguo), con opción de borrar un mes
  for (const r of registros.slice().reverse()) {
    const item = crear("li", "item");
    const info = crear("div");
    info.append(crear("p", "item-titulo", formatearMes(r.mes)));
    info.append(crear("p", "item-detalle", "Activos " + formatearDinero(totalActivos(r)) + " · Pasivos " + formatearDinero(totalPasivos(r))));
    const derecha = crear("div", "item-derecha");
    derecha.append(crear("p", "monto", formatearDinero(patrimonioNeto(r))));
    const borrar = crear("button", "boton-borrar", "×");
    borrar.type = "button";
    borrar.setAttribute("aria-label", "Borrar " + formatearMes(r.mes));
    borrar.addEventListener("click", function () {
      if (confirm("¿Borrar el registro de " + formatearMes(r.mes) + "?")) {
        deleteDoc(doc(carpeta(), r.mes)).catch(console.error);
      }
    });
    derecha.append(borrar);
    item.append(info, derecha);
    historial.append(item);
  }
}
