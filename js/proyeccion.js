/*
  proyeccion.js — EL SIMULADOR DE INVERSIÓN
  Responde: "Si invierto $X cada mes a una tasa de Y% anual durante N años, ¿cuánto tendría?"
  Es solo una simulación: no guarda nada en la nube (tus últimos números se recuerdan en este navegador).

  Cómo calcula (interés compuesto mensual):
    cada mes:  saldo = saldo × (1 + tasa mensual) + aporte
    tasa mensual = (1 + tasa anual)^(1/12) − 1
  Esa forma de pasar de anual a mensual hace que 12 meses den exactamente la tasa anual que escribiste.
*/
import { formatearDinero, leerNumero, crear } from "./utilidades.js";
import { dibujarGraficoLineas } from "./graficos.js";

const CLAVE_RECUERDO = "mis-finanzas-proyeccion";

/*
  proyectar(inicial, aporteMensual, tasaAnualPorcentaje, anios)
  Devuelve una lista con un punto por año: [{ anio, valor, aportado }, ...]
  - valor: lo que tendrías al final de ese año
  - aportado: cuánto pusiste tú de tu bolsillo hasta ese año
*/
export function proyectar(inicial, aporteMensual, tasaAnualPorcentaje, anios) {
  const tasaMensual = Math.pow(1 + tasaAnualPorcentaje / 100, 1 / 12) - 1;
  let saldo = inicial;
  let aportado = inicial;
  const puntos = [{ anio: 0, valor: saldo, aportado: aportado }];

  for (let anio = 1; anio <= anios; anio++) {
    for (let mes = 1; mes <= 12; mes++) {
      saldo = saldo * (1 + tasaMensual) + aporteMensual;
      aportado = aportado + aporteMensual;
    }
    puntos.push({ anio: anio, valor: saldo, aportado: aportado });
  }
  return puntos;
}

function simular() {
  const inicial = leerNumero("monto-inicial");
  const aporte = leerNumero("aporte");
  const tasa = leerNumero("tasa");
  const anios = Math.max(1, Math.min(50, Math.round(leerNumero("anios")) || 8));

  const puntos = proyectar(inicial, aporte, tasa, anios);
  const final = puntos[puntos.length - 1];
  const ganancia = final.valor - final.aportado;

  // Resultado principal
  document.getElementById("resultado-proyeccion").textContent = formatearDinero(final.valor);
  document.getElementById("detalle-proyeccion").textContent =
    "En " + anios + " años · tú aportas " + formatearDinero(final.aportado) +
    " · el interés suma " + formatearDinero(ganancia);

  // Gráfico: lo que aportaste vs. lo que tendrías
  dibujarGraficoLineas(
    document.getElementById("grafico-proyeccion"),
    puntos.map(function (p) { return "Año " + p.anio; }),
    [
      { nombre: "Valor de la inversión", valores: puntos.map(function (p) { return p.valor; }), clase: "serie-principal" },
      { nombre: "Lo que aportaste", valores: puntos.map(function (p) { return p.aportado; }), clase: "serie-neutra" }
    ]
  );

  // Tabla año por año
  const tabla = document.getElementById("tabla-proyeccion");
  tabla.innerHTML = "";
  const encabezado = crear("tr");
  for (const t of ["Año", "Aportado", "Interés", "Total"]) encabezado.append(crear("th", "", t));
  tabla.append(encabezado);
  for (const p of puntos.slice(1)) {
    const fila = crear("tr");
    fila.append(crear("td", "", String(p.anio)));
    fila.append(crear("td", "", formatearDinero(p.aportado)));
    fila.append(crear("td", "", formatearDinero(p.valor - p.aportado)));
    fila.append(crear("td", "", formatearDinero(p.valor)));
    tabla.append(fila);
  }

  // Recordar los números en este navegador (no sale a internet)
  try {
    localStorage.setItem(CLAVE_RECUERDO, JSON.stringify({ inicial: inicial, aporte: aporte, tasa: tasa, anios: anios }));
  } catch (e) { /* si el navegador no deja guardar, no pasa nada */ }
}

export function prepararProyeccion() {
  // Valores de ejemplo, o los últimos que usaste
  let datos = { inicial: 0, aporte: 50, tasa: 8, anios: 8 };
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_RECUERDO));
    if (guardado) datos = guardado;
  } catch (e) { /* usamos los de ejemplo */ }

  document.getElementById("monto-inicial").value = datos.inicial;
  document.getElementById("aporte").value = datos.aporte;
  document.getElementById("tasa").value = datos.tasa;
  document.getElementById("anios").value = datos.anios;

  document.getElementById("form-proyeccion").addEventListener("submit", function (evento) {
    evento.preventDefault();
    simular();
  });
  simular(); // dibuja apenas abres la pantalla
}
