/*
  graficos.js — EL DIBUJANTE
  Dibuja gráficos de líneas con SVG (el mismo tipo de dibujo vectorial de AutoCAD o Illustrator),
  sin librerías externas. Como dibujar un corte a escala: primero se define la escala,
  luego los ejes, y al final las líneas.
*/
import { formatearDineroCorto } from "./utilidades.js";

const SVG = "http://www.w3.org/2000/svg";

// Fabrica un elemento SVG con sus atributos
function svg(etiqueta, atributos) {
  const el = document.createElementNS(SVG, etiqueta);
  for (const nombre in atributos) {
    el.setAttribute(nombre, atributos[nombre]);
  }
  return el;
}

// Busca una escala "redonda" para el eje vertical (como elegir 1:50 en vez de 1:47)
function escalaRedonda(minimo, maximo, divisiones) {
  if (minimo === maximo) {
    maximo = minimo + 1;
  }
  const pasoCrudo = (maximo - minimo) / divisiones;
  const potencia = Math.pow(10, Math.floor(Math.log10(pasoCrudo)));
  const opciones = [1, 2, 2.5, 5, 10];
  let paso = potencia * 10;
  for (const o of opciones) {
    if (o * potencia >= pasoCrudo) {
      paso = o * potencia;
      break;
    }
  }
  return {
    desde: Math.floor(minimo / paso) * paso,
    hasta: Math.ceil(maximo / paso) * paso,
    paso: paso
  };
}

/*
  dibujarGraficoLineas(contenedor, etiquetas, series)
  - contenedor: el <div> donde va el gráfico
  - etiquetas: textos del eje horizontal, ej. ["Año 0", "Año 1", ...]
  - series: [{ nombre: "Valor", valores: [..], clase: "serie-1" }, ...]
*/
export function dibujarGraficoLineas(contenedor, etiquetas, series) {
  contenedor.innerHTML = "";

  // Medidas del "papel" y márgenes (en unidades del dibujo)
  // (400 de ancho: en un celular el texto se ve a un tamaño legible)
  const ancho = 400, alto = 240;
  const margen = { arriba: 12, derecha: 12, abajo: 28, izquierda: 46 };
  const anchoUtil = ancho - margen.izquierda - margen.derecha;
  const altoUtil = alto - margen.arriba - margen.abajo;

  // Rango de valores de todas las series (incluimos el 0 para no engañar a la vista)
  let minimo = 0, maximo = 0;
  for (const serie of series) {
    for (const v of serie.valores) {
      minimo = Math.min(minimo, v);
      maximo = Math.max(maximo, v);
    }
  }
  const escala = escalaRedonda(minimo, maximo, 4);

  // Funciones de escala: convierten un dato en una posición del dibujo
  const n = etiquetas.length;
  function x(i) {
    return margen.izquierda + (n === 1 ? anchoUtil / 2 : (i * anchoUtil) / (n - 1));
  }
  function y(valor) {
    return margen.arriba + altoUtil - ((valor - escala.desde) / (escala.hasta - escala.desde)) * altoUtil;
  }

  const dibujo = svg("svg", { viewBox: "0 0 " + ancho + " " + alto, class: "grafico", role: "img" });

  // Líneas guía horizontales y sus montos (la "retícula")
  for (let v = escala.desde; v <= escala.hasta + escala.paso / 2; v += escala.paso) {
    dibujo.append(svg("line", {
      x1: margen.izquierda, x2: ancho - margen.derecha, y1: y(v), y2: y(v),
      class: v === 0 ? "grafico-cero" : "grafico-guia"
    }));
    const texto = svg("text", { x: margen.izquierda - 8, y: y(v) + 4, "text-anchor": "end", class: "grafico-texto" });
    texto.textContent = formatearDineroCorto(v);
    dibujo.append(texto);
  }

  // Etiquetas del eje horizontal (si son muchas, mostramos solo algunas)
  const cadaCuanto = Math.ceil(n / 5);
  etiquetas.forEach(function (etiqueta, i) {
    if (i % cadaCuanto !== 0 && i !== n - 1) return;
    // La primera etiqueta se alinea a la izquierda y la última a la derecha, para que no se corten
    const ancla = n > 1 && i === 0 ? "start" : (n > 1 && i === n - 1 ? "end" : "middle");
    const texto = svg("text", { x: x(i), y: alto - 8, "text-anchor": ancla, class: "grafico-texto" });
    texto.textContent = etiqueta;
    dibujo.append(texto);
  });

  // Las líneas de cada serie, con un punto en cada dato
  for (const serie of series) {
    const puntos = serie.valores.map(function (v, i) {
      return x(i) + "," + y(v);
    }).join(" ");
    dibujo.append(svg("polyline", { points: puntos, class: "grafico-linea " + serie.clase }));
    serie.valores.forEach(function (v, i) {
      const punto = svg("circle", { cx: x(i), cy: y(v), r: i === serie.valores.length - 1 ? 5 : 3, class: "grafico-punto " + serie.clase });
      const ayuda = svg("title", {});
      ayuda.textContent = serie.nombre + " · " + etiquetas[i] + ": " + formatearDineroCorto(v);
      punto.append(ayuda);
      dibujo.append(punto);
    });
  }

  contenedor.append(dibujo);

  // Leyenda (qué color es cada línea)
  if (series.length > 1) {
    const leyenda = document.createElement("div");
    leyenda.className = "grafico-leyenda";
    for (const serie of series) {
      const item = document.createElement("span");
      item.className = "grafico-leyenda-item " + serie.clase;
      item.textContent = serie.nombre;
      leyenda.append(item);
    }
    contenedor.append(leyenda);
  }
}
